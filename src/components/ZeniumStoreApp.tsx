import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Grid2x2,
  Home,
  Package,
  Phone,
  Search,
  Settings,
  ShoppingCart,
  Tag,
  User,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  buildSearchUrl,
  ensureInAppParam,
  FooterButtonConfig,
  FooterIconKey,
  hasCompletedOnboarding,
  isInAppZenUrl,
  loadAuthDisplayState,
  loadStoreConfig,
  LocalAuthDisplayState,
  saveAuthDisplayState,
  saveStoreConfig,
  setOnboardingCompleted,
  StoreAppConfig,
  ZENIUM_CART_URL,
  ZENIUM_LOGIN_URL,
} from '../lib/storeConfig';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  signOutZenium,
} from '../lib/zeniumAuth';
import { AppControlsSheet } from './AppControlsSheet';
import { OfflineBanner } from './OfflineBanner';
import { OnboardingAuthScreen } from './OnboardingAuthScreen';

function renderFooterIcon(icon: FooterIconKey) {
  const cls = 'w-5 h-5 shrink-0';
  switch (icon) {
    case 'home':
      return <Home className={cls} />;
    case 'package':
      return <Package className={cls} />;
    case 'grid':
      return <Grid2x2 className={cls} />;
    case 'user':
      return <User className={cls} />;
    case 'shopping-cart':
      return <ShoppingCart className={cls} />;
    case 'tag':
      return <Tag className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
  }
}

export function ZeniumStoreApp() {
  const [config, setConfig] = useState<StoreAppConfig>(() => loadStoreConfig());
  const [currentUrl, setCurrentUrl] = useState<string>(() =>
    ensureInAppParam(config.homeUrl)
  );
  const [frameKey, setFrameKey] = useState(0);
  const [isLoadingFrame, setIsLoadingFrame] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBtnId, setActiveBtnId] = useState<string>(
    config.footerButtons[0]?.id ?? 'home'
  );
  const [cartCount, setCartCount] = useState<string>('0');
  const [controlsOpen, setControlsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !hasCompletedOnboarding()
  );
  const [onboardingInitialStep, setOnboardingInitialStep] = useState<
    'welcome' | 'login'
  >('welcome');
  const [onboardingIsModal, setOnboardingIsModal] = useState(false);
  const [authState, setAuthState] = useState<LocalAuthDisplayState | null>(() =>
    loadAuthDisplayState()
  );
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Live connectivity monitor: auto-refreshes ONCE when internet turns back on
  const handleReconnected = useCallback(() => {
    setIsLoadingFrame(true);
    setFrameKey((k) => k + 1);
    showToast('Back online — refreshing Zenium...');
  }, [showToast]);

  const { isOnline, isChecking, checkConnectivity } =
    useOnlineStatus(handleReconnected);

  // Receive live Cart count, route updates, and external-link requests from index.php bridge
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'zenium-site') return;
      if (data.type === 'cart') {
        const raw = String(data.payload?.count ?? '0').trim();
        setCartCount(raw || '0');
      }
      if (data.type === 'route' && typeof data.payload?.url === 'string') {
        const urlStr = data.payload.url;
        if (urlStr.includes('category-app')) setActiveBtnId('categories');
        else if (urlStr.includes('/orders')) setActiveBtnId('orders');
        else if (urlStr.includes('/cart')) setActiveBtnId('cart');
        else if (urlStr.includes('/account') || urlStr.includes('/login'))
          setActiveBtnId('account');
        else if (urlStr.includes('/home')) setActiveBtnId('home');
      }
      if (data.type === 'external' && typeof data.payload?.url === 'string') {
        window.open(data.payload.url, '_blank', 'noopener,noreferrer');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const visibleButtons = useMemo(
    () => config.footerButtons.slice(0, config.footerCount),
    [config.footerButtons, config.footerCount]
  );

  const updateConfig = (next: StoreAppConfig) => {
    setConfig(next);
    saveStoreConfig(next);
  };

  // Smart routing: /zen/* opens in same window via AJAX; all other links open in browser
  const navigateSmart = (url: string, buttonId?: string) => {
    if (!isInAppZenUrl(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    const target = ensureInAppParam(url);
    setIsLoadingFrame(true);

    // Trigger AJAX navigation inside index.php when already loaded, plus update iframe src fallback
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: 'zenium-app', type: 'navigate', url: target },
        'https://www.zenium.shop'
      );
    } catch {
      // cross-origin safe fallback below
    }

    setCurrentUrl(target);
    setFrameKey((k) => k + 1);
    if (buttonId) setActiveBtnId(buttonId);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = buildSearchUrl(searchQuery, config.searchBaseUrl);
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: 'zenium-app', type: 'search', query: searchQuery.trim() },
        'https://www.zenium.shop'
      );
    } catch {
      // ignore cross-origin restrictions
    }
    setIsLoadingFrame(true);
    setCurrentUrl(target);
    setFrameKey((k) => k + 1);
  };

  const handleFooterButton = (btn: FooterButtonConfig) => {
    if (btn.action === 'controls') {
      setControlsOpen(true);
      return;
    }
    navigateSmart(btn.url, btn.id);
  };

  const handleOnboardingComplete = (
    nextAuth: LocalAuthDisplayState,
    openWebLogin?: boolean
  ) => {
    setOnboardingCompleted(true);
    saveAuthDisplayState(nextAuth);
    setAuthState(nextAuth);
    setShowOnboarding(false);
    setOnboardingIsModal(false);

    if (openWebLogin) {
      navigateSmart(ZENIUM_LOGIN_URL, 'account');
      showToast('Sign in directly on Zenium Shop');
    } else if (nextAuth.mode === 'user') {
      showToast(
        nextAuth.name
          ? `Welcome back, ${nextAuth.name}`
          : 'Signed in to Zenium'
      );
    }
  };

  const handleRequestNotifications = async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      showToast('Notifications enabled');
    }
  };

  const handleOpenLogin = () => {
    setControlsOpen(false);
    setOnboardingInitialStep('login');
    setOnboardingIsModal(true);
    setShowOnboarding(true);
  };

  const handleLogout = async () => {
    await signOutZenium();
    saveAuthDisplayState({ mode: 'guest' });
    setAuthState({ mode: 'guest' });
    showToast('Signed out');
  };

  const cleanPhone = config.supportPhone.trim();
  const telHref = cleanPhone
    ? `tel:${cleanPhone.replace(/[^+\d]/g, '')}`
    : '';

  const cartUrl = config.cartUrl || ZENIUM_CART_URL;

  return (
    <div className="h-dvh w-full flex flex-col bg-[#eaeded] overflow-hidden relative">
      {/* Fixed Zenium Purple App Header (no hide arrow; Cart with live count on top right) */}
      <header className="bg-[#8f00e0] text-white pt-safe z-30 shrink-0 shadow-sm">
        <div className="h-14 px-2.5 sm:px-4 flex items-center gap-2 sm:gap-3">
          {/* Locally cached Zenium logo */}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              navigateSmart(config.homeUrl, 'home');
            }}
            aria-label="Zenium Home"
            className="min-h-[44px] px-1 flex items-center shrink-0 rounded-lg hover:bg-white/10 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-[#fcd200]"
          >
            <img
              src="/zenium_logo.webp"
              alt="Zenium"
              width="78"
              height="38"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </button>

          {/* Search Bar linked to Zenium /zen/search?query= */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 min-w-0 flex items-center h-10 bg-white rounded-lg overflow-hidden shadow-xs focus-within:ring-2 focus-within:ring-[#fcd200]"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Zenium..."
              aria-label="Search Zenium products"
              className="flex-1 min-w-0 h-full px-3 text-sm text-[#0f1111] placeholder:text-[#767676] bg-transparent border-0 outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="h-full px-3 bg-[#fcd200] hover:bg-[#f3c700] text-[#0f1111] flex items-center justify-center shrink-0 transition-colors"
            >
              <Search className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>

          {/* Conditional Call Button (hidden until phone number is set in Menu) */}
          {telHref && (
            <a
              href={telHref}
              aria-label={`Call ${cleanPhone}`}
              title={`Call ${cleanPhone}`}
              className="h-10 min-w-[40px] sm:px-3 rounded-lg bg-[#63009e] hover:bg-[#520084] text-white inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#fcd200]"
            >
              <Phone className="w-4 h-4" />
              <span className="hidden sm:inline text-xs font-semibold">Call</span>
            </a>
          )}

          {/* Top-Right Cart Button with LIVE product count badge */}
          <button
            type="button"
            onClick={() => navigateSmart(cartUrl, 'cart')}
            aria-label={`Cart, ${cartCount} items`}
            title="Shopping Cart"
            className={`relative h-10 min-w-[44px] px-2 rounded-lg inline-flex items-center justify-center gap-1 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#fcd200] ${
              activeBtnId === 'cart'
                ? 'bg-white/20 text-white'
                : 'hover:bg-white/10 text-white'
            }`}
          >
            <span className="relative flex items-center justify-center">
              <ShoppingCart className="w-6 h-6" />
              <span
                aria-live="polite"
                className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#fcd200] text-[#0f1111] text-[10px] font-extrabold leading-none flex items-center justify-center tabular-nums shadow-xs"
              >
                {cartCount}
              </span>
            </span>
          </button>
        </div>
      </header>

      {/* Slim Purple-to-Pink Progress Bar matching Zenium #custom-loader */}
      {isOnline && isLoadingFrame && (
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-[#e9d5ff] overflow-hidden shrink-0 z-20"
        >
          <div className="h-full w-1/3 bg-gradient-to-r from-[#8f00e0] to-[#ff007f] animate-zen-progress" />
        </div>
      )}

      {/* Main Viewport: Centered Offline Banner OR Live Zenium Storefront */}
      <main className="flex-1 min-h-0 w-full relative bg-white">
        {!isOnline ? (
          <OfflineBanner
            checking={isChecking}
            onRetry={() => void checkConnectivity()}
          />
        ) : (
          <iframe
            ref={iframeRef}
            key={frameKey}
            src={currentUrl}
            title="Zenium Shop"
            onLoad={() => setIsLoadingFrame(false)}
            allow="payment *; geolocation *; clipboard-read *; clipboard-write *; fullscreen *"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0 block"
          />
        )}
      </main>

      {/* Fixed Bottom Navigation Bar (no hide arrow; /zen/category-app centered) */}
      <footer className="bg-white border-t border-[#d5d9d9] pb-safe shadow-[0_-2px_10px_rgba(0,0,0,0.04)] shrink-0 z-30 overflow-visible">
        <nav
          aria-label="Store navigation"
          className={`h-16 grid items-center overflow-visible ${
            config.footerCount === 4 ? 'grid-cols-4' : 'grid-cols-5'
          }`}
        >
          {visibleButtons.map((btn, idx) => {
            const isActive =
              btn.action === 'url' && activeBtnId === btn.id;
            const isCenterCategories =
              config.footerCount === 5 && idx === 2;

            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleFooterButton(btn)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 relative transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#8f00e0] ${
                  isActive
                    ? 'text-[#8f00e0]'
                    : 'text-[#565959] hover:text-[#0f1111]'
                }`}
              >
                {isActive && !isCenterCategories && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full bg-[#8f00e0]"
                  />
                )}

                {isCenterCategories ? (
                  <span
                    className={`w-11 h-11 -mt-4 rounded-2xl ring-4 ring-white flex items-center justify-center shadow-[0_4px_14px_rgba(143,0,224,0.34)] transition-transform active:scale-95 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#63009e] to-[#8f00e0] text-white'
                        : 'bg-gradient-to-br from-[#a633f0] to-[#8f00e0] text-white hover:from-[#8f00e0] hover:to-[#63009e]'
                    }`}
                  >
                    {renderFooterIcon(btn.icon)}
                  </span>
                ) : (
                  renderFooterIcon(btn.icon)
                )}

                <span
                  className={`text-[11px] leading-none truncate max-w-full ${
                    isActive || isCenterCategories ? 'font-bold' : 'font-medium'
                  } ${isCenterCategories ? 'text-[#63009e]' : ''}`}
                >
                  {btn.label}
                </span>
              </button>
            );
          })}
        </nav>
      </footer>

      {/* Reconnect Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0f1111] text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap animate-sheet-up"
        >
          {toast}
        </div>
      )}

      {/* Menu Drawer: /zen/* In-App Links, Browser Links, Settings & Fixed Code */}
      <AppControlsSheet
        open={controlsOpen}
        config={config}
        authState={authState}
        notificationPermission={notificationPermission}
        onClose={() => setControlsOpen(false)}
        onUpdateConfig={updateConfig}
        onNavigateInApp={(url, id) => navigateSmart(url, id)}
        onRequestNotifications={() => void handleRequestNotifications()}
        onOpenLogin={handleOpenLogin}
        onLogout={() => void handleLogout()}
      />

      {/* First-Time Welcome + Notification Permission + Login Screen (with Skip) */}
      {showOnboarding && (
        <OnboardingAuthScreen
          initialStep={onboardingInitialStep}
          isModal={onboardingIsModal}
          notificationPermission={notificationPermission}
          onNotificationPermissionChange={setNotificationPermission}
          onComplete={handleOnboardingComplete}
          onClose={() => {
            setShowOnboarding(false);
            setOnboardingIsModal(false);
          }}
        />
      )}
    </div>
  );
}
