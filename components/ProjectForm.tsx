import React, { useState, useEffect, useRef } from 'react';
import { Project, Task, TaskStatus, Member } from '../types';
import { suggestTasksForProject } from '../services/geminiService';
import Spinner from './common/Spinner';

interface ProjectFormProps {
  onSave: (project: Omit<Project, 'id'> | Project) => void;
  onClose: () => void;
  projectToEdit?: Project | null;
  allUsers: Member[];
}

const ProjectForm: React.FC<ProjectFormProps> = ({ onSave, onClose, projectToEdit, allUsers }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentMembers, setCurrentMembers] = useState<Member[]>([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [isSuggestingTasks, setIsSuggestingTasks] = useState(false);
  const [memberError, setMemberError] = useState('');
  

  useEffect(() => {
    if (projectToEdit) {
      setTitle(projectToEdit.title);
      setDescription(projectToEdit.description);
      setDueDate(projectToEdit.dueDate);
      setTasks(projectToEdit.tasks);
      setCurrentMembers(projectToEdit.members);
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
      setTasks([]);
      setCurrentMembers([]);
    }
  }, [projectToEdit]);
  

  const handleSuggestTasks = async () => {
    if (!title) {
        alert("Lütfen önce bir proje başlığı girin.");
        return;
    }
    setIsSuggestingTasks(true);
    try {
      const suggestedTasks = await suggestTasksForProject(title, description);
      const newTasks = suggestedTasks.map(task => ({
        ...task,
        id: `task-${Date.now()}-${Math.random()}`,
        status: TaskStatus.ToDo,
      }));
      setTasks(prevTasks => [...prevTasks, ...newTasks]);
    } catch (error) {
      console.error('Görevler önerilemedi:', error);
      alert('Görev önerileri alınamadı. Lütfen tekrar deneyin.');
    } finally {
      setIsSuggestingTasks(false);
    }
  };
  
  const handleAddMember = () => {
    setMemberError('');
    const nameToAdd = newMemberName.trim();
    if (!nameToAdd) return;

    if (currentMembers.some(member => member.name.toLowerCase() === nameToAdd.toLowerCase())) {
        setMemberError("Bu kullanıcı zaten projede mevcut.");
        return;
    }

    let userToAdd = allUsers.find(user => user.name.toLowerCase() === nameToAdd.toLowerCase());
    
    if (!userToAdd) {
        setMemberError("Sistemde bu isimde bir kullanıcı bulunamadı.");
        return;
    }
    
    setCurrentMembers(prev => [...prev, userToAdd!]);
    setNewMemberName('');
  };

  const handleRemoveMember = (memberId: string) => {
    setCurrentMembers(prev => prev.filter(member => member.id !== memberId));
  };

  // FIX: The project data passed to `onSave` must include `ownerId` and `memberIds` to match the `Project` type definition.
  // This calculates `memberIds` from the `currentMembers` state and adds `ownerId` from `projectToEdit` (if available)
  // or a placeholder for new projects.
  const handleSave = () => {
    if (!title || !description || !dueDate) {
      alert('Lütfen tüm alanları doldurun');
      return;
    }

    const memberIds = currentMembers.reduce((acc, member) => {
        acc[member.id] = true;
        return acc;
    }, {} as { [key: string]: boolean });
    
    const projectData = {
      title,
      description,
      dueDate,
      tasks,
      members: currentMembers,
      memberIds,
    };

    if (projectToEdit) {
      onSave({ ...projectData, id: projectToEdit.id, ownerId: projectToEdit.ownerId });
    } else {
      onSave({ ...projectData, ownerId: '' });
    }
    
    onClose();
  };

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-slate-700">Proje Başlığı</label>
        <input type="text" id="title" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900" />
      </div>
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-700">Açıklama</label>
        <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} rows={4} className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"></textarea>
      </div>
      <div>
        <label htmlFor="dueDate" className="block text-sm font-medium text-slate-700">Bitiş Tarihi</label>
        <input type="date" id="dueDate" value={dueDate} onChange={e => setDueDate(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Proje Üyeleri</label>
        <div className="p-2 border border-slate-300 rounded-md min-h-[100px] max-h-48 overflow-y-auto">
            {currentMembers.length > 0 ? (
                <div className="space-y-2">
                    {currentMembers.map(member => (
                        <div key={member.id} className="flex items-center justify-between bg-slate-100 p-2 rounded-md">
                           <div className="flex items-center">
                             <img src={member.avatarUrl} alt={member.name} className="w-6 h-6 rounded-full mr-3" />
                             <span className="text-sm font-medium text-slate-800">{member.name}</span>
                           </div>
                            <button onClick={() => handleRemoveMember(member.id)} className="text-slate-400 hover:text-red-600 font-bold text-lg px-2">&times;</button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex items-center justify-center h-full">
                    <p className="text-sm text-slate-400">Bu projede henüz üye yok.</p>
                </div>
            )}
        </div>

        <div className="flex items-center gap-2 mt-2">
            <input
                type="text"
                value={newMemberName}
                onChange={e => {
                  setNewMemberName(e.target.value);
                  if (memberError) setMemberError('');
                }}
                placeholder="Kayıtlı kullanıcı adı yazın..."
                className="flex-grow block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                 onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMember();
                    }
                 }}
            />
            <button 
              onClick={handleAddMember}
              type="button"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-600 rounded-md hover:bg-slate-700 shrink-0"
            >
              Üye Ekle
            </button>
        </div>
        {memberError && <p className="text-sm text-red-600 mt-1">{memberError}</p>}
      </div>
      
      <div>
          <h4 className="text-lg font-medium text-slate-800 mb-2">Görevler</h4>
          <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
            {tasks.length > 0 ? (
              tasks.map(task => (
                <div key={task.id} className="bg-slate-100 p-2 rounded-md text-sm text-slate-700">{task.name}</div>
              ))
            ) : (
              <p className="text-slate-500 text-sm">Henüz görev eklenmedi. Başlamak için yapay zeka öneri düğmesini kullanın!</p>
            )}
          </div>
          <button
              onClick={handleSuggestTasks}
              disabled={isSuggestingTasks}
              className="mt-4 w-full flex items-center justify-center gap-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-md px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
              {isSuggestingTasks ? (
                  <>
                      <Spinner size="sm" />
                      <span>Fikirler Üretiliyor...</span>
                  </>
              ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z" />
                    </svg>
                    Yapay Zeka ile Görev Öner
                  </>
              )}
          </button>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200">İptal</button>
        <button onClick={handleSave} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Projeyi Kaydet</button>
      </div>
    </div>
  );
};

export default ProjectForm;