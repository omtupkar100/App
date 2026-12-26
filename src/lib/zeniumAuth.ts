import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

// Zenium storefront Firebase Web configuration (separate from workspace OAuth project)
const ZENIUM_FIREBASE_CONFIG = {
  apiKey:
    import.meta.env.VITE_ZENIUM_FIREBASE_API_KEY ||
    'AIzaSyAm3xuE-1Kc72gR711qmXfIfpzRJb4Amn8',
  authDomain:
    import.meta.env.VITE_ZENIUM_FIREBASE_AUTH_DOMAIN ||
    'zenium-shop-login-auth.firebaseapp.com',
  projectId:
    import.meta.env.VITE_ZENIUM_FIREBASE_PROJECT_ID ||
    'zenium-shop-login-auth',
  storageBucket:
    import.meta.env.VITE_ZENIUM_FIREBASE_STORAGE_BUCKET ||
    'zenium-shop-login-auth.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_ZENIUM_FIREBASE_MESSAGING_SENDER_ID || '369682755905',
  appId:
    import.meta.env.VITE_ZENIUM_FIREBASE_APP_ID ||
    '1:369682755905:web:ae21da8021d582487af1c0',
};

const ZENIUM_AUTH_APP_NAME = 'zeniumCustomerAuth';
const ZENIUM_API_AUTH_URL = 'https://www.zenium.shop/api_auth.php';

let zeniumAppInstance: FirebaseApp | null = null;
let zeniumAuthInstance: Auth | null = null;

// Hold short-lived ID token strictly in memory (never in localStorage)
let inMemoryIdToken: string | null = null;

function getZeniumFirebaseAuth(): Auth {
  if (zeniumAuthInstance) return zeniumAuthInstance;

  const existing = getApps().find((a) => a.name === ZENIUM_AUTH_APP_NAME);
  zeniumAppInstance =
    existing ?? initializeApp(ZENIUM_FIREBASE_CONFIG, ZENIUM_AUTH_APP_NAME);
  zeniumAuthInstance = getAuth(zeniumAppInstance);
  return zeniumAuthInstance;
}

export interface ZeniumApiResponse {
  status: 'success' | 'error' | 'phone_missing' | string;
  message?: string;
  phone_missing?: boolean;
  email?: string;
  name?: string;
  [key: string]: unknown;
}

export interface AuthCallResult {
  ok: boolean;
  data?: ZeniumApiResponse;
  message: string;
  isCrossOriginOrNetwork?: boolean;
}

export interface GoogleAuthResult {
  ok: boolean;
  email?: string;
  name?: string;
  uid?: string;
  idToken?: string;
  code?: string;
  message: string;
}

async function postAuthApi(
  payload: Record<string, unknown>
): Promise<AuthCallResult> {
  try {
    const res = await fetch(ZENIUM_API_AUTH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let json: ZeniumApiResponse | null = null;
    try {
      json = JSON.parse(text) as ZeniumApiResponse;
    } catch {
      return {
        ok: false,
        message: 'Unexpected response from Zenium login server.',
      };
    }

    if (json.status === 'success' || json.phone_missing) {
      return {
        ok: true,
        data: json,
        message: json.message || 'Signed in successfully.',
      };
    }

    return {
      ok: false,
      data: json,
      message: json.message || 'Unable to complete sign-in.',
    };
  } catch {
    // Expected when calling zenium.shop/api_auth.php from a different browser origin without CORS
    return {
      ok: false,
      isCrossOriginOrNetwork: true,
      message:
        'Direct API sign-in requires the same zenium.shop origin or the Android APK. Use "Open Zenium Web Login" below or continue as Guest.',
    };
  }
}

export function getInMemoryIdToken(): string | null {
  return inMemoryIdToken;
}

export function clearInMemoryIdToken(): void {
  inMemoryIdToken = null;
}

export async function signInWithZeniumGoogle(): Promise<GoogleAuthResult> {
  try {
    const auth = getZeniumFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const cred = await signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken();
    inMemoryIdToken = idToken;

    return {
      ok: true,
      email: cred.user.email ?? undefined,
      name: cred.user.displayName ?? undefined,
      uid: cred.user.uid,
      idToken,
      message: 'Google account verified.',
    };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    if (code === 'auth/popup-closed-by-user') {
      return { ok: false, code, message: 'Google sign-in was cancelled.' };
    }
    if (
      code === 'auth/unauthorized-domain' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return {
        ok: false,
        code,
        message:
          'Google popup is not authorized on this preview domain yet. Add this domain in Firebase Auth or tap "Open Zenium Web Login" below.',
      };
    }

    return {
      ok: false,
      code,
      message: 'Could not complete Google sign-in. Try Web Login or Guest.',
    };
  }
}

export async function syncGoogleLoginWithZenium(params: {
  email: string;
  name?: string;
  idToken?: string;
}): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'google_firebase_login',
    email: params.email,
    name: params.name ?? '',
    id_token: params.idToken ?? '',
  });
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'login_password',
    email: email.trim(),
    password,
  });
}

export async function sendEmailOtp(
  email: string,
  intent: 'login' | 'reset' = 'login'
): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'send',
    email: email.trim(),
    intent,
  });
}

export async function verifyEmailOtp(
  email: string,
  otp: string
): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'verify',
    email: email.trim(),
    otp: otp.trim(),
  });
}

export async function resetPasswordWithOtp(
  email: string,
  otp: string,
  newPassword: string
): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'reset_password',
    email: email.trim(),
    otp: otp.trim(),
    new_password: newPassword,
  });
}

export async function updatePhoneNumber(phone: string): Promise<AuthCallResult> {
  return postAuthApi({
    action: 'update_phone',
    phone: phone.trim(),
  });
}

export async function skipLoginOnServer(): Promise<AuthCallResult> {
  return postAuthApi({ action: 'skip_login' });
}

export async function signOutZenium(): Promise<void> {
  clearInMemoryIdToken();
  try {
    if (zeniumAuthInstance) {
      await signOut(zeniumAuthInstance);
    }
  } catch {
    // ignore sign-out errors
  }
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}
