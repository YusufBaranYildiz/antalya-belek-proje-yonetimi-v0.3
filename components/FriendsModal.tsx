import React, { useState, useEffect, useMemo } from 'react';
import { Member, UserSocialData } from '../types';
import Modal from './common/Modal';
import { apiService } from '../services/apiService';
import Spinner from './common/Spinner';

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Member;
  allUsers: Member[];
  onStartChat: (friend: Member) => void;
}

type SocialTab = 'friends' | 'incoming' | 'sent' | 'add';

const FriendsModal: React.FC<FriendsModalProps> = ({ isOpen, onClose, currentUser, allUsers, onStartChat }) => {
    const [socialData, setSocialData] = useState<UserSocialData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<SocialTab>('friends');
    const [searchTerm, setSearchTerm] = useState('');

    const fetchSocialData = async () => {
        setIsLoading(true);
        const data = await apiService.getUserSocialData(currentUser.id, [currentUser, ...allUsers]);
        setSocialData(data);
        setIsLoading(false);
    };

    useEffect(() => {
        if (isOpen) {
            fetchSocialData();
        }
    }, [isOpen]);

    const handleAction = async (action: () => Promise<void>) => {
        await action();
        fetchSocialData();
    };
    
    const potentialFriends = useMemo(() => {
        if (!socialData) return [];
        const friendIds = new Set(socialData.friends.map(f => f.id));
        const sentRequestIds = new Set(socialData.sentRequests.map(r => r.user.id));
        const incomingRequestIds = new Set(socialData.incomingRequests.map(r => r.user.id));

        return allUsers.filter(user => 
            !friendIds.has(user.id) &&
            !sentRequestIds.has(user.id) &&
            !incomingRequestIds.has(user.id) &&
            user.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [socialData, allUsers, searchTerm]);


    const renderContent = () => {
        if (isLoading) return <div className="flex justify-center p-8"><Spinner /></div>;
        if (!socialData) return <p className="text-slate-500">Veriler yüklenemedi.</p>;
        
        switch (activeTab) {
            case 'friends':
                return socialData.friends.length > 0 ? socialData.friends.map(friend => (
                    <div key={friend.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                            <img src={friend.avatarUrl} alt={friend.name} className="h-8 w-8 rounded-full" />
                            <span className="font-medium text-slate-800">{friend.name}</span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => onStartChat(friend)} className="p-1.5 text-slate-500 hover:text-red-600"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.455.09-.934.09-1.425v-2.287a6.75 6.75 0 0 1-.61-3.483c0-3.726 3.023-6.75 6.75-6.75S21 5.274 21 9Z" /></svg></button>
                            <button onClick={() => handleAction(() => apiService.removeFriend(friend.id))} className="p-1.5 text-slate-500 hover:text-red-600"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.5 21c-2.39 0-4.62-.607-6.5-1.765Z" /></svg></button>
                        </div>
                    </div>
                )) : <p className="text-slate-500 text-center p-4">Henüz arkadaşınız yok.</p>;
            
            case 'incoming':
                 return socialData.incomingRequests.length > 0 ? socialData.incomingRequests.map(({ request, user }) => (
                    <div key={request.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                            <img src={user.avatarUrl} alt={user.name} className="h-8 w-8 rounded-full" />
                            <span className="font-medium text-slate-800">{user.name}</span>
                        </div>
                        <div className="flex gap-2">
                             <button onClick={() => handleAction(() => apiService.acceptFriendRequest(request.id, request.requesterId))} className="p-1.5 text-green-500 hover:text-green-700"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg></button>
                             <button onClick={() => handleAction(() => apiService.declineFriendRequest(request.id))} className="p-1.5 text-red-500 hover:text-red-700"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" /></svg></button>
                        </div>
                    </div>
                )) : <p className="text-slate-500 text-center p-4">Yeni arkadaşlık isteği yok.</p>;

            case 'sent':
                return socialData.sentRequests.length > 0 ? socialData.sentRequests.map(({ request, user }) => (
                     <div key={request.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                            <img src={user.avatarUrl} alt={user.name} className="h-8 w-8 rounded-full" />
                            <span className="font-medium text-slate-800">{user.name}</span>
                        </div>
                        <button onClick={() => handleAction(() => apiService.cancelFriendRequest(request.id))} className="text-sm text-red-600 hover:text-red-800">İptal Et</button>
                    </div>
                )) : <p className="text-slate-500 text-center p-4">Gönderilmiş istek yok.</p>;
            
            case 'add':
                return (
                    <div>
                        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Kullanıcı adı ile ara..." className="w-full px-3 py-2 mb-4 border border-slate-300 rounded-md"/>
                        {potentialFriends.map(user => (
                            <div key={user.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50">
                                <div className="flex items-center gap-3">
                                    <img src={user.avatarUrl} alt={user.name} className="h-8 w-8 rounded-full" />
                                    <span className="font-medium text-slate-800">{user.name}</span>
                                </div>
                                <button onClick={() => handleAction(() => apiService.sendFriendRequest(user.id))} className="text-sm text-red-600 hover:text-red-800 font-semibold">Ekle</button>
                            </div>
                        ))}
                    </div>
                );
        }
    }
    
    const TabButton = ({ tab, label, count }: { tab: SocialTab; label: string; count?: number }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === tab ? 'bg-red-100 text-red-700' : 'text-slate-600 hover:bg-slate-100'}`}
        >
            {label} {count !== undefined && count > 0 && <span className="ml-1 bg-red-500 text-white text-xs font-bold rounded-full px-1.5 py-0.5">{count}</span>}
        </button>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Arkadaşlarım">
            <div className="space-y-4">
                <div className="flex space-x-2 border-b border-slate-200 pb-2">
                    <TabButton tab="friends" label="Arkadaşlarım" />
                    <TabButton tab="incoming" label="İstekler" count={socialData?.incomingRequests.length} />
                    <TabButton tab="sent" label="Gönderilenler" />
                    <TabButton tab="add" label="Kullanıcı Ekle" />
                </div>
                <div className="min-h-[200px] max-h-64 overflow-y-auto space-y-2 pr-2">
                    {renderContent()}
                </div>
            </div>
        </Modal>
    );
};

export default FriendsModal;
