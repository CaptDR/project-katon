import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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

// LOGIKA ANTI-DUPLICATE (SOLUSI ERROR KAMU)
// Cek: Apakah sudah ada App yang jalan?
// Jika 0 (belum ada), maka initializeApp.
// Jika sudah ada, gunakan getApp() (pakai yang lama).
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize layanan lain
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };