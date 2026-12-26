import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  Phone,
  RotateCcw,
  SlidersHorizontal,
  UserCircle2,
  X,
} from 'lucide-react';
import {
  DEFAULT_STORE_CONFIG,
  FooterButtonConfig,
  FooterIconKey,
  LocalAuthDisplayState,
  StoreAppConfig,
  ZENIUM_BROWSER_LINKS,
  ZENIUM_IN_APP_LINKS,
} from '../lib/storeConfig';
import {
  getAndroidKotlinCode,
  getFixedApiAuthPhpCode,
  getFixedIndexCssCode,
  getFixedIndexPhpCode,
  getFixedLoginPhpCode,
} from '../lib/deliverableCode';
import { PWAInstallButton } from './PWAInstallButton';

type DrawerTab = 'links' | 'settings' | 'buttons' | 'code';
type CodeTab = 'php' | 'css' | 'android' | 'login' | 'apiauth';

const ICON_OPTIONS: Array<{ key: FooterIconKey; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'package', label: 'Orders' },
  { key: 'grid', label: 'Categories' },
  { key: 'user', label: 'Account' },
  { key: 'shopping-cart', label: 'Cart' },
  { key: 'tag', label: 'Deals' },
  { key: 'search', label: 'Search' },
  { key: 'settings', label: 'Menu' },
];

interface AppControlsSheetProps {
  open: boolean;
  config: StoreAppConfig;
  authState: LocalAuthDisplayState | null;
  notificationPermission: NotificationPermission | 'unsupported';
  onClose: () => void;
  onUpdateConfig: (next: StoreAppConfig) => void;
  onNavigateInApp: (url: string, id?: string) => void;
  onRequestNotifications: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function AppControlsSheet({
  open,
  config,
  authState,
  notificationPermission,
  onClose,
  onUpdateConfig,
  onNavigateInApp,
  onRequestNotifications,
  onOpenLogin,
  onLogout,
}: AppControlsSheetProps) {
  const [tab, setTab] = useState<DrawerTab>('links');
  const [codeTab, setCodeTab] = useState<CodeTab>('php');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeCode =
    codeTab === 'php'
      ? {
          filename: 'zenium-index-fixes.php',
          content: getFixedIndexPhpCode(),
          hint: 'Fixes in_app cookie + UA persistence, instant zero-flicker hiding of .header-top/#nav-bottom/#mobile-sticky-search/footer, keeps /zen/* links (including /zen/category-app) in-app via AJAX, opens other links in browser, and pushes live cart count to the top-right header badge.',
        }
      : codeTab === 'css'
        ? {
            filename: 'zenium-in-app-overrides.css',
            content: getFixedIndexCssCode(),
            hint: 'Add at the top of your index.css (after removing the stray leading comma) for instant in-app hiding and smooth Android WebView scrolling.',
          }
        : codeTab === 'android'
          ? {
              filename: 'MainActivity.kt',
              content: getAndroidKotlinCode(config.supportPhone),
              hint: 'Updated Kotlin WebView shell with Android 13+ POST_NOTIFICATIONS permission, first-open welcome/skip flag, native Google Account single-login bridge (no double login), top-right Cart live badge, center /zen/category-app button, smart routing, and offline auto-refresh.',
            }
          : codeTab === 'login'
            ? {
                filename: 'zenium-login-fixes.php',
                content: getFixedLoginPhpCode(),
                hint: 'Keeps ?in_app=true on post-login/skip redirects, routes the Google button through native Android sign-in inside the app (fixes double login & disallowed_useragent), and fixes the Montenegro dial code (+382).',
              }
            : {
                filename: 'zenium-api-auth-fixes.php',
                content: getFixedApiAuthPhpCode(),
                hint: 'Replaces hardcoded Gmail SMTP password with getenv(), removes raw POST password logging from tablet_errors.txt, uses prepared SQL statements, verifies Firebase ID tokens before signing in Google users, and uses a safer 30-day session cookie.',
              };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const updateButton = (idx: number, patch: Partial<FooterButtonConfig>) => {
    const nextButtons = config.footerButtons.map((btn, i) =>
      i === idx ? { ...btn, ...patch } : btn
    );
    onUpdateConfig({ ...config, footerButtons: nextButtons });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zenium-menu-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#d5d9d9] shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-3 sm:hidden">
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#d5d9d9] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.png"
              alt="Zenium"
              className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#d5d9d9]"
            />
            <div className="min-w-0">
              <h2
                id="zenium-menu-title"
                className="text-base font-bold text-[#0f1111] truncate"
              >
                Zenium Menu
              </h2>
              <p className="text-xs text-[#565959] truncate">
                www.zenium.shop
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-[#565959] hover:text-[#0f1111] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Navigation */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#eaeded] rounded-xl">
            <button
              type="button"
              onClick={() => setTab('links')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                tab === 'links'
                  ? 'bg-white text-[#8f00e0] shadow-xs'
                  : 'text-[#565959] hover:text-[#0f1111]'
              }`}
            >
              <MenuIcon className="w-3.5 h-3.5 hidden sm:inline" />
              <span>Links</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                tab === 'settings'
                  ? 'bg-white text-[#8f00e0] shadow-xs'
                  : 'text-[#565959] hover:text-[#0f1111]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 hidden sm:inline" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('buttons')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap tabular-nums ${
                tab === 'buttons'
                  ? 'bg-white text-[#8f00e0] shadow-xs'
                  : 'text-[#565959] hover:text-[#0f1111]'
              }`}
            >
              <span>Buttons</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('code')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                tab === 'code'
                  ? 'bg-white text-[#8f00e0] shadow-xs'
                  : 'text-[#565959] hover:text-[#0f1111]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 hidden sm:inline" />
              <span>Code</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-5 overflow-y-auto flex-1">
          {tab === 'links' && (
            <>
              <PWAInstallButton />

              {/* In-App AJAX Pages (/zen/*) */}
              <section>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-[#0f1111]">
                    Zenium Store Pages
                  </h3>
                  <span className="text-[11px] text-[#565959]">
                    Opens in app (/zen/)
                  </span>
                </div>
                <div className="divide-y divide-[#d5d9d9] border border-[#d5d9d9] rounded-2xl overflow-hidden bg-white">
                  {ZENIUM_IN_APP_LINKS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigateInApp(
                          item.url,
                          item.id === 'categories-app' ? 'categories' : undefined
                        );
                        onClose();
                      }}
                      className="w-full min-h-[48px] px-4 flex items-center justify-between gap-3 text-left text-sm font-medium text-[#0f1111] hover:bg-[#f5ebff]/60 active:bg-[#f5ebff] transition-colors"
                    >
                      <span className="truncate">{item.label}</span>
                      <ChevronRight className="w-4 h-4 text-[#8f00e0] shrink-0" />
                    </button>
                  ))}
                </div>
              </section>

              {/* External Browser Links (Blog, Policies, Influencers Collab, Investors, Staff, Social) */}
              <section>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-[#0f1111]">
                    More Zenium Links
                  </h3>
                  <span className="text-[11px] text-[#565959]">
                    Opens in browser
                  </span>
                </div>
                <div className="divide-y divide-[#d5d9d9] border border-[#d5d9d9] rounded-2xl overflow-hidden bg-white">
                  {ZENIUM_BROWSER_LINKS.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[48px] px-4 flex items-center justify-between gap-3 text-left text-sm font-medium text-[#0f1111] hover:bg-[#eaeded]/70 transition-colors"
                    >
                      <span className="truncate">{item.label}</span>
                      <ExternalLink className="w-4 h-4 text-[#565959] shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'settings' && (
            <>
              <PWAInstallButton />

              {/* Account & Single-Login Status */}
              <div className="rounded-2xl border border-[#d5d9d9] bg-[#f9f7fc] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#8f00e0]/12 text-[#8f00e0] flex items-center justify-center shrink-0">
                    <UserCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0f1111] truncate">
                      {authState?.mode === 'user'
                        ? authState.name || authState.email || 'Signed in'
                        : 'Browsing as Guest'}
                    </p>
                    <p className="text-xs text-[#565959] truncate">
                      {authState?.mode === 'user'
                        ? authState.email || 'Zenium account connected'
                        : 'Sign in with Google once or email OTP'}
                    </p>
                  </div>
                </div>

                {authState?.mode === 'user' ? (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#d5d9d9] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0f1111] inline-flex items-center gap-1.5 shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign in</span>
                  </button>
                )}
              </div>

              {/* Notification Permission Card */}
              <div className="rounded-2xl border border-[#d5d9d9] bg-white p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#fcd200]/25 text-[#0f1111] flex items-center justify-center shrink-0">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0f1111]">
                      Notifications
                    </p>
                    <p className="text-xs text-[#565959] truncate">
                      {notificationPermission === 'granted'
                        ? 'Allowed for order & offer alerts'
                        : notificationPermission === 'denied'
                          ? 'Blocked in browser settings'
                          : notificationPermission === 'unsupported'
                            ? 'Available inside Android APK / PWA'
                            : 'Tap Enable to receive alerts'}
                    </p>
                  </div>
                </div>

                {notificationPermission === 'default' && (
                  <button
                    type="button"
                    onClick={onRequestNotifications}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#fcd200] hover:bg-[#f0c600] text-[#0f1111] text-xs font-bold shrink-0"
                  >
                    Enable
                  </button>
                )}
              </div>

              {/* Support Call Phone Number (Call button stays hidden until set) */}
              <div>
                <label
                  htmlFor="zenium-call-number"
                  className="block text-sm font-semibold text-[#0f1111] mb-1.5"
                >
                  Header Call Button Number
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-[#565959] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="zenium-call-number"
                      type="tel"
                      value={config.supportPhone}
                      onChange={(e) =>
                        onUpdateConfig({ ...config, supportPhone: e.target.value })
                      }
                      placeholder="+91 92263 62447"
                      className="w-full min-h-[46px] pl-10 pr-3 rounded-xl border border-[#d5d9d9] bg-white text-sm text-[#0f1111] placeholder:text-slate-400 focus:border-[#8f00e0] focus:ring-2 focus:ring-[#8f00e0]/15 focus:outline-none tabular-nums"
                    />
                  </div>
                  {config.supportPhone.trim() && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, supportPhone: '' })}
                      className="min-h-[46px] px-4 rounded-xl border border-[#d5d9d9] bg-white text-xs font-semibold text-[#565959] hover:bg-slate-50 whitespace-nowrap"
                    >
                      Hide Call
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#565959] mt-1.5">
                  {config.supportPhone.trim()
                    ? 'Call button is now visible next to Cart in the app header.'
                    : 'The Call button stays hidden in the header until you save a phone number here.'}
                </p>
              </div>
            </>
          )}

          {tab === 'buttons' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-[#0f1111]">
                  Footer Button Count
                </span>
                <div className="inline-flex p-1 bg-[#eaeded] rounded-xl">
                  {([4, 5] as const).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, footerCount: count })}
                      className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                        config.footerCount === count
                          ? 'bg-white text-[#8f00e0] shadow-xs'
                          : 'text-[#565959]'
                      }`}
                    >
                      {count} buttons
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {config.footerButtons.slice(0, config.footerCount).map((btn, idx) => (
                  <div
                    key={btn.id}
                    className="rounded-xl border border-[#d5d9d9] p-3.5 space-y-2.5 bg-[#f7fafa]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#565959] tabular-nums">
                        Button {idx + 1}
                        {config.footerCount === 5 && idx === 2 ? ' (Center)' : ''}
                      </span>
                      <select
                        value={btn.action}
                        onChange={(e) =>
                          updateButton(idx, {
                            action: e.target.value as FooterButtonConfig['action'],
                          })
                        }
                        className="text-xs border border-[#d5d9d9] bg-white rounded-lg px-2 py-1 text-[#0f1111]"
                      >
                        <option value="url">Open URL</option>
                        <option value="controls">Open Menu</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) => updateButton(idx, { label: e.target.value })}
                        placeholder="Label"
                        className="min-h-[40px] px-3 rounded-lg border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] focus:outline-none"
                      />
                      <select
                        value={btn.icon}
                        onChange={(e) =>
                          updateButton(idx, { icon: e.target.value as FooterIconKey })
                        }
                        className="min-h-[40px] px-3 rounded-lg border border-[#d5d9d9] bg-white text-sm text-[#0f1111] focus:border-[#8f00e0] focus:outline-none"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {btn.action === 'url' && (
                      <input
                        type="url"
                        value={btn.url}
                        onChange={(e) => updateButton(idx, { url: e.target.value })}
                        placeholder="https://www.zenium.shop/zen/..."
                        className="w-full min-h-[40px] px-3 rounded-lg border border-[#d5d9d9] bg-white text-xs font-mono text-[#0f1111] focus:border-[#8f00e0] focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onUpdateConfig(DEFAULT_STORE_CONFIG)}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#d5d9d9] bg-white text-xs font-semibold text-[#0f1111] hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset defaults</span>
              </button>
            </div>
          )}

          {tab === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'php', label: 'index.php' },
                    { id: 'css', label: 'index.css' },
                    { id: 'android', label: 'MainActivity.kt' },
                    { id: 'login', label: 'login.php' },
                    { id: 'apiauth', label: 'api_auth.php' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCodeTab(item.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      codeTab === item.id
                        ? 'bg-[#8f00e0] text-white'
                        : 'bg-[#eaeded] text-[#565959] hover:text-[#0f1111]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <p className="text-xs text-[#565959] leading-relaxed">
                {activeCode.hint}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(codeTab, activeCode.content)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#8f00e0] hover:bg-[#63009e] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedKey === codeTab ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownload(activeCode.filename, activeCode.content)
                  }
                  className="min-h-[40px] px-4 rounded-xl border border-[#d5d9d9] bg-white hover:bg-slate-50 text-[#0f1111] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {activeCode.filename}
                </button>
              </div>

              <div className="rounded-xl bg-[#111827] text-slate-100 p-4 overflow-x-auto max-h-72 overflow-y-auto">
                <pre className="text-[11px] font-mono leading-relaxed whitespace-pre">
                  {activeCode.content}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 pb-safe border-t border-[#d5d9d9] bg-white rounded-b-2xl flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 rounded-xl bg-[#0f1111] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
