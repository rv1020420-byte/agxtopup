import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/**
 * আপনার Firebase প্রজেক্টের কনফিগারেশন এখানে বসান।
 * Firebase Console → Project Settings → General → Your apps (Web app) থেকে কপি করে নিন।
 * এই মানগুলো ফাঁকা থাকলে অ্যাপটি লোকাল প্রিভিউ মোডে (browser localStorage) চলবে।
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

/**
 * Firebase কনফিগ সঠিকভাবে বসানো হয়েছে কিনা তা যাচাই করে।
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey.trim() &&
      firebaseConfig.authDomain.trim() &&
      firebaseConfig.projectId.trim() &&
      firebaseConfig.appId.trim()
  );
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let providerInstance: GoogleAuthProvider | null = null;

if (isFirebaseConfigured()) {
  appInstance = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
  providerInstance = new GoogleAuthProvider();
  providerInstance.setCustomParameters({ prompt: 'select_account' });
}

export const app = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const googleProvider = providerInstance;
