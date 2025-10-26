import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Project, Member } from './types';
import ProjectCard from './components/ProjectCard';
import ProjectDetails from './components/ProjectDetails';
import ProjectForm from './components/ProjectForm';
import Modal from './components/common/Modal';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import Spinner from './components/common/Spinner';
import { apiService } from './services/apiService';

const App: React.FC = () => {
  const [user, setUser] = useState<Member | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<'login' | 'register'>('login');
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [allUsers, setAllUsers] = useState<Member[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('dueDate-asc');

  const fetchData = useCallback(async () => {
      try {
          console.log('fetchData başladı');
          console.log('Loading state fetchData öncesi:', isLoading);
          
          // Timeout ile veri çekme işlemi
          const fetchWithTimeout = async () => {
            return Promise.race([
              Promise.all([
                apiService.getProjects(),
                apiService.getUsers()
              ]),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Veri çekme zaman aşımı')), 10000)
              )
            ]);
          };

          const [fetchedProjects, fetchedUsers] = await fetchWithTimeout() as [Project[], Member[]];
          console.log('fetchData tamamlandı:', { projects: fetchedProjects.length, users: fetchedUsers.length });
          setProjects(fetchedProjects);
          setAllUsers(fetchedUsers);
          console.log('fetchData sonrası loading state:', isLoading);
      } catch (error) {
          console.error("Veriler alınırken hata oluştu:", error);
          // Hata durumunda boş array'ler set et
          setProjects([]);
          setAllUsers([]);
      }
  }, [isLoading]);

  useEffect(() => {
    const checkLoggedIn = async () => {
      try {
        setIsLoading(true);
        const loggedInUser = await apiService.checkAuth();
        setUser(loggedInUser);
      } catch (error) {
        console.error("Auth check hatası:", error);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    checkLoggedIn();
  }, []);

  // Kullanıcı giriş yaptığında verileri çek
  useEffect(() => {
    console.log('User state değişti:', user);
    if (user) {
      console.log('Kullanıcı giriş yaptı, veriler çekiliyor...');
      fetchData();
    } else {
      console.log('Kullanıcı çıkış yaptı');
    }
  }, [user, fetchData]);

  const handleLogin = useCallback((loggedInUser: Member) => {
    console.log('handleLogin çağrıldı, kullanıcı:', loggedInUser);
    console.log('User state öncesi:', user);
    setUser(loggedInUser);
    console.log('User state güncellendi');
    // fetchData, user state'i değişince otomatik tetiklenecek
  }, [user]);

  const handleLogout = useCallback(async () => {
    await apiService.logout();
    setUser(null);
    setProjects([]);
    setAllUsers([]);
  }, []);

  const handleSelectProject = useCallback((project: Project) => {
    setSelectedProject(project);
  }, []);

  const handleCloseProjectDetails = useCallback(() => {
    setSelectedProject(null);
  }, []);
  
  const handleOpenNewProjectForm = useCallback(() => {
    setProjectToEdit(null);
    setIsProjectFormOpen(true);
  }, []);

  const handleEditProject = useCallback((project: Project) => {
    setProjectToEdit(project);
    setIsProjectFormOpen(true);
  }, []);
  
  const handleDeleteProject = useCallback(async (projectId: string) => {
    if (window.confirm('Bu projeyi ve tüm görevlerini kalıcı olarak silmek istediğinizden emin misiniz?')) {
        try {
            await apiService.deleteProject(projectId);
            setProjects(prev => prev.filter(p => p.id !== projectId));
            setSelectedProject(prev => prev?.id === projectId ? null : prev);
        } catch (error) {
            console.error("Proje silinemedi:", error);
            alert("Proje silinirken bir hata oluştu.");
        }
    }
  }, []);

  const handleSaveProject = useCallback(async (projectData: Omit<Project, 'id'> | Project) => {
    try {
        const savedProject = await apiService.saveProject(projectData);
        if ('id' in projectData && projectData.id) { // Existing project
            setProjects(prev => prev.map(p => p.id === savedProject.id ? savedProject : p));
        } else { // New project
            setProjects(prev => [...prev, savedProject]);
        }

        setSelectedProject(prev => prev?.id === savedProject.id ? savedProject : prev);
    } catch (error) {
        console.error("Proje kaydedilemedi:", error);
        alert("Proje kaydedilirken bir hata oluştu.");
    }
  }, []);
  
  const handleUpdateProject = useCallback((updatedProject: Project) => {
    handleSaveProject(updatedProject);
  }, [handleSaveProject]);

  const displayProjects = useMemo(() => {
    // Filtering and sorting logic remains the same
    const getProgress = (project: Project) => {
        const completedTasks = project.tasks.filter(task => task.status === 'Tamamlandı').length;
        const totalTasks = project.tasks.length;
        return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    };

    return projects
      .filter(project =>
        project.title.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .filter(project => {
        if (filter === 'all') return true;
        const progress = getProgress(project);
        const today = new Date();
        today.setHours(0,0,0,0);
        const isOverdue = new Date(project.dueDate) < today && progress < 100;

        if (filter === 'overdue') return isOverdue;
        if (filter === 'completed') return progress === 100;
        if (filter === 'ongoing') return !isOverdue && progress < 100;
        return true;
      })
      .sort((a, b) => {
        switch (sort) {
          case 'dueDate-asc':
            return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
          case 'dueDate-desc':
            return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
          case 'progress-asc':
            return getProgress(a) - getProgress(b);
          case 'progress-desc':
            return getProgress(b) - getProgress(a);
          case 'title-asc':
            return a.title.localeCompare(b.title);
          default:
            return 0;
        }
      });
  }, [projects, searchTerm, filter, sort]);
  
  if (isLoading) {
    console.log('Loading state: true');
    return (
        <div className="flex items-center justify-center h-screen bg-slate-100">
            <Spinner size="lg" />
        </div>
    );
  }

  if (!user) {
    return view === 'login' 
        ? <LoginPage onLogin={handleLogin} onSwitchToRegister={() => setView('register')} /> 
        : <RegisterPage onRegisterSuccess={handleLogin} onSwitchToLogin={() => setView('login')} />;
  }
  
  if (selectedProject) {
    return (
      <ProjectDetails 
        project={selectedProject} 
        onClose={handleCloseProjectDetails} 
        onUpdateProject={handleUpdateProject}
        allUsers={allUsers}
      />
    );
  }

  return (
    <>
      <header className="bg-red-600 shadow-md sticky top-0 z-40">
        <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-4">
                <img src="belek-image\belek.png" alt="Antalya Belek Üniversitesi Logo" className="h-10" />//*****
                <span className="text-xl font-semibold text-white hidden sm:block">Antalya Belek Üniversitesi</span>
            </div>
            <div className="flex items-center gap-6">
                <div className="text-right">
                    <div className="text-white font-semibold">{user.name}</div>
                    <button onClick={handleLogout} className="text-sm text-red-100 hover:text-white">Çıkış Yap</button>
                </div>
                <button
                  onClick={handleOpenNewProjectForm}
                  className="bg-white text-red-600 font-semibold px-5 py-2.5 rounded-lg shadow-sm hover:bg-red-100 transition-colors"
                >
                  Yeni Proje Oluştur
                </button>
            </div>
        </nav>
      </header>
    <main className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-4xl font-bold text-slate-800">Proje Panosu</h1>
        </header>

        <div className="mb-8 flex flex-wrap gap-4 items-center">
            {/* Filter and Sort UI remains the same */}
            <div className="relative flex-grow md:flex-grow-0">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                    </svg>
                </span>
                <input
                    type="text"
                    placeholder="Projelerde ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full md:w-64 pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"
                />
            </div>

            <div className="flex items-center gap-2">
                <label htmlFor="filter" className="text-sm font-medium text-slate-600">Filtrele:</label>
                <select id="filter" value={filter} onChange={e => setFilter(e.target.value)} className="appearance-none bg-white py-2 pl-3 pr-8 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900">
                    <option value="all">Tümü</option>
                    <option value="ongoing">Devam Eden</option>
                    <option value="overdue">Gecikmiş</option>
                    <option value="completed">Tamamlanmış</option>
                </select>
            </div>

            <div className="flex items-center gap-2">
                <label htmlFor="sort" className="text-sm font-medium text-slate-600">Sırala:</label>
                <select id="sort" value={sort} onChange={e => setSort(e.target.value)} className="appearance-none bg-white py-2 pl-3 pr-8 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900">
                    <option value="dueDate-asc">Bitiş Tarihi (Yaklaşan)</option>
                    <option value="dueDate-desc">Bitiş Tarihi (Uzaklaşan)</option>
                    <option value="progress-asc">İlerleme (Azdan Çoğa)</option>
                    <option value="progress-desc">İlerleme (Çoktan Aza)</option>
                    <option value="title-asc">Başlık (A-Z)</option>
                </select>
            </div>
        </div>
        
        {projects.length > 0 ? (
            displayProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayProjects.map(project => (
                    <ProjectCard
                    key={project.id}
                    project={project}
                    onSelectProject={handleSelectProject}
                    onEditProject={handleEditProject}
                    onDeleteProject={handleDeleteProject}
                    />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-lg shadow-md">
                <h2 className="text-2xl font-semibold text-slate-700 mb-2">Sonuç Bulunamadı</h2>
                <p className="text-slate-500">Girdiğiniz kriterlere uygun proje bulunamadı.</p>
              </div>
            )
        ) : (
            <div className="text-center py-16 bg-white rounded-lg shadow-md">
                <h2 className="text-2xl font-semibold text-slate-700 mb-2">Henüz projeniz yok!</h2>
                <p className="text-slate-500 mb-6">Başlamak için yeni bir proje oluşturun.</p>
                <button
                    onClick={handleOpenNewProjectForm}
                    className="bg-red-600 text-white font-semibold px-5 py-2.5 rounded-lg shadow-sm hover:bg-red-700 transition-colors"
                >
                    İlk Projeyi Oluştur
                </button>
            </div>
        )}
      </div>

      <Modal 
        isOpen={isProjectFormOpen} 
        onClose={() => setIsProjectFormOpen(false)} 
        title={projectToEdit ? "Projeyi Düzenle" : "Yeni Proje Oluştur"}
      >
        <ProjectForm
          onSave={handleSaveProject}
          onClose={() => setIsProjectFormOpen(false)}
          projectToEdit={projectToEdit}
          allUsers={allUsers}
        />
      </Modal>
    </main>
    </>
  );
};

export default App;
