import React, { useState } from 'react';
import { TaskPriority, Member } from '../types';

interface TaskFormProps {
  onSave: (taskData: { name: string, priority: TaskPriority, description: string, startDate: string, endDate: string, assigneeIds: string[] }) => void;
  onClose: () => void;
  projectMembers: Member[];
}

const getPriorityTextColor = (p: TaskPriority): string => {
  switch (p) {
    case TaskPriority.High: return 'text-red-600';
    case TaskPriority.Medium: return 'text-yellow-600';
    case TaskPriority.Low: return 'text-green-600';
    default: return 'text-slate-900';
  }
};

const TaskForm: React.FC<TaskFormProps> = ({ onSave, onClose, projectMembers }) => {
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.Medium);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Lütfen bir görev adı girin.');
      return;
    }
    onSave({ name: name.trim(), priority, description, startDate, endDate, assigneeIds });
  };
  
  const handleAssigneeToggle = (memberId: string) => {
    setAssigneeIds(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };


  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="task-name" className="block text-sm font-medium text-slate-700">Görev Adı</label>
        <input
          type="text"
          id="task-name"
          value={name}
          onChange={e => setName(e.target.value)}
          className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
          autoFocus
        />
      </div>
       <div>
        <label htmlFor="task-description" className="block text-sm font-medium text-slate-700">Açıklama</label>
        <textarea
            id="task-description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={3}
            className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
            placeholder="Görevle ilgili detayları ekleyin..."
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700">Öncelik</label>
            <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className={`mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 font-semibold ${getPriorityTextColor(priority)}`}
            >
            {Object.values(TaskPriority).map(p => (
                <option key={p} value={p} className={`${getPriorityTextColor(p)} font-semibold`}>
                {p}
                </option>
            ))}
            </select>
        </div>
        <div>
            <label className="block text-sm font-medium text-slate-700">Atanan Kişiler</label>
            <div className="mt-1 max-h-24 overflow-y-auto border border-slate-300 rounded-md p-2 space-y-1">
                {projectMembers.map(member => (
                     <div key={member.id} className="flex items-center">
                        <input
                        id={`assignee-new-${member.id}`}
                        type="checkbox"
                        checked={assigneeIds.includes(member.id)}
                        onChange={() => handleAssigneeToggle(member.id)}
                        className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                        />
                        <label htmlFor={`assignee-new-${member.id}`} className="ml-3 flex items-center text-sm text-slate-700 cursor-pointer">
                            <img src={member.avatarUrl} alt={member.name} className="h-5 w-5 rounded-full mr-2" />
                            {member.name}
                        </label>
                    </div>
                ))}
                 {projectMembers.length === 0 && <p className="text-xs text-slate-500">Bu projede atanacak üye yok.</p>}
            </div>
        </div>
        <div>
            <label htmlFor="task-start-date" className="block text-sm font-medium text-slate-700">Başlangıç Tarihi</label>
            <input
                type="date"
                id="task-start-date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
            />
        </div>
        <div>
             <label htmlFor="task-end-date" className="block text-sm font-medium text-slate-700">Bitiş Tarihi</label>
            <input
                type="date"
                id="task-end-date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
            />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200">İptal</button>
        <button onClick={handleSave} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Görevi Ekle</button>
      </div>
    </div>
  );
};

export default TaskForm;