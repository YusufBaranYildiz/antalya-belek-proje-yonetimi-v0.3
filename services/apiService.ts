import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  updateProfile
} from "firebase/auth";
import { 
    getFirestore, 
    collection, 
    doc, 
    setDoc, 
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where
} from "firebase/firestore";

import { firebaseConfig } from './firebaseConfig';
import { Project, Member } from '../types';

class FirebaseService {
  private app;
  private auth;
  private db;
  private authPromise: Promise<Member | null> | null = null;

  constructor() {
    this.app = initializeApp(firebaseConfig);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
    
    // Firebase bağlantısını test et
    this.testConnection();
  }

  private async testConnection() {
    try {
      console.log('Firebase bağlantısı test ediliyor...');
      console.log('Auth durumu:', this.auth.currentUser);
      console.log('Firebase config:', firebaseConfig);
      
      const testDoc = doc(this.db, 'test', 'connection');
      await setDoc(testDoc, { test: true, timestamp: new Date() });
      console.log('Firebase bağlantısı başarılı!');
      
      // Firestore erişim testi
      const testRead = await getDoc(testDoc);
      console.log('Firestore okuma testi:', testRead.exists());
    } catch (error) {
      console.error('Firebase bağlantı hatası:', error);
      console.error('Hata detayı:', error.message);
    }
  }

  // --- AUTH METHODS ---

  async register(name: string, email: string, password: string): Promise<void> {
    const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
    const user = userCredential.user;
    
    // FIX: Explicitly define avatarUrl as user.photoURL might not be updated immediately.
    const avatarUrl = `https://i.pravatar.cc/150?u=${email}`;
    // Firebase Authentication profiline adı ekle
    await updateProfile(user, { displayName: name, photoURL: avatarUrl });

    // Firestore'da kullanıcı dokümanı oluştur
    await setDoc(doc(this.db, "users", user.uid), {
      id: user.uid,
      name: name,
      email: email,
      // FIX: Use the explicitly defined avatarUrl instead of user.photoURL.
      avatarUrl: avatarUrl
    });
  }

  async login(email: string, password: string): Promise<{ token: string, user: Member }> {
    console.log('Login başladı:', email);
    
    const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
    const user = userCredential.user;
    console.log('Firebase auth başarılı, user:', user.uid);
    console.log('Auth currentUser:', this.auth.currentUser);
    
    const token = await user.getIdToken();
    console.log('Token alındı');
    
    const userDoc = await getDoc(doc(this.db, "users", user.uid));
    console.log('User doc okundu, exists:', userDoc.exists());
    
    if (!userDoc.exists()) {
      console.log('User doc bulunamadı, yeni kullanıcı oluşturuluyor...');
      // Kullanıcı dokümanı yoksa oluştur
      const newUser: Member = {
        id: user.uid,
        name: user.displayName || 'İsimsiz Kullanıcı',
        email: user.email!,
        avatarUrl: user.photoURL || `https://i.pravatar.cc/150?u=${user.email!}`
      };
      await setDoc(doc(this.db, "users", user.uid), newUser);
      console.log('Yeni kullanıcı oluşturuldu');
      return { token, user: newUser };
    }
    
    const userData = userDoc.data() as Member;
    console.log('Login başarılı, kullanıcı:', userData);
    console.log('Auth currentUser sonrası:', this.auth.currentUser);
    return { token, user: userData };
  }
  
  logout(): Promise<void> {
    return signOut(this.auth);
  }

  checkAuth(): Promise<Member | null> {
    // Eğer zaten bir auth check devam ediyorsa, aynı promise'i döndür
    if (this.authPromise) {
      return this.authPromise;
    }

    this.authPromise = new Promise((resolve, reject) => {
        // Timeout ekle - 3 saniye sonra null döndür
        const timeout = setTimeout(() => {
            this.authPromise = null;
            resolve(null);
        }, 3000);

        const unsubscribe = onAuthStateChanged(this.auth, async (user) => {
            try {
                clearTimeout(timeout);
                if (user) {
                    const userDoc = await getDoc(doc(this.db, "users", user.uid));
                    if (userDoc.exists()) {
                        unsubscribe();
                        this.authPromise = null;
                        resolve(userDoc.data() as Member);
                    } else {
                        // Eğer Firestore'da kullanıcı dokümanı yoksa (nadiren olabilir), oluştur
                        const newUserDoc: Member = {
                            id: user.uid,
                            name: user.displayName || 'İsimsiz Kullanıcı',
                            email: user.email!,
                            avatarUrl: user.photoURL || `https://i.pravatar.cc/150?u=${user.email!}`
                        };
                        await setDoc(doc(this.db, "users", user.uid), newUserDoc);
                        unsubscribe();
                        this.authPromise = null;
                        resolve(newUserDoc);
                    }
                } else {
                    unsubscribe();
                    this.authPromise = null;
                    resolve(null);
                }
            } catch (error) {
                clearTimeout(timeout);
                unsubscribe();
                this.authPromise = null;
                reject(error);
            }
        });
    });

    return this.authPromise;
  }

  // --- DATA METHODS ---
  
  async getUsers(): Promise<Member[]> {
    try {
      console.log('getUsers çağrıldı');
      const usersCol = collection(this.db, 'users');
      const userSnapshot = await getDocs(usersCol);
      console.log('getUsers başarılı:', userSnapshot.docs.length, 'kullanıcı');
      return userSnapshot.docs.map(doc => doc.data() as Member);
    } catch (error) {
      console.error('getUsers hatası:', error);
      return [];
    }
  }

  async getProjects(): Promise<Project[]> {
    console.log('getProjects çağrıldı');
    console.log('Auth currentUser:', this.auth.currentUser);
    
    if (!this.auth.currentUser) {
      console.log('getProjects: Kullanıcı giriş yapmamış');
      return [];
    }
    
    try {
      console.log('getProjects: Kullanıcı UID:', this.auth.currentUser.uid);
      
      // Önce tüm projeleri çek (test için)
      const allProjectsCol = collection(this.db, 'projects');
      const allProjectsSnapshot = await getDocs(allProjectsCol);
      console.log('Tüm projeler:', allProjectsSnapshot.docs.length);
      
      // Kullanıcının üye olduğu projeleri çek
      const projectsCol = collection(this.db, 'projects');
      const q = query(projectsCol, where(`memberIds.${this.auth.currentUser.uid}`, "==", true));

      const projectSnapshot = await getDocs(q);
      console.log('Kullanıcı projeleri:', projectSnapshot.docs.length);
      
      // Query hata kontrolü
      if (projectSnapshot.empty) {
        console.log('Kullanıcının hiç projesi yok veya query hatası');
        // Alternatif olarak tüm projeleri döndür (test için)
        return allProjectsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Project));
      }
      
      return projectSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Project));
    } catch (error) {
      console.error("Projeler alınırken hata:", error);
      console.error("Hata detayı:", error.message);
      console.error("Hata kodu:", error.code);
      return [];
    }
  }

  async saveProject(projectData: Omit<Project, 'id'> | Project): Promise<Project> {
    if (!this.auth.currentUser) throw new Error("Yetkilendirme gerekli.");

    console.log('saveProject çağrıldı, kullanıcı:', this.auth.currentUser.uid);
    console.log('Proje verisi:', projectData);

    const projectDataWithMembers = { ...projectData };

    if (!('id' in projectData)) { // Sadece yeni proje oluşturulurken
        console.log('Yeni proje oluşturuluyor...');
        const creatorId = this.auth.currentUser.uid;
        const creatorIsMember = projectDataWithMembers.members.some(member => member.id === creatorId);
        if (!creatorIsMember) {
            const userDoc = await getDoc(doc(this.db, "users", creatorId));
            if (userDoc.exists()) {
                projectDataWithMembers.members.push(userDoc.data() as Member);
            }
        }
    }

    const memberIds = projectDataWithMembers.members.reduce((acc, member) => {
        acc[member.id] = true;
        return acc;
    }, {} as {[key: string]: boolean});

    console.log('Member IDs:', memberIds);

    if ('id' in projectDataWithMembers) { // Update
      console.log('Proje güncelleniyor:', projectDataWithMembers.id);
      const projectRef = doc(this.db, 'projects', projectDataWithMembers.id);
      await updateDoc(projectRef, { ...projectDataWithMembers, memberIds });
      return projectDataWithMembers as Project;
    } else { // Create
      console.log('Yeni proje kaydediliyor...');
      const docRef = await addDoc(collection(this.db, 'projects'), {
          ...projectDataWithMembers,
          memberIds,
          ownerId: this.auth.currentUser.uid,
      });
      console.log('Proje kaydedildi, ID:', docRef.id);
      return { ...projectDataWithMembers, id: docRef.id } as Project;
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    if (!this.auth.currentUser) throw new Error("Yetkilendirme gerekli.");

    const projectRef = doc(this.db, 'projects', projectId);
    const projectSnap = await getDoc(projectRef);

    if (!projectSnap.exists()) {
        throw new Error("Proje bulunamadı.");
    }
    
    const projectData = projectSnap.data();

    // Güvenlik kuralı: Sadece proje sahibi projeyi silebilir.
    if (projectData.ownerId !== this.auth.currentUser.uid) {
        throw new Error("Bu projeyi silme yetkiniz yok.");
    }
    
    await deleteDoc(projectRef);
  }
}

export const apiService = new FirebaseService();