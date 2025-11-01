import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Project, Task, TaskStatus, TaskPriority, ViewMode, Tag, Member } from '../types';
import Modal from './common/Modal';
import TaskForm from './TaskForm';
import TaskDetailsModal from './TaskDetailsModal';

interface ProjectDetailsProps {
  project: Project;
  onClose: () => void;
  onUpdateProject: (updatedProject: Project) => void;
  allUsers: Member[];
}

const getPriorityPillClass = (priority: TaskPriority) => {
  switch (priority) {
    case TaskPriority.High: return 'bg-red-100 text-red-800';
    case TaskPriority.Medium: return 'bg-yellow-100 text-yellow-800';
    case TaskPriority.Low: return 'bg-green-100 text-green-800';
    default: return 'bg-slate-100 text-slate-800';
  }
};

const getStatusPillClass = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.Done: return 'bg-green-100 text-green-800';
      case TaskStatus.InProgress: return 'bg-indigo-100 text-indigo-800';
      case TaskStatus.ToDo: return 'bg-slate-200 text-slate-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };
  
const getStatusGanttBarClass = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.Done: return 'bg-green-500 border-green-700';
      case TaskStatus.InProgress: return 'bg-indigo-500 border-indigo-700';
      case TaskStatus.ToDo: return 'bg-slate-400 border-slate-600';
      default: return 'bg-slate-400 border-slate-600';
    }
};

const ProjectDetails: React.FC<ProjectDetailsProps> = ({ project, onClose, onUpdateProject, allUsers }) => {
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  const [taskSearchTerm, setTaskSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isEditMembersModalOpen, setIsEditMembersModalOpen] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (viewMenuRef.current && !viewMenuRef.current.contains(event.target as Node)) {
            setIsViewMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [viewMenuRef]);
  
  useEffect(() => {
    setSelectedMemberIds(project.members.map(m => m.id));
  }, [project.members]);


  const viewOptions: { id: ViewMode; label: string }[] = [
    { id: 'kanban', label: 'Kanban' },
    { id: 'tablo', label: 'Tablo' },
    { id: 'zaman-cizelgesi', label: 'Zaman Çizelgesi' },
    { id: 'gantt', label: 'Gantt' },
  ];

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    project.tasks.forEach(task => {
        if (Array.isArray(task.tags)) {
            task.tags.forEach(tag => tagSet.add(tag.text));
        }
    });
    return Array.from(tagSet);
  }, [project.tasks]);

  const filteredTasks = useMemo(() => {
    return project.tasks
        .filter(task => {
            if (!selectedTag) return true;
            return Array.isArray(task.tags) && task.tags.some(tag => tag.text === selectedTag);
        })
        .filter(task => {
            const search = taskSearchTerm.toLowerCase();
            if (!search) return true;
            return (
                task.name.toLowerCase().includes(search) ||
                (task.description && task.description.toLowerCase().includes(search))
            );
        });
  }, [project.tasks, selectedTag, taskSearchTerm]);

  const handleAddTask = (taskData: Omit<Task, 'id' | 'status' | 'comments' | 'tags' | 'attachments'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
      status: TaskStatus.ToDo,
      comments: [],
      tags: [],
      attachments: [],
    };
    const updatedProject = { ...project, tasks: [...project.tasks, newTask] };
    onUpdateProject(updatedProject);
    setIsTaskFormOpen(false);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    const updatedTasks = project.tasks.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    );
    onUpdateProject({ ...project, tasks: updatedTasks });
    setSelectedTask(null);
  };

  const handleDeleteTask = (taskId: string) => {
      const updatedTasks = project.tasks.filter(task => task.id !== taskId);
      onUpdateProject({ ...project, tasks: updatedTasks });
      setSelectedTask(null);
  };
  
  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    const updatedTasks = project.tasks.map(t =>
        t.id === taskId ? { ...t, status: newStatus } : t
    );
    onUpdateProject({ ...project, tasks: updatedTasks });
  };
  
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData("taskId", taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    const taskId = e.dataTransfer.getData("taskId");
    handleStatusChange(taskId, newStatus);
    setDraggedTaskId(null);
  };
  
  const handleMemberToggle = (memberId: string) => {
    setSelectedMemberIds(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSaveMembers = () => {
    const updatedMembers = allUsers.filter(user => selectedMemberIds.includes(user.id));
    const memberIds = updatedMembers.reduce((acc, member) => {
        acc[member.id] = true;
        return acc;
    }, {} as { [key: string]: boolean });
    onUpdateProject({ ...project, members: updatedMembers, memberIds });
    setIsEditMembersModalOpen(false);
  };
  
  const completedTasks = project.tasks.filter(task => task.status === TaskStatus.Done).length;
  const totalTasks = project.tasks.length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const tasksByStatus = {
    [TaskStatus.ToDo]: filteredTasks.filter(t => t.status === TaskStatus.ToDo),
    [TaskStatus.InProgress]: filteredTasks.filter(t => t.status === TaskStatus.InProgress),
    [TaskStatus.Done]: filteredTasks.filter(t => t.status === TaskStatus.Done),
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <header className="bg-red-600 shadow-md sticky top-0 z-40">
        <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-4">
                {/* FIX: Use full URL for the logo for consistency and to fix broken image. */}
                <img src="https://www.belek.edu.tr/wp-content/uploads/2023/12/logo-tr.png" alt="Antalya Belek Üniversitesi Logo" className="h-10" />
                <span className="text-xl font-semibold text-white hidden sm:block">Antalya Belek Üniversitesi</span>
            </div>
            <div className="flex items-center gap-6">
                <span className="text-xl font-semibold text-white hidden sm:block">
                  Proje Yönetim Sistemi
                </span>
                <button
                  onClick={() => setIsTaskFormOpen(true)}
                  className="bg-white text-red-600 font-semibold px-5 py-2.5 rounded-lg shadow-sm hover:bg-red-100 transition-colors"
                >
                  Yeni Görev Ekle
                </button>
            </div>
        </nav>
      </header>
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="flex justify-between items-start mb-6">
          <div>
            <button onClick={onClose} className="flex items-center text-sm font-medium text-slate-600 hover:text-red-600 transition-colors mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Tüm Projelere Geri Dön
            </button>
            <h1 className="text-3xl font-bold text-slate-800">{project.title}</h1>
            <p className="text-slate-500 mt-1">Bitiş Tarihi: {new Date(project.dueDate).toLocaleDateString()}</p>
          </div>
        </header>

        <p className="text-slate-600 mb-6 max-w-3xl">{project.description}</p>
        
        <div className="flex items-center mb-6">
            <h3 className="text-sm font-semibold text-slate-700 mr-4">Üyeler:</h3>
            <div className="flex -space-x-3 overflow-hidden">
                {project.members.map(member => (
                <img
                    key={member.id}
                    className="inline-block h-10 w-10 rounded-full ring-2 ring-white"
                    src={member.avatarUrl}
                    alt={member.name}
                    title={member.name}
                />
                ))}
            </div>
            <button onClick={() => setIsEditMembersModalOpen(true)} className="ml-4 p-2 text-slate-500 rounded-full hover:bg-slate-200 hover:text-slate-700 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                  <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
              </svg>
            </button>
        </div>

        <div className="mb-6">
            <div className="flex justify-between items-center mb-1 text-sm">
                <span className="font-medium text-slate-600">Proje İlerlemesi</span>
                <span className="font-bold text-red-600">{progress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5">
              <div className="bg-red-600 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
            </div>
        </div>
        
        {/* Filter and View Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 bg-slate-50 py-3 z-30">
            <div className="flex items-center gap-4">
                <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                        <svg className="h-5 w-5 text-slate-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                        </svg>
                    </span>
                    <input
                        type="text"
                        placeholder="Görevlerde ara..."
                        value={taskSearchTerm}
                        onChange={(e) => setTaskSearchTerm(e.target.value)}
                        className="w-full max-w-xs pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"
                    />
                </div>
                {allTags.length > 0 && (
                    <div className="relative">
                        <select
                            value={selectedTag || ''}
                            onChange={(e) => setSelectedTag(e.target.value || null)}
                            className="appearance-none w-full max-w-xs px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"
                        >
                            <option value="">Tüm Etiketler</option>
                            {allTags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
                        </select>
                    </div>
                )}
            </div>
            
            <div className="flex items-center gap-4">
                <div ref={viewMenuRef} className="relative">
                    <button onClick={() => setIsViewMenuOpen(!isViewMenuOpen)} className="p-2 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300 hover:text-slate-800 transition-colors" aria-label="Görünümü değiştir">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
                        </svg>
                    </button>
                    {isViewMenuOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-20">
                            {viewOptions.map(option => (
                                <button key={option.id} onClick={() => { setViewMode(option.id); setIsViewMenuOpen(false); }} className={`block w-full text-left px-4 py-2 text-sm ${viewMode === option.id ? 'bg-red-50 text-red-600 font-semibold' : 'text-slate-700'} hover:bg-slate-100`}>
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>

        {viewMode === 'kanban' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.values(TaskStatus).map(status => (
                <div key={status} className="bg-white rounded-lg shadow p-4" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, status)}>
                    <h3 className="font-semibold text-slate-700 mb-4 border-b pb-2">{status} ({tasksByStatus[status].length})</h3>
                    <div className="space-y-3 min-h-[100px]">
                        {tasksByStatus[status].map(task => {
                            const assignees = project.members.filter(m => task.assigneeIds.includes(m.id));
                            return (
                                <div key={task.id} onClick={() => setSelectedTask(task)} draggable onDragStart={(e) => handleDragStart(e, task.id)} className={`bg-slate-50 rounded-md p-3 cursor-pointer hover:bg-slate-100 transition-colors ${draggedTaskId === task.id ? 'opacity-50' : ''}`}>
                                    <div className="flex flex-wrap gap-1 mb-2">
                                        {task.tags.map(tag => (
                                            <span key={tag.id} className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: tag.color, color: '#fff' }}>{tag.text}</span>
                                        ))}
                                    </div>
                                    <p className="text-slate-800 font-medium">{task.name}</p>
                                    {task.description && (<p className="text-sm text-slate-600 mt-1 line-clamp-2">{task.description}</p>)}
                                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200">
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getPriorityPillClass(task.priority)}`}>{task.priority}</span>
                                            {task.attachments && task.attachments.length > 0 && (
                                                <div className="flex items-center text-slate-500 text-xs">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                      <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a3 3 0 10-6 0v4a1 1 0 102 0V7a1 1 0 112 0v4a3 3 0 11-6 0V7a5 5 0 0110 0v4a5 5 0 01-10 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
                                                    </svg>
                                                    <span className="ml-1">{task.attachments.length}</span>
                                                </div>
                                            )}
                                            {task.comments.length > 0 && (
                                                <div className="flex items-center text-slate-500 text-xs">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
                                                    </svg>
                                                    <span>{task.comments.length}</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex -space-x-2 overflow-hidden">
                                            {assignees.length > 0 ? assignees.map(assignee => (
                                                <img key={assignee.id} src={assignee.avatarUrl} alt={assignee.name} title={assignee.name} className="h-6 w-6 rounded-full ring-2 ring-white" />
                                            )) : (
                                                <div className="h-6 w-6 rounded-full bg-slate-200 border-2 border-dashed border-slate-400 flex items-center justify-center" title="Atanmamış">
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-500">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {tasksByStatus[status].length === 0 && <p className="text-slate-400 text-sm text-center pt-4">{filteredTasks.length > 0 ? 'Bu sütunda görev yok.' : 'Filtreyle eşleşen görev bulunamadı.'}</p>}
                    </div>
                </div>
            ))}
            </div>
        )}

        {viewMode === 'tablo' && (
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="grid grid-cols-12 gap-4 font-semibold text-slate-600 bg-slate-50 p-4 text-sm border-b">
                    <div className="col-span-4">Görev</div>
                    <div className="col-span-2">Atanan Kişi</div>
                    <div className="col-span-2">Etiketler</div>
                    <div className="col-span-2">Durum</div>
                    <div className="col-span-1">Öncelik</div>
                    <div className="col-span-1 text-right">Yorumlar</div>
                </div>
                <div className="divide-y divide-slate-200">
                    {filteredTasks.length > 0 ? filteredTasks.map(task => {
                        const assignees = project.members.filter(m => task.assigneeIds.includes(m.id));
                        return (
                            <div key={task.id} className="grid grid-cols-12 gap-4 items-center p-4 hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedTask(task)}>
                               <div className="col-span-4">
                                    <p className="font-medium text-slate-800">{task.name}</p>
                                    {task.description && <p className="text-sm text-slate-500 line-clamp-1">{task.description}</p>}
                                </div>
                                <div className="col-span-2">
                                    <div className="flex -space-x-2 overflow-hidden">
                                        {assignees.length > 0 ? assignees.map(assignee => (
                                            <img key={assignee.id} src={assignee.avatarUrl} alt={assignee.name} title={assignee.name} className="h-6 w-6 rounded-full ring-2 ring-white" />
                                        )) : (
                                            <span className="text-sm text-slate-400">Atanmamış</span>
                                        )}
                                    </div>
                                </div>
                                <div className="col-span-2 flex flex-wrap gap-1">
                                    {task.tags.map(tag => (
                                        <span key={tag.id} className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: tag.color, color: '#fff' }}>{tag.text}</span>
                                    ))}
                                </div>
                                <div className="col-span-2" onClick={e => e.stopPropagation()}>
                                    <select value={task.status} onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)} className={`w-full text-xs font-semibold rounded-full border-0 focus:ring-0 focus:outline-none py-1 px-2 ${getStatusPillClass(task.status)}`}>
                                        {Object.values(TaskStatus).map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-1">
                                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getPriorityPillClass(task.priority)}`}>{task.priority}</span>
                                </div>
                                <div className="col-span-1 flex items-center justify-end text-slate-500">
                                    {task.attachments && task.attachments.length > 0 && (
                                        <div className="flex items-center text-slate-500 text-xs mr-3">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a3 3 0 10-6 0v4a1 1 0 102 0V7a1 1 0 112 0v4a3 3 0 11-6 0V7a5 5 0 0110 0v4a5 5 0 01-10 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
                                            </svg>
                                            <span className="ml-1">{task.attachments.length}</span>
                                        </div>
                                    )}
                                    {task.comments.length > 0 && (
                                        <>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
                                            </svg>
                                            <span>{task.comments.length}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        )
                    }) : (
                        <p className="text-slate-500 text-center p-8">Filtreyle eşleşen görev bulunamadı.</p>
                    )}
                </div>
            </div>
        )}

        {viewMode === 'zaman-cizelgesi' && <TimelineChartView project={{...project, tasks: filteredTasks}} onTaskClick={setSelectedTask} />}
        {viewMode === 'gantt' && <GanttChartView project={{...project, tasks: filteredTasks}} onTaskClick={setSelectedTask} />}

      </div>
      <Modal isOpen={isTaskFormOpen} onClose={() => setIsTaskFormOpen(false)} title="Yeni Görev Ekle">
        <TaskForm onSave={handleAddTask} onClose={() => setIsTaskFormOpen(false)} projectMembers={project.members} />
      </Modal>
      <TaskDetailsModal 
        task={selectedTask}
        projectId={project.id}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        onSave={handleUpdateTask}
        onDelete={handleDeleteTask}
        projectMembers={project.members}
      />
      <Modal isOpen={isEditMembersModalOpen} onClose={() => setIsEditMembersModalOpen(false)} title="Proje Üyelerini Düzenle">
        <div className="space-y-4">
            <div className="mt-2 space-y-2 max-h-60 overflow-y-auto border border-slate-300 rounded-md p-2">
                {allUsers.map(user => (
                <div key={user.id} className="flex items-center">
                    <input
                        id={`user-edit-${user.id}`}
                        type="checkbox"
                        checked={selectedMemberIds.includes(user.id)}
                        onChange={() => handleMemberToggle(user.id)}
                        className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                    />
                    <label htmlFor={`user-edit-${user.id}`} className="ml-3 flex items-center text-sm text-slate-700 cursor-pointer">
                        <img src={user.avatarUrl} alt={user.name} className="h-6 w-6 rounded-full mr-2" />
                        {user.name}
                    </label>
                </div>
                ))}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button onClick={() => setIsEditMembersModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200">İptal</button>
                <button onClick={handleSaveMembers} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Üyeleri Kaydet</button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

// Gantt and Timeline views receive the filtered tasks via the project prop.
// They need to be updated to handle cases where there are no tasks.
const GanttChartView = ({ project, onTaskClick }: { project: Project, onTaskClick: (task: Task) => void }) => {
    const tasksWithDates = project.tasks.filter(t => t.startDate && t.endDate);

    if (tasksWithDates.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center mt-6">
              <h3 className="text-xl font-semibold text-slate-700">Gantt Şeması</h3>
              <p className="text-slate-500 mt-2">Filtreyle eşleşen veya tarihleri ayarlanmış görev bulunamadı.</p>
            </div>
        );
    }
    
    // ... rest of Gantt chart logic
    const dayInMillis = 1000 * 60 * 60 * 24;

    const startDates = tasksWithDates.map(t => new Date(t.startDate).getTime());
    const endDates = tasksWithDates.map(t => new Date(t.endDate).getTime());

    const minDate = new Date(Math.min(...startDates));
    minDate.setDate(minDate.getDate() - 2); // Add some padding
    const maxDate = new Date(Math.max(...endDates));
    maxDate.setDate(maxDate.getDate() + 2); // Add some padding
    
    const totalDays = Math.ceil((maxDate.getTime() - minDate.getTime()) / dayInMillis);
    
    const timelineDates = Array.from({ length: totalDays }, (_, i) => {
        const date = new Date(minDate);
        date.setDate(date.getDate() + i);
        return date;
    });

    const getDaysDiff = (d1: Date, d2: Date) => Math.round((d2.getTime() - d1.getTime()) / dayInMillis);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIndex = getDaysDiff(minDate, today);

    return (
        <div className="bg-white rounded-lg shadow mt-6 overflow-x-auto">
            <div className="relative" style={{ minWidth: `${totalDays * 40 + 250}px` }}>
                {/* Header */}
                <div className="sticky top-0 z-10 grid bg-slate-100 border-b" style={{ gridTemplateColumns: `250px repeat(${totalDays}, 40px)` }}>
                   <div className="p-2 font-semibold text-slate-700 border-r">Görevler</div>
                   {timelineDates.map((date, i) => (
                       <div key={i} className="text-center border-l">
                           <div className="text-xs text-slate-500">{date.toLocaleString('tr-TR', { month: 'short' })}</div>
                           <div className="text-sm font-medium text-slate-700">{date.getDate()}</div>
                       </div>
                   ))}
                </div>
                 {/* Today Marker */}
                {todayIndex >= 0 && todayIndex < totalDays && (
                    <div className="absolute top-0 bottom-0 border-r-2 border-red-500 z-20" style={{ left: `${250 + todayIndex * 40}px` }}>
                       <div className="absolute -top-1 -ml-3 text-xs font-bold text-red-500 bg-white px-1 rounded-full">Bugün</div>
                    </div>
                )}
                {/* Task Rows */}
                <div className="relative">
                    {tasksWithDates.map((task) => {
                        const taskStart = new Date(task.startDate);
                        const taskEnd = new Date(task.endDate);

                        const startOffset = getDaysDiff(minDate, taskStart);
                        const duration = getDaysDiff(taskStart, taskEnd) + 1;
                        
                        return (
                            <div 
                                key={task.id}
                                className="grid items-center border-b hover:bg-slate-50"
                                style={{ gridTemplateColumns: `250px repeat(${totalDays}, 40px)` }}
                            >
                                <div className="p-2 border-r truncate text-sm font-medium text-slate-800">{task.name}</div>
                                <div style={{ gridColumn: `${startOffset + 2} / span ${duration}` }}>
                                    <div 
                                       onClick={() => onTaskClick(task)}
                                       className={`h-6 my-1 rounded-md text-white text-xs flex items-center px-2 truncate cursor-pointer border ${getStatusGanttBarClass(task.status)}`}
                                       title={`${task.name} (${task.status})`}
                                    >
                                       {task.name}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

const TimelineChartView = ({ project, onTaskClick }: { project: Project, onTaskClick: (task: Task) => void }) => {
    const tasksWithDates = project.tasks.filter(t => t.startDate);

    if (tasksWithDates.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center mt-6">
              <h3 className="text-xl font-semibold text-slate-700">Zaman Çizelgesi</h3>
              <p className="text-slate-500 mt-2">Filtreyle eşleşen veya başlangıç tarihi ayarlanmış görev bulunamadı.</p>
            </div>
        );
    }
    // ... rest of timeline chart logic
    const tasksByStartDate: { [key: string]: Task[] } = {};
    tasksWithDates.forEach(task => {
        if (task.startDate) {
            if (!tasksByStartDate[task.startDate]) {
                tasksByStartDate[task.startDate] = [];
            }
            tasksByStartDate[task.startDate].push(task);
        }
    });

    const dayInMillis = 1000 * 60 * 60 * 24;

    const startDates = tasksWithDates.map(t => new Date(t.startDate).getTime());
    const endDates = tasksWithDates.map(t => t.endDate ? new Date(t.endDate).getTime() : new Date(t.startDate).getTime());

    const minDate = new Date(Math.min(...startDates));
    minDate.setDate(minDate.getDate() - 1); // Padding
    const maxDate = new Date(Math.max(...endDates));
    maxDate.setDate(maxDate.getDate() + 5); // Padding
    
    const totalDays = Math.ceil((maxDate.getTime() - minDate.getTime()) / dayInMillis);
    
    const timelineDates = Array.from({ length: totalDays }, (_, i) => {
        const date = new Date(minDate);
        date.setDate(date.getDate() + i);
        return date;
    });

    const getDaysDiff = (d1: Date, d2: Date) => Math.round((d2.getTime() - d1.getTime()) / dayInMillis);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIndex = getDaysDiff(minDate, today);
    
    const dateToKey = (date: Date) => date.toISOString().split('T')[0];

    return (
        <div className="bg-white rounded-lg shadow mt-6 overflow-x-auto">
            <div className="relative" style={{ minWidth: `${totalDays * 200}px` }}>
                {/* Header */}
                <div className="sticky top-0 z-10 grid bg-slate-100 border-b" style={{ gridTemplateColumns: `repeat(${totalDays}, 200px)` }}>
                   {timelineDates.map((date, i) => (
                       <div key={i} className="text-center border-l p-2">
                           <div className="text-xs text-slate-500">{date.toLocaleString('tr-TR', { month: 'long' })}</div>
                           <div className="text-lg font-bold text-slate-700">{date.getDate()}</div>
                           <div className="text-sm text-slate-600">{date.toLocaleString('tr-TR', { weekday: 'long' })}</div>
                       </div>
                   ))}
                </div>
                {/* Today Marker */}
                {todayIndex >= 0 && todayIndex < totalDays && (
                    <div className="absolute top-0 bottom-0 border-r-2 border-red-500 z-20" style={{ left: `${todayIndex * 200}px` }}>
                       <div className="absolute top-0 -ml-3 mt-1 text-xs font-bold text-red-500 bg-white px-1 rounded-full transform -rotate-90 origin-bottom-left">Bugün</div>
                    </div>
                )}
                {/* Task Columns */}
                <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${totalDays}, 200px)` }}>
                    {timelineDates.map((date, i) => {
                        const dateKey = dateToKey(date);
                        const tasksForDay = tasksByStartDate[dateKey] || [];
                        return (
                            <div key={i} className="border-l p-2 space-y-2 min-h-[300px] bg-slate-50/50">
                                {tasksForDay.map(task => (
                                    <div 
                                        key={task.id}
                                        onClick={() => onTaskClick(task)}
                                        className="bg-white rounded-md p-2.5 cursor-pointer hover:shadow-md transition-shadow border border-slate-200"
                                    >
                                        <div className="flex flex-wrap gap-1 mb-1.5">
                                            {task.tags.map(tag => (
                                                <span key={tag.id} className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: tag.color, color: '#fff' }}>{tag.text}</span>
                                            ))}
                                        </div>
                                        <p className="text-slate-800 text-sm font-semibold truncate">{task.name}</p>
                                        <div className="flex items-center justify-between mt-2 text-xs">
                                            <span className={`px-1.5 py-0.5 text-xs font-semibold rounded-full ${getPriorityPillClass(task.priority)}`}>{task.priority}</span>
                                            {task.comments.length > 0 && (
                                                <div className="flex items-center text-slate-500">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-0.5" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
                                                    </svg>
                                                    <span>{task.comments.length}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}


export default ProjectDetails;