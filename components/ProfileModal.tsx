import React, { useState, useEffect } from 'react';
import { Member } from '../types';
import Modal from './common/Modal';
import { apiService } from '../services/apiService';
import Spinner from './common/Spinner';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Member;
  onUpdateUser: (updatedUser: Member) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, currentUser, onUpdateUser }) => {
  const [name, setName] = useState(currentUser.name);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(currentUser.name);
  }, [currentUser]);

  const handleSave = async () => {
    if (!name.trim() || name.trim() === currentUser.name) {
      onClose();
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await apiService.updateUserProfile(currentUser.id, name.trim());
      onUpdateUser({ ...currentUser, name: name.trim() });
      onClose();
    } catch (err) {
      setError("Profil güncellenirken bir hata oluştu.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Profilim">
      <div className="space-y-4">
        <div className="flex flex-col items-center">
            <img src={currentUser.avatarUrl} alt={currentUser.name} className="h-24 w-24 rounded-full ring-4 ring-red-100" />
            <p className="text-sm text-slate-500 mt-2">{currentUser.email}</p>
        </div>
        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
            Ad Soyad
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200">
            İptal
          </button>
          <button 
            onClick={handleSave}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 flex items-center"
          >
            {isLoading && <Spinner size="sm" className="mr-2" />}
            Kaydet
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileModal;
