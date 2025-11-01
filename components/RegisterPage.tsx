import React, { useState } from 'react';
import { apiService } from '../services/apiService';
import Spinner from './common/Spinner';

interface RegisterPageProps {
  onRegisterSuccess: (user: any) => void;
  onSwitchToLogin: () => void;
}

const RegisterPage: React.FC<RegisterPageProps> = ({ onRegisterSuccess, onSwitchToLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return; // Çoklu tıklamayı önle
    
    if (password.length < 6) {
        setError("Şifre en az 6 karakterklklk olmalıdır.");
        return;
    }
    setError('');
    setIsLoading(true);
    try {
      console.log('Register başladı:', { name, email });
      await apiService.register(name, email, password);
      console.log('Register başarılı, giriş yapılıyor...');
      
      // Kayıt olduktan sonra otomatik giriş yap
      const { user } = await apiService.login(email, password);
      console.log('Otomatik giriş başarılı, kullanıcı:', user);
      onRegisterSuccess(user);
    } catch (err: any) {
      if (err && err.code === 'auth/email-already-in-use') {
          setError('Bu e-posta adresi zaten kullanılıyor.');
      } else if (err && err.code === 'auth/weak-password') {
          setError('Şifre çok zayıf. Daha güçlü bir şifre seçin.');
      } else if (err && err.code === 'auth/invalid-email') {
          setError('Geçersiz e-posta adresi.');
      } else {
          setError('Kayıt başarısız oldu. Lütfen bilgilerinizi kontrol edin.');
      }
      console.error(err);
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
                <p className="text-slate-500 mt-2">Yeni bir hesap oluşturun</p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                            Ad Soyad
                        </label>
                        <div className="mt-1">
                            <input
                                id="name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-red-500 focus:border-red-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="email-register" className="block text-sm font-medium text-slate-700">
                            E-posta Adresi
                        </label>
                        <div className="mt-1">
                            <input
                                id="email-register"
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
                        <label htmlFor="password-register" className="block text-sm font-medium text-slate-700">
                            Şifre
                        </label>
                        <div className="mt-1">
                            <input
                                id="password-register"
                                name="password"
                                type="password"
                                autoComplete="new-password"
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
                            {isLoading ? <Spinner size="sm" className="text-white" /> : 'Kayıt Ol'}
                        </button>
                    </div>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Zaten bir hesabınız var mı?{' '}
                    <button onClick={onSwitchToLogin} className="font-medium text-red-600 hover:text-red-500">
                        Giriş Yapın
                    </button>
                </p>
            </div>
        </div>
    </div>
  );
};

export default RegisterPage;
