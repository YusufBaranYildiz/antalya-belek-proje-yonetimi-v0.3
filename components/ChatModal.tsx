import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Member, Message, ChatAttachment } from '../types';
import Modal from './common/Modal';
import { apiService } from '../services/apiService';
import Spinner from './common/Spinner';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Member;
  friend: Member;
}

const ChatModal: React.FC<ChatModalProps> = ({ isOpen, onClose, currentUser, friend }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const chatId = useMemo(() => {
        return [currentUser.id, friend.id].sort().join('_');
    }, [currentUser.id, friend.id]);

    useEffect(() => {
        if (!isOpen) return;
        setIsLoading(true);
        const unsubscribe = apiService.getMessages(chatId, (newMessages) => {
            setMessages(newMessages);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [isOpen, chatId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim() === '') return;
        try {
            await apiService.sendMessage(chatId, { text: newMessage.trim() });
            setNewMessage('');
        } catch (error) {
            console.error("Mesaj gönderilemedi:", error);
            alert("Mesaj gönderilirken bir hata oluştu.");
        }
    };
    
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const attachment = await apiService.uploadChatAttachment(chatId, file);
            await apiService.sendMessage(chatId, { attachment });
        } catch (error) {
             console.error("Dosya gönderilemedi:", error);
             alert("Dosya gönderilirken bir hata oluştu.");
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = '';
        }
    };
    
    const renderAttachment = (attachment: ChatAttachment) => {
        if (attachment.type.startsWith('image/')) {
            return <img src={attachment.url} alt={attachment.name} className="max-w-xs rounded-lg mt-2 cursor-pointer" onClick={() => window.open(attachment.url, '_blank')} />;
        }
        return (
            <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-2 bg-slate-200 p-2 rounded-lg hover:bg-slate-300">
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-slate-600"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12V9A1.5 1.5 0 0 0 7.5 7.5h-1.5a1.5 1.5 0 0 0-1.5 1.5v7.5m1.5-4.5h.75a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-.75.75h-.75a.75.75 0 0 1-.75-.75v-3a.75.75 0 0 1 .75-.75Zm6-4.5h1.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1-.75-.75v-3a.75.75 0 0 1 .75-.75Z" /></svg>
                 <span className="text-sm font-medium text-red-700 truncate">{attachment.name}</span>
            </a>
        );
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`${friend.name} ile Sohbet`}>
            <div className="flex flex-col h-[70vh]">
                <div className="flex-grow p-4 overflow-y-auto bg-slate-50 rounded-t-md">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-full"><Spinner /></div>
                    ) : messages.length > 0 ? (
                        <div className="space-y-4">
                            {messages.map(msg => {
                                const isSender = msg.senderId === currentUser.id;
                                return (
                                    <div key={msg.id} className={`flex items-end gap-2 ${isSender ? 'justify-end' : 'justify-start'}`}>
                                        {!isSender && <img src={friend.avatarUrl} alt={friend.name} className="h-6 w-6 rounded-full self-start" />}
                                        <div className={`max-w-xs md:max-w-md p-3 rounded-2xl ${isSender ? 'bg-red-500 text-white rounded-br-none' : 'bg-white text-slate-800 rounded-bl-none shadow-sm'}`}>
                                            {msg.text && <p className="text-sm">{msg.text}</p>}
                                            {msg.attachment && renderAttachment(msg.attachment)}
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>
                    ) : (
                        <div className="flex justify-center items-center h-full"><p className="text-slate-500">Henüz mesaj yok. İlk mesajı gönderin!</p></div>
                    )}
                </div>
                <div className="p-4 bg-white border-t border-slate-200 rounded-b-md">
                    <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                         <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                         <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="p-2 text-slate-500 hover:text-red-600 rounded-full disabled:opacity-50">
                            {isUploading ? <Spinner size="sm" /> : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.122 2.122l7.81-7.81" /></svg>}
                         </button>
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Bir mesaj yazın..."
                            className="w-full px-4 py-2 bg-slate-100 border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"
                        />
                        <button type="submit" className="bg-red-600 text-white rounded-full p-2 hover:bg-red-700 shrink-0" aria-label="Gönder">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" /></svg>
                        </button>
                    </form>
                </div>
            </div>
        </Modal>
    );
};

export default ChatModal;
