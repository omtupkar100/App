import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Loader2, X } from 'lucide-react';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../lib/firebaseAuth';
import { AppLang, translations } from '../lib/i18n';
import { SignedOutLanding } from './SignedOutLanding';
import { WorkspaceView } from './WorkspaceView';

interface SheetsModalProps {
  open: boolean;
  lang: AppLang;
  onToggleLang: () => void;
  onClose: () => void;
}

export function SheetsModal({
  open,
  lang,
  onToggleLang,
  onClose,
}: SheetsModalProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const t = translations[lang];

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  if (!open) return null;

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch {
      setAuthNotice(t.signInCancelled);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      setToken(null);
      setNeedsAuth(true);
    }
  };

  const handleAuthExpired = () => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(t.sessionExpired);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#f6f7f9] flex flex-col overflow-hidden animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Google Sheets"
    >
      <div className="h-12 px-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
        <span className="text-sm font-semibold truncate">
          Google Sheets · SheetMate
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to Store"
          className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <X className="w-4 h-4" />
          Back to Zenium
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isCheckingAuth ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-600 px-4">
            <Loader2 className="w-6 h-6 text-[#0f7b55] animate-spin" />
            <p className="text-sm font-medium">{t.checkingSession}</p>
          </div>
        ) : needsAuth || !user || !token ? (
          <SignedOutLanding
            lang={lang}
            t={t}
            onToggleLang={onToggleLang}
            onSignIn={handleLogin}
            isSigningIn={isLoggingIn}
            notice={authNotice}
          />
        ) : (
          <WorkspaceView
            user={user}
            token={token}
            lang={lang}
            t={t}
            onToggleLang={onToggleLang}
            onSignOut={handleSignOut}
            onAuthExpired={handleAuthExpired}
          />
        )}
      </div>
    </div>
  );
}
