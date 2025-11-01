// FIX: Switched to Firebase v9 compat libraries to resolve module loading errors.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { firebaseConfig } from './firebaseConfig';
import { 
  Project, 
  Member, 
  Attachment, 
  ChatAttachment, 
  Message, 
  UserSocialData, 
  FriendRequest
} from '../types';

// Use firebase v8 compat initialization
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

type FirebaseUser = firebase.User;

const usersCollection = db.collection('users');
const projectsCollection = db.collection('projects');
const friendRequestsCollection = db.collection('friendRequests');

const apiService = {
  // --- AUTH ---
  onAuthStateChanged: (callback: (user: FirebaseUser | null) => void) => {
    return auth.onAuthStateChanged(callback);
  },

  register: async (name: string, email: string, password: string): Promise<void> => {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;
    if (!user) throw new Error("User could not be created.");

    const avatarUrl = `https://i.pravatar.cc/150?u=${user.uid}`;
    await user.updateProfile({ displayName: name, photoURL: avatarUrl });
    const userDocRef = usersCollection.doc(user.uid);
    await userDocRef.set({
        name,
        email,
        avatarUrl,
        friends: []
    });
  },

  login: async (email: string, password: string): Promise<{ user: Member }> => {
      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      if (!userCredential.user) throw new Error("User not found after sign in.");
      const user = await apiService.getUser(userCredential.user.uid);
      if (!user) {
          throw new Error('User not found in database');
      }
      return { user };
  },

  logout: (): Promise<void> => {
    return auth.signOut();
  },

  getUser: async (uid: string): Promise<Member | null> => {
    const userDocRef = usersCollection.doc(uid);
    const userDoc = await userDocRef.get();
    if (userDoc.exists) {
      const data = userDoc.data()!;
      return {
        id: uid,
        name: data.name,
        email: data.email,
        avatarUrl: data.avatarUrl,
      };
    }
    return null;
  },

  getAllUsers: async (): Promise<Member[]> => {
    const querySnapshot = await usersCollection.get();
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member));
  },

  updateUserProfile: async (uid: string, name: string): Promise<void> => {
      if (auth.currentUser && auth.currentUser.uid === uid) {
          await auth.currentUser.updateProfile({ displayName: name });
      }
      const userDocRef = usersCollection.doc(uid);
      await userDocRef.update({ name });
  },

  // --- PROJECTS ---
  getProjects: async (userId: string): Promise<Project[]> => {
    const q = projectsCollection.where(`memberIds.${userId}`, '==', true);
    const querySnapshot = await q.get();
    const projects: Project[] = [];
    for (const docSnapshot of querySnapshot.docs) {
        const data = docSnapshot.data();
        const memberIds = Object.keys(data.memberIds || {});
        const members: Member[] = [];
        if (memberIds.length > 0) {
            // Firestore 'in' query is limited to 10 items. For more, chunking would be needed.
            if (memberIds.length > 0) {
              const usersQuery = db.collection('users').where(firebase.firestore.FieldPath.documentId(), 'in', memberIds);
              const usersSnapshot = await usersQuery.get();
              usersSnapshot.forEach(userDoc => {
                  members.push({ id: userDoc.id, ...userDoc.data() } as Member);
              });
            }
        }
        projects.push({
            id: docSnapshot.id,
            ...data,
            members,
        } as Project);
    }
    return projects;
  },

  saveProject: async (project: Omit<Project, 'id'>): Promise<void> => {
    await projectsCollection.add(project);
  },

  updateProject: async (project: Project): Promise<void> => {
    const { id, ...projectData } = project;
    const projectDocRef = projectsCollection.doc(id);
    // Firestore cannot store undefined values, so we remove members before updating
    // as it's fetched dynamically.
    delete (projectData as any).members;
    await projectDocRef.update(projectData);
  },

  deleteProject: async (projectId: string): Promise<void> => {
    const projectDocRef = projectsCollection.doc(projectId);
    await projectDocRef.delete();
  },
  
  // --- ATTACHMENTS ---
  uploadAttachment: async (projectId: string, taskId: string, file: File): Promise<Attachment> => {
    const filePath = `projects/${projectId}/${taskId}/${Date.now()}_${file.name}`;
    const fileRef = storage.ref(filePath);
    const snapshot = await fileRef.put(file);
    const url = await snapshot.ref.getDownloadURL();
    return {
      id: snapshot.ref.fullPath,
      name: file.name,
      url: url,
      type: file.type,
    };
  },

  deleteAttachment: async (attachmentUrl: string): Promise<void> => {
    const fileRef = storage.refFromURL(attachmentUrl);
    await fileRef.delete();
  },

  // --- SOCIAL ---
  getUserSocialData: async (currentUserId: string, allUsers: Member[]): Promise<UserSocialData> => {
        const currentUserDocRef = usersCollection.doc(currentUserId);
        const currentUserDoc = await currentUserDocRef.get();
        const currentUserData = currentUserDoc.data();

        const friends = currentUserData?.friends ? allUsers.filter(u => currentUserData.friends.includes(u.id)) : [];
        
        const incomingQuery = friendRequestsCollection.where('targetId', '==', currentUserId);
        const sentQuery = friendRequestsCollection.where('requesterId', '==', currentUserId);

        const [incomingSnapshot, sentSnapshot] = await Promise.all([
            incomingQuery.get(),
            sentQuery.get()
        ]);
        
        const allUsersMap = new Map(allUsers.map(u => [u.id, u]));

        const incomingRequests = incomingSnapshot.docs.map(doc => ({
            request: { id: doc.id, ...doc.data() } as FriendRequest,
            user: allUsersMap.get(doc.data().requesterId)!
        })).filter(item => item.user);

        const sentRequests = sentSnapshot.docs.map(doc => ({
            request: { id: doc.id, ...doc.data() } as FriendRequest,
            user: allUsersMap.get(doc.data().targetId)!
        })).filter(item => item.user);

        return {
            friends,
            incomingRequests,
            sentRequests
        };
    },

    sendFriendRequest: async (targetId: string): Promise<void> => {
        if (!auth.currentUser) throw new Error("Not authenticated");
        const currentUser = auth.currentUser;
        await friendRequestsCollection.add({
            requesterId: currentUser.uid,
            targetId: targetId,
            requesterName: currentUser.displayName,
            requesterAvatar: currentUser.photoURL,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });
    },

    cancelFriendRequest: async (requestId: string): Promise<void> => {
        await friendRequestsCollection.doc(requestId).delete();
    },

    acceptFriendRequest: async (requestId: string, requesterId: string): Promise<void> => {
        if (!auth.currentUser) throw new Error("Not authenticated");
        const currentUserId = auth.currentUser.uid;
        const batch = db.batch();

        const requestRef = friendRequestsCollection.doc(requestId);
        batch.delete(requestRef);

        const currentUserRef = usersCollection.doc(currentUserId);
        batch.update(currentUserRef, { friends: firebase.firestore.FieldValue.arrayUnion(requesterId) });

        const requesterRef = usersCollection.doc(requesterId);
        batch.update(requesterRef, { friends: firebase.firestore.FieldValue.arrayUnion(currentUserId) });

        await batch.commit();
    },

    declineFriendRequest: async (requestId: string): Promise<void> => {
        await friendRequestsCollection.doc(requestId).delete();
    },
    
    removeFriend: async (friendId: string): Promise<void> => {
        if (!auth.currentUser) throw new Error("Not authenticated");
        const currentUserId = auth.currentUser.uid;
        const batch = db.batch();

        const currentUserRef = usersCollection.doc(currentUserId);
        batch.update(currentUserRef, { friends: firebase.firestore.FieldValue.arrayRemove(friendId) });

        const friendRef = usersCollection.doc(friendId);
        batch.update(friendRef, { friends: firebase.firestore.FieldValue.arrayRemove(currentUserId) });
        
        await batch.commit();
    },

  // --- CHAT ---
  getMessages: (chatId: string, callback: (messages: Message[]) => void) => {
    const messagesCollection = db.collection(`chats/${chatId}/messages`);
    const q = messagesCollection.orderBy('timestamp', 'asc');

    return q.onSnapshot((querySnapshot) => {
      const messages: Message[] = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            timestamp: (data.timestamp as firebase.firestore.Timestamp)?.toDate()
        } as Message;
      });
      callback(messages);
    });
  },

  sendMessage: async (chatId: string, messageData: { text?: string, attachment?: ChatAttachment }): Promise<void> => {
    if (!auth.currentUser) throw new Error("Not authenticated");
    const messagesCollection = db.collection(`chats/${chatId}/messages`);
    await messagesCollection.add({
        senderId: auth.currentUser.uid,
        ...messageData,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
  },

  uploadChatAttachment: async (chatId: string, file: File): Promise<ChatAttachment> => {
    const filePath = `chats/${chatId}/${Date.now()}_${file.name}`;
    const fileRef = storage.ref(filePath);
    const snapshot = await fileRef.put(file);
    const url = await snapshot.ref.getDownloadURL();
    return {
      name: file.name,
      url: url,
      type: file.type,
    };
  }
};

export { apiService };