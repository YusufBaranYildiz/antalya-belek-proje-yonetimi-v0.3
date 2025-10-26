import React from 'react';
import { Project, TaskStatus } from '../types';

interface ProjectCardProps {
  project: Project;
  onSelectProject: (project: Project) => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelectProject, onEditProject, onDeleteProject }) => {
  const completedTasks = project.tasks.filter(task => task.status === TaskStatus.Done).length;
  const totalTasks = project.tasks.length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const dueDate = new Date(project.dueDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  const isOverdue = dueDate < today;

  return (
    <div 
      className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 cursor-pointer flex flex-col relative"
      onClick={() => onSelectProject(project)}
    >
      <div className="absolute top-2 right-2 z-10 flex gap-1">
          <button
              onClick={(e) => {
                  e.stopPropagation();
                  onEditProject(project);
              }}
              className="p-2 text-slate-400 rounded-full hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Projeyi düzenle"
          >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                  <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
              </svg>
          </button>
          <button
              onClick={(e) => {
                  e.stopPropagation();
                  onDeleteProject(project.id);
              }}
              className="p-2 text-slate-400 rounded-full hover:bg-red-100 hover:text-red-600 transition-colors"
              aria-label="Projeyi sil"
          >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
              </svg>
          </button>
      </div>
      <div className="p-6 flex-grow">
        <h3 className="text-xl font-bold text-slate-800 mb-2">{project.title}</h3>
        <p className="text-slate-600 text-sm mb-4 line-clamp-2">{project.description}</p>
        <div className="flex items-center text-sm text-slate-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span>Bitiş: {new Date(project.dueDate).toLocaleDateString()}</span>
           {isOverdue && <span className="ml-2 text-xs font-semibold text-red-500 bg-red-100 px-2 py-0.5 rounded-full">Gecikmiş</span>}
        </div>
      </div>
      <div className="px-6 pb-6">
        <div className="flex items-center mb-4">
            <div className="flex -space-x-2 overflow-hidden">
                {project.members.slice(0, 3).map(member => (
                    <img
                        key={member.id}
                        className="inline-block h-8 w-8 rounded-full ring-2 ring-white"
                        src={member.avatarUrl}
                        alt={member.name}
                        title={member.name}
                    />
                ))}
            </div>
            {project.members.length > 3 && (
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-200 text-xs font-medium text-slate-600 ring-2 ring-white ml-1">
                +{project.members.length - 3}
                </div>
            )}
        </div>
        <div className="flex justify-between items-center mb-1 text-sm">
            <span className="font-medium text-slate-600">İlerleme</span>
            <span className="font-bold text-red-600">{progress}%</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2.5">
          <div className="bg-red-600 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="text-xs text-slate-500 mt-1 text-right">{totalTasks} görevden {completedTasks}'i tamamlandı</div>
      </div>
    </div>
  );
};

export default ProjectCard;