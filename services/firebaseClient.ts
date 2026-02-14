
import { initializeApp, getApp, getApps } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  browserLocalPersistence, 
  setPersistence,
  onAuthStateChanged,
  User
} from "firebase/auth";
import { FIREBASE_CONFIG } from "./config.ts";

// Fail-fast check for configuration
if (!FIREBASE_CONFIG.apiKey) {
  throw new Error("CONFIGURATION MISSING — ENV NOT SET. Initialization aborted.");
}

// Ensure singleton pattern for initialization
const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApp();

// Initialize auth
export const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// Ensure local persistence for cinematic session stability
setPersistence(auth, browserLocalPersistence);

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("IDENTITY PROVIDER HANDSHAKE FAILED", error);
    throw error;
  }
};

export const logout = () => signOut(auth);

export const getIdToken = () => auth.currentUser?.getIdToken();

export const subscribeToAuthChanges = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
