import { FileSpreadsheet, ShieldCheck, Smartphone, Table2 } from 'lucide-react';
import { AppLang, Translations } from '../lib/i18n';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SignedOutLandingProps {
  lang: AppLang;
  t: Translations;
  onToggleLang: () => void;
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  lang,
  t,
  onToggleLang,
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#f6f7f9] text-slate-900">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e4e7ec] px-4 sm:px-8 flex items-center justify-between gap-4">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {t.appName}
        </span>

        <button
          type="button"
          onClick={onToggleLang}
          className="min-h-[40px] px-3.5 rounded-lg border border-[#e4e7ec] bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {lang === 'hi' ? 'English' : 'हिंदी'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10 sm:py-16">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <section className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#0f7b55]">{t.tagline}</p>
              <h1
                className="font-bold tracking-tight text-slate-900 leading-[1.15]"
                style={{
                  fontSize: 'clamp(1.85rem, 3.8vw, 3rem)',
                  textWrap: 'balance',
                }}
              >
                {t.signInTitle}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-[60ch]">
                {t.signInDescription}
              </p>
            </div>

            <div className="pt-2 divide-y divide-[#e4e7ec] border-y border-[#e4e7ec]">
              <div className="py-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center shrink-0 mt-0.5">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{t.featureCreate}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{t.featureCreateDesc}</p>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{t.featureEdit}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{t.featureEditDesc}</p>
                </div>
              </div>

              <div className="py-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{t.featureMobile}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{t.featureMobileDesc}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-[#e4e7ec] p-6 sm:p-8 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-[#ecf8f3] text-[#0f7b55] flex items-center justify-center mb-5">
                <Table2 className="w-6 h-6" />
              </div>

              <h2 className="text-xl font-semibold text-slate-900">
                Google Sheets
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {t.signInPermissionNote}
              </p>

              <div className="mt-6">
                <GoogleSignInButton
                  label={isSigningIn ? t.signingIn : t.signInButton}
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  fullWidth
                />
              </div>

              {notice && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {notice}
                </div>
              )}

              <p className="mt-5 pt-4 border-t border-[#e4e7ec] text-xs text-slate-500 leading-relaxed">
                {t.privacyNote}
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
