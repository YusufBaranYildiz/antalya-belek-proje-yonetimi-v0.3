// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyCKUlGczQpSXMRmCjGWoRJW9ldysnmyLEo",
  authDomain: "bu-sys2.firebaseapp.com",
  projectId: "bu-sys2",
  storageBucket: "bu-sys2.firebasestorage.app",
  messagingSenderId: "927480241495",
  appId: "1:927480241495:web:d63af05b6a16c6674ff212",
  measurementId: "G-KFLXRQQXTE"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);