import { initializeApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getDatabase, Database } from "firebase/database";
import { getAnalytics, Analytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBTS8ymB6THZZNs4Bka-xx5W8kQ5oUR6NI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "betting-at-developers-smc.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://betting-at-developers-smc-default-rtdb.firebaseio.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "betting-at-developers-smc",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "betting-at-developers-smc.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1086266960540",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1086266960540:web:688378cae5d7f170c45b59",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-QNQN61GB9V"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const database: Database = getDatabase(app);
export const analytics: Analytics | null = typeof window !== 'undefined' ? getAnalytics(app) : null;

// Add logging to database connection
if (typeof window !== 'undefined') {
  import('firebase/database').then(({ onValue, ref }) => {
    onValue(ref(database, '.info/connected'), (snap) => {
      if (snap.val() === true) {
        console.log("Firebase Realtime Database connected");
      } else {
        console.warn("Firebase Realtime Database disconnected");
      }
    });
  });
}

export default app;
