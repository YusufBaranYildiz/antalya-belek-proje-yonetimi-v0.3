import React, { useState, useEffect, useRef } from 'react';
import { Task, TaskPriority, Comment, Tag, Member, Attachment } from '../types';
import Modal from './common/Modal';
import ConfirmationModal from './common/ConfirmationModal';
import { apiService } from '../services/apiService';
import Spinner from './common/Spinner';

interface TaskDetailsModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedTask: Task) => void;
  onDelete: (taskId: string) => void;
  projectMembers: Member[];
  projectId: string;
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

const FileTypeIcon = ({ mimeType }: { mimeType: string }) => {
    let iconPath = "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z";
    if (mimeType.startsWith('image/')) {
        iconPath = "m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z";
    } else if (mimeType === 'application/pdf') {
        iconPath = "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12V9A1.5 1.5 0 0 0 7.5 7.5h-1.5a1.5 1.5 0 0 0-1.5 1.5v7.5m1.5-4.5h.75a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-.75.75h-.75a.75.75 0 0 1-.75-.75v-3a.75.75 0 0 1 .75-.75Zm6-4.5h1.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1-.75-.75v-3a.75.75 0 0 1 .75-.75Z";
    }
    return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-slate-500 shrink-0">
            <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
        </svg>
    );
};

const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({ task, isOpen, onClose, onSave, onDelete, projectMembers, projectId }) => {
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.Medium);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newTag, setNewTag] = useState('');
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      setAttachments(task.attachments || []);
    }
  }, [task]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Lütfen bir görev adı girin.');
      return;
    }
    if (task) {
      onSave({ ...task, name: name.trim(), priority, description, startDate, endDate, comments, tags, assigneeIds, attachments });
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
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !task) return;

    setIsUploading(true);
    setUploadError('');
    try {
        const newAttachment = await apiService.uploadAttachment(projectId, task.id, file);
        setAttachments(prev => [...prev, newAttachment]);
    } catch (error) {
        console.error("Dosya yüklenemedi:", error);
        setUploadError("Dosya yüklenemedi. Lütfen tekrar deneyin.");
    } finally {
        setIsUploading(false);
        if (e.target) {
            e.target.value = '';
        }
    }
  };
  
  const handleDeleteAttachment = async (attachmentId: string, attachmentUrl: string) => {
    const originalAttachments = attachments;
    setAttachments(prev => prev.filter(att => att.id !== attachmentId));
    try {
        await apiService.deleteAttachment(attachmentUrl);
    } catch (error) {
        console.error("Ek silinemedi:", error);
        alert("Ek silinirken bir hata oluştu. Sayfayı yenileyip tekrar deneyin.");
        setAttachments(originalAttachments);
    }
  };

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

          {/* Ekler Bölümü */}
          <div className="space-y-4">
            <h4 className="text-lg font-medium text-slate-800 border-b pb-2">Ekler</h4>
             <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                {attachments.map(att => (
                    <div key={att.id} className="flex items-center justify-between bg-slate-100 rounded-md p-2">
                        <div className="flex items-center gap-3">
                            <FileTypeIcon mimeType={att.type} />
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-red-600 hover:underline truncate" title={att.name}>
                                {att.name}
                            </a>
                        </div>
                        <button onClick={() => handleDeleteAttachment(att.id, att.url)} className="text-slate-400 hover:text-red-600 font-bold text-lg px-2 shrink-0">&times;</button>
                    </div>
                ))}
                {attachments.length === 0 && <p className="text-slate-500 text-sm">Bu görev için henüz ek yok.</p>}
            </div>
            <div>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full flex items-center justify-center gap-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                    <>
                      <Spinner size="sm" />
                      <span>Yükleniyor...</span>
                    </>
                ) : (
                   <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
                    </svg>
                    <span>Dosya Yükle</span>
                   </>
                )}
              </button>
              {uploadError && <p className="text-sm text-red-600 mt-1">{uploadError}</p>}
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
