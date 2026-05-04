import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyDqxT653DwgUbfqxWeHfTP_BYs1Z-0X1xk",
  authDomain: "gen-lang-client-0523173580.firebaseapp.com",
  projectId: "gen-lang-client-0523173580",
  storageBucket: "gen-lang-client-0523173580.firebasestorage.app",
  messagingSenderId: "1067634227862",
  appId: "1:1067634227862:web:91e549ad51336ca4e720b7",
  measurementId: "G-MZ2KV5HFHQ"
};

// 1. Inicializamos la App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// 2. Inicialización segura de Auth
let authInstance = null;
let providerInstance = null;

try {
  authInstance = getAuth(app);
  providerInstance = new GoogleAuthProvider();
} catch (e) {
  console.error("Error inicializando Auth:", e);
}

export const auth = authInstance;
export const provider = providerInstance;

// 3. Inicialización segura de Firestore
let dbInstance;
try {
  dbInstance = getFirestore(app);
} catch (e) {
  console.error("Firestore no pudo inicializarse, usando modo local:", e);
}

export const db = dbInstance;

// 4. Inicialización segura de Storage
let storageInstance;
try {
    storageInstance = getStorage(app);
} catch (e) {
    console.error("Storage no pudo inicializarse:", e);
}

export const storage = storageInstance;

// Si Auth falla, el sistema asume configuración inválida y cae en modo local/demo
export const isFirebaseConfigured = !!authInstance;