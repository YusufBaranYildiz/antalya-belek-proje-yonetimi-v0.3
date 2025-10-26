import React, { useState, useEffect } from 'react';
import { Task, TaskPriority, Comment, Tag, Member } from '../types';
import Modal from './common/Modal';
import ConfirmationModal from './common/ConfirmationModal';

interface TaskDetailsModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedTask: Task) => void;
  onDelete: (taskId: string) => void;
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

const COLORS = ['#4F46E5', '#DB2777', '#059669', '#9333EA', '#F59E0B', '#64748B'];

const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({ task, isOpen, onClose, onSave, onDelete, projectMembers }) => {
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.Medium);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [newComment, setNewComment] = useState('');
  const [newTag, setNewTag] = useState('');
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (task) {
      setName(task.name);
      setPriority(task.priority);
      setDescription(task.description || '');
      setStartDate(task.startDate || '');
      setEndDate(task.endDate || '');
      setComments(task.comments || []);
      setTags(task.tags || []);
      setAssigneeIds(task.assigneeIds || []);
    }
  }, [task]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Lütfen bir görev adı girin.');
      return;
    }
    if (task) {
      onSave({ ...task, name: name.trim(), priority, description, startDate, endDate, comments, tags, assigneeIds });
    }
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    const comment: Comment = {
      id: `comment-${Date.now()}`,
      text: newComment.trim(),
      author: 'Kullanıcı',
      timestamp: new Date().toISOString(),
    };
    setComments([...comments, comment]);
    setNewComment('');
  };
  
  const handleAddTag = () => {
    if (!newTag.trim() || tags.some(tag => tag.text === newTag.trim())) return;
    const tag: Tag = {
        id: `tag-${Date.now()}`,
        text: newTag.trim(),
        color: COLORS[tags.length % COLORS.length],
    };
    setTags([...tags, tag]);
    setNewTag('');
  };

  const handleRemoveTag = (tagId: string) => {
    setTags(tags.filter(tag => tag.id !== tagId));
  };
  
  const handleAssigneeToggle = (memberId: string) => {
    setAssigneeIds(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    );
  };


  const handleDeleteConfirm = () => {
    if (task) {
        onDelete(task.id);
    }
    setIsConfirmDeleteOpen(false);
  }

  if (!task) return null;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Görevi Düzenle">
        <div className="space-y-6">
          {/* Düzenleme Formu */}
          <div>
              <label htmlFor="task-name-edit" className="block text-sm font-medium text-slate-700">Görev Adı</label>
              <input
                  type="text"
                  id="task-name-edit"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
              />
          </div>
          <div>
              <label htmlFor="task-description-edit" className="block text-sm font-medium text-slate-700">Açıklama</label>
              <textarea
                  id="task-description-edit"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={3}
                  className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                  placeholder="Görevle ilgili detayları ekleyin..."
              />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                  <label htmlFor="task-priority-edit" className="block text-sm font-medium text-slate-700">Öncelik</label>
                  <select
                      id="task-priority-edit"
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
                            id={`assignee-edit-${member.id}`}
                            type="checkbox"
                            checked={assigneeIds.includes(member.id)}
                            onChange={() => handleAssigneeToggle(member.id)}
                            className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                            />
                            <label htmlFor={`assignee-edit-${member.id}`} className="ml-3 flex items-center text-sm text-slate-700 cursor-pointer">
                                <img src={member.avatarUrl} alt={member.name} className="h-5 w-5 rounded-full mr-2" />
                                {member.name}
                            </label>
                        </div>
                    ))}
                    {projectMembers.length === 0 && <p className="text-xs text-slate-500">Bu projede atanacak üye yok.</p>}
                </div>
              </div>
              <div>
                  <label htmlFor="task-start-date-edit" className="block text-sm font-medium text-slate-700">Başlangıç Tarihi</label>
                  <input
                      type="date"
                      id="task-start-date-edit"
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                  />
              </div>
              <div>
                  <label htmlFor="task-end-date-edit" className="block text-sm font-medium text-slate-700">Bitiş Tarihi</label>
                  <input
                      type="date"
                      id="task-end-date-edit"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                  />
              </div>
          </div>
          
           {/* Etiketler Bölümü */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Etiketler</label>
            <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                    <span key={tag.id} className="flex items-center text-xs font-semibold px-2 py-1 rounded-full text-white" style={{backgroundColor: tag.color}}>
                        {tag.text}
                        <button onClick={() => handleRemoveTag(tag.id)} className="ml-1.5 text-white hover:opacity-75">
                            &times;
                        </button>
                    </span>
                ))}
            </div>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    placeholder="Yeni etiket ekle..."
                    className="flex-grow block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                />
                <button onClick={handleAddTag} className="px-4 py-2 text-sm font-medium text-white bg-slate-500 rounded-md hover:bg-slate-600 shrink-0">Ekle</button>
            </div>
          </div>


          {/* Yorumlar Bölümü */}
          <div className="space-y-4">
            <h4 className="text-lg font-medium text-slate-800 border-b pb-2">Yorumlar</h4>
            <div className="max-h-48 overflow-y-auto space-y-3 pr-2">
              {comments.length > 0 ? comments.map(comment => (
                <div key={comment.id} className="bg-slate-100 rounded-md p-3">
                  <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                    <span className="font-semibold">{comment.author}</span>
                    <span>{new Date(comment.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-slate-800">{comment.text}</p>
                </div>
              )) : (
                <p className="text-slate-500 text-sm">Bu görev için henüz yorum yok.</p>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Bir yorum ekle..."
                className="flex-grow block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 text-slate-900"
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
              />
              <button onClick={handleAddComment} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 shrink-0">Gönder</button>
            </div>
          </div>

          {/* Eylemler */}
          <div className="flex justify-between items-center pt-4 border-t border-slate-200">
            <button onClick={() => setIsConfirmDeleteOpen(true)} className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100">Görevi Sil</button>
            <div className="flex gap-3">
              <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200">İptal</button>
              <button onClick={handleSave} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Değişiklikleri Kaydet</button>
            </div>
          </div>
        </div>
      </Modal>
      <ConfirmationModal
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Görevi Sil"
        message="Bu görevi kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz."
      />
    </>
  );
};

export default TaskDetailsModal;