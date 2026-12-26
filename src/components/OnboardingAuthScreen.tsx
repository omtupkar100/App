import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LocalAuthDisplayState } from '../lib/storeConfig';
import {
  loginWithPassword,
  requestBrowserNotificationPermission,
  resetPasswordWithOtp,
  sendEmailOtp,
  signInWithZeniumGoogle,
  skipLoginOnServer,
  syncGoogleLoginWithZenium,
  updatePhoneNumber,
  verifyEmailOtp,
} from '../lib/zeniumAuth';

type ScreenStep = 'welcome' | 'login';
type AuthMode = 'password' | 'otp' | 'forgot' | 'phone';

interface OnboardingAuthScreenProps {
  initialStep?: ScreenStep;
  notificationPermission: NotificationPermission | 'unsupported';
  onNotificationPermissionChange: (
    next: NotificationPermission | 'unsupported'
  ) => void;
  onComplete: (authState: LocalAuthDisplayState, openWebLogin?: boolean) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export function OnboardingAuthScreen({
  initialStep = 'welcome',
  notificationPermission,
  onNotificationPermissionChange,
  onComplete,
  onClose,
  isModal = false,
}: OnboardingAuthScreenProps) {
  const [step, setStep] = useState<ScreenStep>(initialStep);
  const [mode, setMode] = useState<AuthMode>('password');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showWebLoginHint, setShowWebLoginHint] = useState(false);
  const [pendingAuthDisplay, setPendingAuthDisplay] =
    useState<LocalAuthDisplayState | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendTimer]);

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleRequestNotifications = async () => {
    setNotifBusy(true);
    const result = await requestBrowserNotificationPermission();
    onNotificationPermissionChange(result);
    setNotifBusy(false);
  };

  const handleSkipAsGuest = async () => {
    setBusy(true);
    // Best-effort guest init on server; always proceed cleanly even cross-origin
    void skipLoginOnServer();
    setBusy(false);
    onComplete({ mode: 'guest' });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setBusy(true);
    const res = await loginWithPassword(email, password);
    setBusy(false);

    if (!res.ok) {
      setError(res.message);
      if (res.isCrossOriginOrNetwork) setShowWebLoginHint(true);
      return;
    }

    const display: LocalAuthDisplayState = {
      mode: 'user',
      email: res.data?.email || email.trim(),
      name: res.data?.name,
      provider: 'password',
    };

    if (res.data?.phone_missing || res.data?.status === 'phone_missing') {
      setPendingAuthDisplay(display);
      setMode('phone');
      setInfo('Add your mobile number to finish setting up your account.');
      return;
    }

    onComplete(display);
  };

  const handleSendOtp = async (intent: 'login' | 'reset') => {
    resetMessages();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    const res = await sendEmailOtp(email, intent);
    setBusy(false);

    if (!res.ok) {
      setError(res.message);
      if (res.isCrossOriginOrNetwork) setShowWebLoginHint(true);
      return;
    }

    setOtpSent(true);
    setResendTimer(30);
    setInfo('We sent a 6-digit verification code to your email.');
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpSent) {
      await handleSendOtp('login');
      return;
    }
    if (otp.trim().length < 4) {
      setError('Enter the verification code sent to your email.');
      return;
    }

    setBusy(true);
    const res = await verifyEmailOtp(email, otp);
    setBusy(false);

    if (!res.ok) {
      setError(res.message);
      if (res.isCrossOriginOrNetwork) setShowWebLoginHint(true);
      return;
    }

    const display: LocalAuthDisplayState = {
      mode: 'user',
      email: res.data?.email || email.trim(),
      name: res.data?.name,
      provider: 'otp',
    };

    if (res.data?.phone_missing || res.data?.status === 'phone_missing') {
      setPendingAuthDisplay(display);
      setMode('phone');
      setInfo('Add your mobile number to finish setting up your account.');
      return;
    }

    onComplete(display);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpSent) {
      await handleSendOtp('reset');
      return;
    }
    if (otp.trim().length < 4 || newPassword.length < 6) {
      setError('Enter the OTP and a new password (at least 6 characters).');
      return;
    }

    setBusy(true);
    const res = await resetPasswordWithOtp(email, otp, newPassword);
    setBusy(false);

    if (!res.ok) {
      setError(res.message);
      if (res.isCrossOriginOrNetwork) setShowWebLoginHint(true);
      return;
    }

    setMode('password');
    setOtp('');
    setOtpSent(false);
    setNewPassword('');
    setInfo('Password updated. You can now sign in with your new password.');
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.replace(/\D/g, '').length < 10) {
      setError('Enter a valid mobile number.');
      return;
    }

    setBusy(true);
    const res = await updatePhoneNumber(cleaned);
    setBusy(false);

    if (!res.ok) {
      setError(res.message);
      return;
    }

    onComplete(
      pendingAuthDisplay ?? {
        mode: 'user',
        email: email.trim() || undefined,
        provider: 'password',
      }
    );
  };

  const handleGoogleLogin = async () => {
    resetMessages();
    setGoogleBusy(true);

    const gRes = await signInWithZeniumGoogle();
    if (!gRes.ok || !gRes.email) {
      setGoogleBusy(false);
      setError(gRes.message);
      setShowWebLoginHint(true);
      return;
    }

    // Sync once with api_auth.php so the user never logs in twice
    const apiRes = await syncGoogleLoginWithZenium({
      email: gRes.email,
      name: gRes.name,
      idToken: gRes.idToken,
    });
    setGoogleBusy(false);

    const display: LocalAuthDisplayState = {
      mode: 'user',
      email: gRes.email,
      name: gRes.name,
      provider: 'google',
    };

    if (!apiRes.ok) {
      if (apiRes.isCrossOriginOrNetwork) {
        // Keep the user signed in with their verified Google profile display and show web cookie note
        setShowWebLoginHint(true);
        setInfo(
          'Google account verified. Use "Open Zenium Web Login" inside the store if your checkout cart asks to sign in.'
        );
        window.setTimeout(() => onComplete(display), 900);
        return;
      }
      setError(apiRes.message);
      return;
    }

    if (apiRes.data?.phone_missing || apiRes.data?.status === 'phone_missing') {
      setPendingAuthDisplay(display);
      setMode('phone');
      setInfo('Almost done! Add your mobile number for order updates.');
      return;
    }

    onComplete(display);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#f6f3fa] flex flex-col overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={step === 'welcome' ? 'Welcome to Zenium' : 'Sign in to Zenium'}
    >
      {/* Top Purple Brand Band */}
      <div className="bg-gradient-to-br from-[#8f00e0] via-[#7c00c7] to-[#63009e] text-white pt-safe shrink-0">
        <div className="max-w-md mx-auto px-5 pt-4 pb-8 relative">
          <div className="flex items-center justify-between gap-3 mb-5">
            {step === 'login' && !isModal ? (
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setStep('welcome');
                }}
                aria-label="Back to welcome"
                className="min-h-[40px] min-w-[40px] -ml-2 rounded-xl flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <span className="min-w-[40px]" />
            )}

            <img
              src="/zenium_logo.webp"
              alt="Zenium"
              width="96"
              height="46"
              className="h-10 w-auto object-contain"
            />

            {isModal && onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] -mr-2 rounded-xl flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSkipAsGuest()}
                className="min-h-[40px] px-3 -mr-2 rounded-xl text-xs font-semibold text-white/95 hover:bg-white/15 transition-colors"
              >
                Skip
              </button>
            )}
          </div>

          {step === 'welcome' ? (
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight">
                Welcome to Zenium
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                Fast shopping, live order updates, and one-tap categories in one
                app.
              </p>
            </div>
          ) : (
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight">
                Sign in to your account
              </h1>
              <p className="text-sm text-white/85">
                Use Google once, email OTP, or your password.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Card */}
      <div className="flex-1 w-full max-w-md mx-auto px-4 -mt-5 pb-8 pb-safe">
        <div className="bg-white rounded-3xl border border-[#e3dced] shadow-[0_12px_32px_rgba(99,0,158,0.10)] p-5 space-y-5">
          {step === 'welcome' ? (
            <>
              {/* Notification Permission Card */}
              <div className="rounded-2xl bg-[#f9f6fd] border border-[#e6dbf3] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#8f00e0]/12 text-[#8f00e0] flex items-center justify-center shrink-0">
                    {notificationPermission === 'denied' ? (
                      <BellOff className="w-5 h-5" />
                    ) : (
                      <Bell className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-bold text-[#0f1111]">
                      Order &amp; Offer Notifications
                    </h2>
                    <p className="text-xs text-[#565959] leading-relaxed mt-0.5">
                      Get instant alerts for order status, delivery updates, and
                      Zenium deals.
                    </p>
                  </div>
                </div>

                {notificationPermission === 'granted' ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Notifications are enabled</span>
                  </div>
                ) : notificationPermission === 'denied' ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 leading-relaxed">
                    Notifications are currently blocked in your browser. You can
                    allow them anytime from site settings.
                  </p>
                ) : notificationPermission === 'unsupported' ? (
                  <p className="text-xs text-[#565959] bg-white border border-[#d5d9d9] rounded-xl px-3 py-2.5">
                    Install the Zenium Android APK or PWA to receive push alerts.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={notifBusy}
                    onClick={() => void handleRequestNotifications()}
                    className="w-full min-h-[44px] rounded-xl bg-[#fcd200] hover:bg-[#f0c600] text-[#0f1111] text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] disabled:opacity-60"
                  >
                    {notifBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                    <span>Allow Notifications</span>
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setStep('login');
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-sm font-bold transition-colors active:scale-[0.99]"
                >
                  Continue to Sign In
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSkipAsGuest()}
                  className="w-full min-h-[46px] rounded-xl border border-[#d5d9d9] bg-white hover:bg-[#f7f7f7] text-[#0f1111] text-sm font-semibold transition-colors"
                >
                  Skip &amp; Explore Store
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#565959]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8f00e0]" />
                <span>Sign in once — no repeated Google prompts</span>
              </div>
            </>
          ) : (
            <>
              {/* One-tap Google Sign-In */}
              {mode !== 'phone' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={googleBusy || busy}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full min-h-[48px] rounded-xl border border-[#d5d9d9] bg-white hover:bg-[#fafafa] text-[#0f1111] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors active:scale-[0.99] disabled:opacity-60"
                  >
                    {googleBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#8f00e0]" />
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                    )}
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] text-[#767676]">
                    <span className="h-px flex-1 bg-[#e5e7eb]" />
                    <span>OR</span>
                    <span className="h-px flex-1 bg-[#e5e7eb]" />
                  </div>
                </div>
              )}

              {/* Mode Switcher */}
              {(mode === 'password' || mode === 'otp') && (
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#f1eef5] rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setMode('password');
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      mode === 'password'
                        ? 'bg-white text-[#8f00e0] shadow-xs'
                        : 'text-[#565959] hover:text-[#0f1111]'
                    }`}
                  >
                    Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setMode('otp');
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      mode === 'otp'
                        ? 'bg-white text-[#8f00e0] shadow-xs'
                        : 'text-[#565959] hover:text-[#0f1111]'
                    }`}
                  >
                    Email OTP
                  </button>
                </div>
              )}

              {/* Status Messages */}
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed">
                  {error}
                </div>
              )}
              {info && (
                <div className="rounded-xl bg-[#f5ebff] border border-[#dfc4fb] px-3.5 py-2.5 text-xs text-[#63009e] leading-relaxed">
                  {info}
                </div>
              )}

              {/* Password Form */}
              {mode === 'password' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="zen-email"
                      className="block text-xs font-semibold text-[#0f1111] mb-1"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#767676] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="zen-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] focus:ring-2 focus:ring-[#8f00e0]/15 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="zen-password"
                        className="text-xs font-semibold text-[#0f1111]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          resetMessages();
                          setOtpSent(false);
                          setOtp('');
                          setMode('forgot');
                        }}
                        className="text-xs font-semibold text-[#8f00e0] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#767676] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="zen-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full min-h-[46px] pl-10 pr-11 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] focus:ring-2 focus:ring-[#8f00e0]/15 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className="w-10 h-10 absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#565959] hover:text-[#0f1111]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy || googleBusy}
                    className="w-full min-h-[48px] rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Sign In</span>
                  </button>
                </form>
              )}

              {/* Email OTP Form */}
              {mode === 'otp' && (
                <form onSubmit={handleVerifyOtpSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="zen-otp-email"
                      className="block text-xs font-semibold text-[#0f1111] mb-1"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#767676] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="zen-otp-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] focus:ring-2 focus:ring-[#8f00e0]/15 outline-none"
                      />
                    </div>
                  </div>

                  {otpSent && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="zen-otp-code"
                          className="text-xs font-semibold text-[#0f1111]"
                        >
                          Verification Code
                        </label>
                        <button
                          type="button"
                          disabled={resendTimer > 0 || busy}
                          onClick={() => void handleSendOtp('login')}
                          className="text-xs font-semibold text-[#8f00e0] disabled:text-[#767676]"
                        >
                          {resendTimer > 0
                            ? `Resend in ${resendTimer}s`
                            : 'Resend code'}
                        </button>
                      </div>
                      <input
                        id="zen-otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) =>
                          setOtp(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="123456"
                        className="w-full min-h-[46px] px-4 rounded-xl border border-[#d5d9d9] bg-white text-center text-lg font-bold tracking-[0.35em] text-[#0f1111] focus:border-[#8f00e0] focus:ring-2 focus:ring-[#8f00e0]/15 outline-none tabular-nums"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy || googleBusy}
                    className="w-full min-h-[48px] rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{otpSent ? 'Verify & Sign In' : 'Send OTP'}</span>
                  </button>
                </form>
              )}

              {/* Forgot / Reset Password Form */}
              {mode === 'forgot' && (
                <form
                  onSubmit={handleResetPasswordSubmit}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0f1111]">
                      Reset password
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setMode('password');
                      }}
                      className="text-xs font-semibold text-[#8f00e0]"
                    >
                      Back to login
                    </button>
                  </div>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Account email address"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] outline-none"
                  />

                  {otpSent && (
                    <>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) =>
                          setOtp(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="6-digit OTP"
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] outline-none tabular-nums"
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 6 characters)"
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] outline-none"
                      />
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[48px] rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{otpSent ? 'Reset Password' : 'Send Reset OTP'}</span>
                  </button>
                </form>
              )}

              {/* Missing Phone Step */}
              {mode === 'phone' && (
                <form onSubmit={handlePhoneSubmit} className="space-y-3">
                  <h2 className="text-sm font-bold text-[#0f1111]">
                    Add Mobile Number
                  </h2>
                  <p className="text-xs text-[#565959] leading-relaxed">
                    Needed for delivery updates and cash-on-delivery
                    verification.
                  </p>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#767676] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] outline-none tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[48px] rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save &amp; Start Shopping</span>
                  </button>
                </form>
              )}

              {/* Direct Web Login fallback (binds PHP cookies directly on zenium.shop) */}
              {showWebLoginHint && (
                <button
                  type="button"
                  onClick={() =>
                    onComplete(
                      { mode: 'guest', provider: 'web' },
                      true
                    )
                  }
                  className="w-full min-h-[44px] rounded-xl bg-[#fcd200] hover:bg-[#f0c600] text-[#0f1111] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Globe className="w-4 h-4" />
                  <span>Open Zenium Web Login</span>
                </button>
              )}

              {/* Prominent Skip / Guest option */}
              <div className="pt-1 border-t border-[#ece7f3] space-y-2">
                <button
                  type="button"
                  onClick={() => void handleSkipAsGuest()}
                  className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-[#565959] hover:text-[#0f1111] hover:bg-[#f5f3f7] transition-colors"
                >
                  Skip for now &mdash; Browse as Guest
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
