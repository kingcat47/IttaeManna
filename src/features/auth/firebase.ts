import { getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};
const appName = "bansanghoe";

export const firebaseApp = Object.values(config).every(Boolean)
  ? getApps().find((app) => app.name === appName) ?? initializeApp(config, appName)
  : null;

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

export function useAuthUser() {
  const [user, setUser] = useState<User | null | undefined>(firebaseAuth ? undefined : null);

  useEffect(() => firebaseAuth ? onAuthStateChanged(firebaseAuth, setUser) : undefined, []);

  return user;
}
