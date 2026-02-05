import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDhcMguI2yoCbu09hjJ0vxOdIGuqeoc9PI",
  authDomain: "communityqaforum.firebaseapp.com",
  projectId: "communityqaforum",
  storageBucket: "communityqaforum.firebasestorage.app",
  messagingSenderId: "174811137326",
  appId: "1:174811137326:web:b155ae89fb143fbdcda6bf",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
