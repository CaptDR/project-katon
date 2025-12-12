import { initializeApp, getApps, getApp } from "firebase/app";
// TAMBAHAN 1: Import module auth yang diperlukan untuk setting persistence
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TAMBAHAN 2: Import AsyncStorage
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// --- PASTE CONFIG DARI FIREBASE CONSOLE DI SINI ---
const firebaseConfig = {
  apiKey: "AIzaSyACIYaV8S3V_vnY3EUi5Shhlw_BNMPDxi0",
  authDomain: "project-katon-c669f.firebaseapp.com",
  projectId: "project-katon-c669f",
  storageBucket: "project-katon-c669f.firebasestorage.app",
  messagingSenderId: "219369284574",
  appId: "1:219369284574:web:afd2ccd14441c503e1734f"
};
// --------------------------------------------------

// LOGIKA ANTI-DUPLICATE APP
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// LOGIKA ANTI-DUPLICATE AUTH & PERSISTENCE FIX
// Kita bungkus dalam try-catch.
// - Try: Coba inisialisasi Auth dengan AsyncStorage (agar login awet).
// - Catch: Jika Auth sudah ada (misal karena hot reload), ambil instance yang sudah ada.
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
} catch (e) {
  auth = getAuth(app);
}

// Initialize layanan lain
const db = getFirestore(app);

export { auth, db };