export type FooterIconKey =
  | 'home'
  | 'package'
  | 'grid'
  | 'user'
  | 'shopping-cart'
  | 'tag'
  | 'search'
  | 'settings';

export interface FooterButtonConfig {
  id: string;
  label: string;
  url: string;
  icon: FooterIconKey;
  action: 'url' | 'controls';
}

export interface MenuLinkItem {
  id: string;
  label: string;
  url: string;
  group: 'in_app' | 'browser';
}

export interface StoreAppConfig {
  homeUrl: string;
  cartUrl: string;
  searchBaseUrl: string;
  supportPhone: string;
  footerCount: 4 | 5;
  footerButtons: FooterButtonConfig[];
}

export const ZENIUM_CATEGORIES_URL =
  'https://www.zenium.shop/zen/category-app?in_app=true';

export const ZENIUM_LOGIN_URL =
  'https://www.zenium.shop/zen/login?in_app=true';

export const ZENIUM_CART_URL =
  'https://www.zenium.shop/zen/cart?in_app=true';

export interface LocalAuthDisplayState {
  mode: 'guest' | 'user';
  email?: string;
  name?: string;
  provider?: 'password' | 'otp' | 'google' | 'web';
}

// Pages starting with /zen/ open inside the same app window via AJAX
export const ZENIUM_IN_APP_LINKS: MenuLinkItem[] = [
  {
    id: 'about-us',
    label: 'About Us',
    url: 'https://www.zenium.shop/zen/about-us?in_app=true',
    group: 'in_app',
  },
  {
    id: 'categories-app',
    label: 'All Categories',
    url: ZENIUM_CATEGORIES_URL,
    group: 'in_app',
  },
  {
    id: 'seller',
    label: 'Sell on Zenium',
    url: 'https://www.zenium.shop/zen/seller?in_app=true',
    group: 'in_app',
  },
  {
    id: 'affiliate',
    label: 'Become an Affiliate',
    url: 'https://www.zenium.shop/zen/affiliate?in_app=true',
    group: 'in_app',
  },
  {
    id: 'influencer',
    label: 'Join as Influencer',
    url: 'https://www.zenium.shop/zen/influencer?in_app=true',
    group: 'in_app',
  },
  {
    id: 'returns',
    label: 'Returns Centre',
    url: 'https://www.zenium.shop/zen/returns?in_app=true',
    group: 'in_app',
  },
  {
    id: 'careers',
    label: 'Careers',
    url: 'https://www.zenium.shop/zen/careers?in_app=true',
    group: 'in_app',
  },
  {
    id: 'help',
    label: 'Help',
    url: 'https://www.zenium.shop/zen/help?in_app=true',
    group: 'in_app',
  },
  {
    id: 'language',
    label: 'Choose Language',
    url: 'https://www.zenium.shop/zen/choose-language?in_app=true',
    group: 'in_app',
  },
];

// External / non-/zen/ links open in the external browser
export const ZENIUM_BROWSER_LINKS: MenuLinkItem[] = [
  {
    id: 'blog',
    label: 'Zenium Blog',
    url: 'https://blog.zenium.shop',
    group: 'browser',
  },
  {
    id: 'influencers-portal',
    label: 'Influencers Collab Brands',
    url: 'https://influencers.zenium.shop',
    group: 'browser',
  },
  {
    id: 'policies',
    label: 'Policies & Privacy',
    url: 'https://policies.zenium.shop',
    group: 'browser',
  },
  {
    id: 'investors',
    label: 'Investor Relations',
    url: 'https://zenium.shop/invest',
    group: 'browser',
  },
  {
    id: 'staff',
    label: 'Staff Portal',
    url: 'https://staff.zenium.shop',
    group: 'browser',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/profile.php?id=61591383124616',
    group: 'browser',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/zenium_',
    group: 'browser',
  },
];

export const DEFAULT_STORE_CONFIG: StoreAppConfig = {
  homeUrl: 'https://www.zenium.shop/zen/home?in_app=true',
  cartUrl: ZENIUM_CART_URL,
  searchBaseUrl: 'https://www.zenium.shop/zen/search?in_app=true&query=',
  supportPhone: '',
  footerCount: 5,
  // 5 buttons with Categories (/zen/category-app) in the center
  footerButtons: [
    {
      id: 'home',
      label: 'Home',
      url: 'https://www.zenium.shop/zen/home?in_app=true',
      icon: 'home',
      action: 'url',
    },
    {
      id: 'orders',
      label: 'Orders',
      url: 'https://www.zenium.shop/zen/orders?in_app=true',
      icon: 'package',
      action: 'url',
    },
    {
      id: 'categories',
      label: 'Categories',
      url: ZENIUM_CATEGORIES_URL,
      icon: 'grid',
      action: 'url',
    },
    {
      id: 'account',
      label: 'Account',
      url: 'https://www.zenium.shop/zen/account?in_app=true',
      icon: 'user',
      action: 'url',
    },
    {
      id: 'menu',
      label: 'Menu',
      url: '',
      icon: 'settings',
      action: 'controls',
    },
  ],
};

const STORAGE_KEY = 'zenium_store_app_config_v4';
const LEGACY_STORAGE_KEY = 'zenium_store_app_config_v3';
const ONBOARDING_KEY = 'zenium_onboarding_done_v1';
const AUTH_DISPLAY_KEY = 'zenium_auth_display_v1';

function normalizeLegacyCategoryUrl(url: string): string {
  return url
    .replace(/\/zen\/catagorys_app\.php/gi, '/zen/category-app')
    .replace(/\/zen\/category-app\.php/gi, '/zen/category-app');
}

export function loadStoreConfig(): StoreAppConfig {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_STORE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<StoreAppConfig>;

    const buttons =
      Array.isArray(parsed.footerButtons) && parsed.footerButtons.length >= 4
        ? parsed.footerButtons.slice(0, 5).map((btn, idx) => ({
            id: btn?.id || `btn-${idx}`,
            label: btn?.label || `Tab ${idx + 1}`,
            url: normalizeLegacyCategoryUrl(
              btn?.url || DEFAULT_STORE_CONFIG.homeUrl
            ),
            icon: (btn?.icon || 'home') as FooterIconKey,
            action: (btn?.action === 'controls' ? 'controls' : 'url') as
              | 'url'
              | 'controls',
          }))
        : DEFAULT_STORE_CONFIG.footerButtons;

    const next: StoreAppConfig = {
      homeUrl:
        typeof parsed.homeUrl === 'string' && parsed.homeUrl.trim()
          ? ensureInAppParam(normalizeLegacyCategoryUrl(parsed.homeUrl))
          : DEFAULT_STORE_CONFIG.homeUrl,
      cartUrl:
        typeof parsed.cartUrl === 'string' && parsed.cartUrl.trim()
          ? ensureInAppParam(normalizeLegacyCategoryUrl(parsed.cartUrl))
          : ZENIUM_CART_URL,
      searchBaseUrl:
        typeof parsed.searchBaseUrl === 'string' && parsed.searchBaseUrl.trim()
          ? parsed.searchBaseUrl
          : DEFAULT_STORE_CONFIG.searchBaseUrl,
      supportPhone:
        typeof parsed.supportPhone === 'string' ? parsed.supportPhone : '',
      footerCount: parsed.footerCount === 4 ? 4 : 5,
      footerButtons: buttons,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return DEFAULT_STORE_CONFIG;
  }
}

export function saveStoreConfig(config: StoreAppConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function hasCompletedOnboarding(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOnboardingCompleted(done: boolean): void {
  try {
    if (done) {
      window.localStorage.setItem(ONBOARDING_KEY, '1');
    } else {
      window.localStorage.removeItem(ONBOARDING_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadAuthDisplayState(): LocalAuthDisplayState | null {
  try {
    const raw = window.localStorage.getItem(AUTH_DISPLAY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAuthDisplayState>;
    if (parsed.mode === 'user') {
      return {
        mode: 'user',
        email: typeof parsed.email === 'string' ? parsed.email : undefined,
        name: typeof parsed.name === 'string' ? parsed.name : undefined,
        provider: parsed.provider,
      };
    }
    return { mode: 'guest' };
  } catch {
    return null;
  }
}

export function saveAuthDisplayState(state: LocalAuthDisplayState | null): void {
  try {
    if (!state) {
      window.localStorage.removeItem(AUTH_DISPLAY_KEY);
      return;
    }
    // Store only display metadata (never passwords, OTPs, or bearer tokens)
    const safe: LocalAuthDisplayState = {
      mode: state.mode,
      email: state.email,
      name: state.name,
      provider: state.provider,
    };
    window.localStorage.setItem(AUTH_DISPLAY_KEY, JSON.stringify(safe));
  } catch {
    // ignore storage quota errors
  }
}

export function sanitizeHttpUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns true if the URL is a Zenium storefront page starting with /zen/
 * (opens inside the same app window via AJAX).
 * All other URLs (blog, policies, investors, staff, social, etc.) open in the external browser.
 */
export function isInAppZenUrl(url: string): boolean {
  const safe = sanitizeHttpUrl(url);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    const isMainZeniumHost = host === 'zenium.shop' || host === 'www.zenium.shop';
    return isMainZeniumHost && parsed.pathname.startsWith('/zen/');
  } catch {
    return false;
  }
}

export function ensureInAppParam(url: string): string {
  const safe = sanitizeHttpUrl(url);
  if (!safe) return url;
  try {
    const parsed = new URL(safe);
    if (isInAppZenUrl(safe) && !parsed.searchParams.has('in_app')) {
      parsed.searchParams.set('in_app', 'true');
    }
    return parsed.toString();
  } catch {
    return safe;
  }
}

export function buildSearchUrl(query: string, searchBaseUrl: string): string {
  const q = query.trim();
  if (!q) return DEFAULT_STORE_CONFIG.homeUrl;
  const raw = `${searchBaseUrl}${encodeURIComponent(q)}`;
  return ensureInAppParam(raw);
}
