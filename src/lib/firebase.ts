import type { FirebaseApp } from 'firebase/app'
import type { User } from 'firebase/auth'
import type { DocumentSnapshot } from 'firebase/firestore'
import type { TrackerState } from '../types'
import { activeChecked, BACKUP_SCHEMA_VERSION } from './backup'
import { resolveFirebaseAuthOrigin } from './firebaseAuthDomain'

const authOrigin = resolveFirebaseAuthOrigin(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: authOrigin?.slice('https://'.length),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
}

export const GUIDE_SLUG = import.meta.env.VITE_GUIDE_SLUG?.trim() || 'ff8'
export const firebaseEnabled = Boolean(
  /^[a-z0-9-]+$/.test(GUIDE_SLUG) && firebaseConfig.apiKey && authOrigin && firebaseConfig.projectId && firebaseConfig.appId,
)

let appPromise: Promise<FirebaseApp> | undefined
function loadApp() {
  return appPromise ??= import('firebase/app').then(({ initializeApp }) => initializeApp(firebaseConfig))
}

export interface FirebaseAuthServices {
  subscribe: (onChange: (user: User | null) => void) => () => void
  signInWithEmail: (email: string, password: string) => Promise<unknown>
  createAccount: (email: string, password: string) => Promise<unknown>
  resetPassword: (email: string) => Promise<void>
  signInWithGoogle: () => Promise<unknown>
  signOut: () => Promise<void>
}

export interface FirebaseFirestoreServices {
  readState: (uid: string) => Promise<DocumentSnapshot>
  writeState: (uid: string, state: TrackerState) => Promise<void>
}

async function initializeAuth(): Promise<FirebaseAuthServices> {
  const [app, {
    getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
    sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, signOut,
  }] = await Promise.all([loadApp(), import('firebase/auth')])
  const auth = getAuth(app)
  return {
    subscribe: (onChange: (user: User | null) => void) => onAuthStateChanged(auth, onChange),
    signInWithEmail: (email: string, password: string) => signInWithEmailAndPassword(auth, email, password),
    createAccount: (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password),
    resetPassword: (email: string) => sendPasswordResetEmail(auth, email),
    signInWithGoogle: () => {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      return signInWithPopup(auth, provider)
    },
    signOut: () => signOut(auth),
  }
}

async function initializeFirestore(): Promise<FirebaseFirestoreServices> {
  const [app, { doc, getDoc, getFirestore, setDoc, serverTimestamp }] = await Promise.all([
    loadApp(), import('firebase/firestore'),
  ])
  const db = getFirestore(app)
  const guideDoc = (uid: string) => doc(db, 'users', uid, 'guides', GUIDE_SLUG)
  return {
    readState: (uid: string) => getDoc(guideDoc(uid)),
    writeState: (uid: string, state: TrackerState) => setDoc(guideDoc(uid), {
      checked: activeChecked(state.completedItems),
      state,
      guideSlug: GUIDE_SLUG,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    }),
  }
}

let authPromise: Promise<FirebaseAuthServices> | undefined
export function loadFirebaseAuth() {
  return authPromise ??= initializeAuth()
}

let firestorePromise: Promise<FirebaseFirestoreServices> | undefined
export function loadFirebaseFirestore() {
  return firestorePromise ??= initializeFirestore()
}

export function firebaseAuthErrorMessage(error: unknown, fallback: string): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null
  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The sign-in window was closed before sign-in finished. Try again.'
    case 'auth/network-request-failed':
      return 'Could not connect to the sign-in service. Check your internet connection and try again.'
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'The email address or password is incorrect.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/email-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return 'An account already uses that email address. Sign in with the method you used before.'
    case 'auth/weak-password':
      return 'Choose a stronger password and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a little before trying again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/operation-not-allowed':
    case 'auth/unauthorized-domain':
      return 'This sign-in method is not available for this guide.'
    default:
      return fallback
  }
}
