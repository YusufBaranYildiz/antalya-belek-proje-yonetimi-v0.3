import React, { useState } from 'react';
import { apiService } from '../services/apiService';
import { Member } from '../types';
import Spinner from './common/Spinner';

interface LoginPageProps {
  onLogin: (user: Member) => void;
  onSwitchToRegister: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return; // Çoklu tıklamayı önle
    
    setError('');
    setIsLoading(true);
    try {
      const { user } = await apiService.login(email, password);
      onLogin(user);
    } catch (err: any) {
      let errorMessage = 'Giriş başarısız oldu. Lütfen e-postanızı ve şifrenizi kontrol edin.';
      
      if (err && err.code === 'auth/user-not-found') {
        errorMessage = 'Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı.';
      } else if (err && err.code === 'auth/wrong-password') {
        errorMessage = 'Şifre yanlış.';
      } else if (err && err.code === 'auth/invalid-email') {
        errorMessage = 'Geçersiz e-posta adresi.';
      } else if (err && err.code === 'auth/too-many-requests') {
        errorMessage = 'Çok fazla başarısız deneme. Lütfen daha sonra tekrar deneyin.';
      } else if (err && err.code === 'auth/network-request-failed') {
        errorMessage = 'Ağ bağlantısı hatası. Lütfen internet bağlantınızı kontrol edin.';
      } else if (err && err.message && err.message.includes('Kullanıcı bilgileri bulunamadı')) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md">
            <div className="text-center mb-8">
                <img src="belek-image\belek.png" alt="Antalya Belek Üniversitesi Logo" className="h-16 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-slate-800">Proje Yönetim Sistemi</h1>
                <p className="text-slate-500 mt-2">Hesabınıza giriş yapın</p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                            E-posta Adresi
                        </label>
                        <div className="mt-1">
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-red-500 focus:border-red-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="password"className="block text-sm font-medium text-slate-700">
                            Şifre
                        </label>
                        <div className="mt-1">
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-red-500 focus:border-red-500"
                            />
                        </div>
                    </div>
                    
                    {error && <p className="text-sm text-red-600 text-center">{error}</p>}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                        >
                            {isLoading ? <Spinner size="sm" className="text-white"/> : 'Giriş Yap'}
                        </button>
                    </div>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Hesabınız yok mu?{' '}
                    <button onClick={onSwitchToRegister} className="font-medium text-red-600 hover:text-red-500">
                        Kayıt Olun
                    </button>
                </p>
            </div>
        </div>
    </div>
  );
};

export default LoginPage;
 //npm run build
//firebase deploy --only hosting tam bir değişiklik yaparsak
