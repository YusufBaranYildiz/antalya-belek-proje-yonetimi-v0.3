import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Project, Member, TaskStatus } from './types';
import { apiService } from './services/apiService';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ProjectCard from './components/ProjectCard';
import ProjectDetails from './components/ProjectDetails';
import Modal from './components/common/Modal';
import ProjectForm from './components/ProjectForm';
import Spinner from './components/common/Spinner';
import FriendsModal from './components/FriendsModal';
import ChatModal from './components/ChatModal';
import ProfileModal from './components/ProfileModal';

type AuthView = 'login' | 'register';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<Member | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('login');

  const [projects, setProjects] = useState<Project[]>([]);
  const [allUsers, setAllUsers] = useState<Member[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(false);
  
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [chattingWith, setChattingWith] = useState<Member | null>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('dueDate-asc');


  useEffect(() => {
    const unsubscribe = apiService.onAuthStateChanged(async (user) => {
      if (user && user.uid) {
        const userProfile = await apiService.getUser(user.uid);
        setCurrentUser(userProfile);
      } else {
        setCurrentUser(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadInitialData = useCallback(async () => {
    if (currentUser) {
      setIsDataLoading(true);
      try {
        const [fetchedProjects, fetchedUsers] = await Promise.all([
          apiService.getProjects(currentUser.id),
          apiService.getAllUsers()
        ]);
        setProjects(fetchedProjects);
        setAllUsers(fetchedUsers.filter(u => u.id !== currentUser.id)); // Exclude self
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsDataLoading(false);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
            setIsProfileMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpenAddProject = () => {
    setProjectToEdit(null);
    setIsProjectFormOpen(true);
  };
  
  const handleOpenEditProject = (project: Project) => {
    setProjectToEdit(project);
    setIsProjectFormOpen(true);
  };

  const handleSaveProject = async (projectData: Omit<Project, 'id'> | Project) => {
    if (!currentUser) return;
    try {
        if ('id' in projectData) {
            await apiService.updateProject(projectData);
        } else {
            const projectWithOwner = { 
                ...projectData, 
                ownerId: currentUser.id,
                memberIds: { ...projectData.memberIds, [currentUser.id]: true },
                members: projectData.members.some(m => m.id === currentUser.id) ? projectData.members : [...projectData.members, currentUser]
            };
            await apiService.saveProject(projectWithOwner);
        }
    } catch (error) {
      console.error("Proje kaydedilemedi:", error);
      alert("Proje kaydedilemedi.");
    } finally {
        setIsProjectFormOpen(false);
        loadInitialData();
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm('Bu projeyi silmek istediğinizden emin misiniz?')) {
      await apiService.deleteProject(projectId);
      loadInitialData();
    }
  };

  const handleUpdateProject = (updatedProject: Project) => {
    const updatedProjects = projects.map(p => p.id === updatedProject.id ? updatedProject : p);
    setProjects(updatedProjects);
    setSelectedProject(updatedProject);
    apiService.updateProject(updatedProject);
  };
  
  const handleUpdateUser = (updatedUser: Member) => {
    setCurrentUser(updatedUser);
    setAllUsers(allUsers.map(u => u.id === updatedUser.id ? updatedUser : u));
  }

  const handleLogin = (user: Member) => {
    setCurrentUser(user);
    setAuthView('login');
  };

  const handleLogout = async () => {
    setIsProfileMenuOpen(false);
    await apiService.logout();
    setCurrentUser(null);
    setProjects([]);
    setSelectedProject(null);
  };
  
  const handleStartChat = (friend: Member) => {
    setChattingWith(friend);
    setIsFriendsModalOpen(false);
  };

  const displayProjects = useMemo(() => {
    const getProgress = (project: Project) => {
        const completedTasks = project.tasks.filter(task => task.status === TaskStatus.Done).length;
        const totalTasks = project.tasks.length;
        return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    };

    return projects
      .filter(project => project.title.toLowerCase().includes(searchTerm.toLowerCase()))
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
          case 'dueDate-asc': return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
          case 'dueDate-desc': return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
          case 'progress-asc': return getProgress(a) - getProgress(b);
          case 'progress-desc': return getProgress(b) - getProgress(a);
          case 'title-asc': return a.title.localeCompare(b.title);
          default: return 0;
        }
      });
  }, [projects, searchTerm, filter, sort]);


  if (isLoading) {
    return <div className="min-h-screen bg-slate-100 flex justify-center items-center"><Spinner size="lg" /></div>;
  }

  if (!currentUser) {
    return authView === 'login' ? (
      <LoginPage onLogin={handleLogin} onSwitchToRegister={() => setAuthView('register')} />
    ) : (
      <RegisterPage onRegisterSuccess={() => setAuthView('login')} onSwitchToLogin={() => setAuthView('login')} />
    );
  }
  
  if (selectedProject) {
    return <ProjectDetails project={selectedProject} onClose={() => setSelectedProject(null)} onUpdateProject={handleUpdateProject} allUsers={allUsers} />;
  }

  return (
    <>
      <div className="bg-slate-50 min-h-screen">
       <header className="bg-red-600 shadow-md sticky top-0 z-40">
        <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-4">
                <img src="https://www.belek.edu.tr/wp-content/uploads/2023/12/logo-tr.png" alt="Antalya Belek Üniversitesi Logo" className="h-10" />
                <span className="text-xl font-semibold text-white hidden sm:block">Proje Yönetim Sistemi</span>
            </div>
            <div className="flex items-center gap-4">
                <button
                  onClick={handleOpenAddProject}
                  className="bg-white text-red-600 font-semibold px-4 py-2 rounded-lg shadow-sm hover:bg-red-100 transition-colors"
                >
                  Yeni Proje
                </button>
                 <div ref={profileMenuRef} className="relative">
                    <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="flex items-center gap-2 text-white font-semibold">
                        <img src={currentUser.avatarUrl} alt={currentUser.name} className="h-10 w-10 rounded-full ring-2 ring-white" />
                    </button>
                    {isProfileMenuOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                            <div className="px-4 py-2 border-b">
                                <p className="text-sm font-semibold text-slate-800">{currentUser.name}</p>
                                <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                            </div>
                            <button onClick={() => { setIsProfileModalOpen(true); setIsProfileMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">Profilim</button>
                            <button onClick={() => { setIsFriendsModalOpen(true); setIsProfileMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">Arkadaşlarım</button>
                            <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">Çıkış Yap</button>
                        </div>
                    )}
                </div>
            </div>
        </nav>
      </header>
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-6">Projelerim</h1>
         <div className="mb-8 flex flex-wrap gap-4 items-center">
            <div className="relative flex-grow md:flex-grow-0">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3"><svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" /></svg></span>
                <input type="text" placeholder="Projelerde ara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full md:w-64 pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"/>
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
        {isDataLoading ? (
            <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>
        ) : projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayProjects.map(project => (<ProjectCard key={project.id} project={project} onSelectProject={setSelectedProject} onEditProject={handleOpenEditProject} onDeleteProject={handleDeleteProject} />))}
          </div>
        ) : (
          <div className="text-center bg-white p-12 rounded-lg shadow">
            <h2 className="text-xl font-semibold text-slate-700">Henüz proje yok</h2>
            <p className="text-slate-500 mt-2">Başlamak için yeni bir proje oluşturun.</p>
            <button onClick={handleOpenAddProject} className="mt-6 bg-red-600 text-white font-semibold px-6 py-2.5 rounded-lg shadow-sm hover:bg-red-700 transition-colors">Yeni Proje Oluştur</button>
          </div>
        )}
      </main>
      <Modal isOpen={isProjectFormOpen} onClose={() => setIsProjectFormOpen(false)} title={projectToEdit ? 'Projeyi Düzenle' : 'Yeni Proje Oluştur'}>
        <ProjectForm onSave={handleSaveProject} onClose={() => setIsProjectFormOpen(false)} projectToEdit={projectToEdit} allUsers={allUsers} />
      </Modal>
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} currentUser={currentUser} onUpdateUser={handleUpdateUser} />
      <FriendsModal isOpen={isFriendsModalOpen} onClose={() => setIsFriendsModalOpen(false)} currentUser={currentUser} allUsers={allUsers} onStartChat={handleStartChat} />
      {chattingWith && <ChatModal isOpen={!!chattingWith} onClose={() => setChattingWith(null)} currentUser={currentUser} friend={chattingWith} />}
    </div>
    </>
  );
};
export default App;
