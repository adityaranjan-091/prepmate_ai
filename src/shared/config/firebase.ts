import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBBEwe9iAf3th4RSHnaL3BT8-pcN3xKHf4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'prepmate-ai-9f68a.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'prepmate-ai-9f68a',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'prepmate-ai-9f68a.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '950184216125',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:950184216125:web:063830078c5a8b97bb4c54',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-54MLHBZ331',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
