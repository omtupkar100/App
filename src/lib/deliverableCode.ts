export function getFixedIndexPhpCode(): string {
  return `<?php
// 🚀 CRITICAL FIX 1: Prevent Browser, CDN & AI Proxies from mixing up AJAX HTML, Full Page HTML, App Mode, and Geo Context
header('Vary: X-Requested-With, User-Agent, CF-IPCountry, Cookie');

// 🚀 CRITICAL FIX 2: Prevent PHP 8+ fatal SQL exceptions from causing blank screens during AJAX/Infinite Scroll
mysqli_report(MYSQLI_REPORT_OFF);

ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', __DIR__ . '/debug_error.txt');
error_reporting(E_ALL);

// =========================================================================
// 🚀 APP DETECTION FIX: Persistent Session + 30-Day Cookie + User-Agent
// Ensures Zenium header & footer hide INSTANTLY before first paint!
//   • Enter app mode: ?in_app=true  (or User-Agent containing "ZeniumAndroidApp")
//   • Exit app mode:  ?in_app=false
// =========================================================================
$raw_user_agent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
$is_app_ua = stripos($raw_user_agent, 'ZeniumAndroidApp') !== false;

if (isset($_GET['in_app']) && $_GET['in_app'] === 'false') {
    $_SESSION['is_app'] = false;
    setcookie('zen_in_app', '', [
        'expires'  => time() - 3600,
        'path'     => '/',
        'secure'   => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on',
        'httponly' => false,
        'samesite' => 'Lax',
    ]);
    unset($_COOKIE['zen_in_app']);
} elseif ((isset($_GET['in_app']) && $_GET['in_app'] === 'true') || $is_app_ua) {
    $_SESSION['is_app'] = true;
    setcookie('zen_in_app', '1', [
        'expires'  => time() + (60 * 60 * 24 * 30),
        'path'     => '/',
        'secure'   => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on',
        'httponly' => false,
        'samesite' => 'Lax',
    ]);
    $_COOKIE['zen_in_app'] = '1';
}

$is_app = (
    (isset($_SESSION['is_app']) && $_SESSION['is_app'] === true) ||
    (isset($_COOKIE['zen_in_app']) && $_COOKIE['zen_in_app'] === '1') ||
    $is_app_ua
);
?>
<html lang="<?php echo htmlspecialchars($current_lang); ?>" class="<?php echo $is_app ? 'zenium-in-app' : ''; ?>">
<head>
    <?php if ($is_app): ?>
    <!-- Instant zero-flicker hide of main website header, category bar, sticky search & footer -->
    <style id="zenium-in-app-hide">
        html.zenium-in-app .header-top,
        html.zenium-in-app #nav-bottom,
        html.zenium-in-app .header-bottom,
        html.zenium-in-app #mobile-sticky-search,
        html.zenium-in-app .mobile-sticky-search,
        html.zenium-in-app footer,
        html.zenium-in-app .back-to-top {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            pointer-events: none !important;
        }
        html.zenium-in-app .main-content.home-layout {
            margin-top: 0 !important;
            padding-top: 12px !important;
        }
        html.zenium-in-app .sub-page-container {
            min-height: 100dvh;
            border-radius: 0;
        }
    </style>
    <?php endif; ?>

<?php
// =========================================================================
// 2. FIX DUPLICATE <div class="footer-logo"> INSIDE .footer-middle:
// =========================================================================
?>
    <div class="footer-logo">
        <img src="/zenium_logo.webp"
             srcset="/zenium_logo.webp 1x, /zenium_logo_2x.webp 2x"
             alt="Zenium.shop Logo"
             width="93" height="45"
             loading="lazy"
             style="height: 45px; width: 93px; object-fit: contain;">
    </div>

<?php
// =========================================================================
// 3. FIX AJAX RESPONSE HEADERS (ADD X-Cart-Count)
// Inside your final 'else:' block (when $isAjax is true), add:
// =========================================================================
header('Content-Type: text/html; charset=utf-8');
header('X-Page-Title: ' . rawurlencode($seo_title));
header('X-Festival-Slug: ' . (!empty($active_festival['active']) ? (string)$active_festival['slug'] : ''));
header('X-Cart-Count: ' . (int)$cart_count);
if ($is_app && strpos($htmlContent, 'class="cart"') === false) {
    $htmlContent .= '<div style="display:none;" class="cart" aria-hidden="true"><strong>' . $display_cart_count . '</strong></div>';
}
echo $htmlContent;
exit;
?>

<!-- =========================================================================
     4. APP BRIDGE (Place right before </body> in index.php)
     • Routes /zen/* (including /zen/category-app) in SAME window via AJAX
     • Sends non-/zen/* links (blog, policies, investors, staff, social) to browser
     • Sends LIVE cart product count to Top-Right Header Cart Badge
     • Handles Search bar commands from App Header
     ========================================================================= -->
<script>
(function() {
    window.ZENIUM_IS_APP = <?php echo $is_app ? 'true' : 'false'; ?>;
    window.ZENIUM_CART_COUNT = <?php echo (int)$cart_count; ?>;

    function isInAppZenLink(href) {
        try {
            const u = new URL(href, location.origin);
            const h = u.hostname.toLowerCase();
            return (h === 'zenium.shop' || h === 'www.zenium.shop') && u.pathname.startsWith('/zen/');
        } catch (e) {
            return false;
        }
    }

    window.notifyZeniumApp = function(type, payload) {
        try {
            if (window.ZeniumAndroid) {
                if (type === 'cart' && typeof window.ZeniumAndroid.onCartUpdated === 'function') {
                    window.ZeniumAndroid.onCartUpdated(String(payload.count || 0));
                }
                if (type === 'route' && typeof window.ZeniumAndroid.onRouteChanged === 'function') {
                    window.ZeniumAndroid.onRouteChanged(String(payload.url || location.href));
                }
                if (type === 'external' && typeof window.ZeniumAndroid.openExternalUrl === 'function') {
                    window.ZeniumAndroid.openExternalUrl(String(payload.url || ''));
                }
            }
        } catch (e) {}

        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ source: 'zenium-site', type: type, payload: payload }, '*');
            }
        } catch (e) {}
    };

    // Short-circuit sticky mobile header observer inside app mode
    if (window.ZENIUM_IS_APP) {
        window.syncMobileStickyHeader = function() {
            const sticky = document.getElementById('mobile-sticky-search');
            if (sticky) sticky.classList.remove('visible');
            return false;
        };
    }

    // Intercept clicks inside app mode: /zen/* stays in AJAX window, others open browser
    if (window.ZENIUM_IS_APP) {
        document.body.addEventListener('click', function(e) {
            const link = e.target.closest('a');
            if (!link) return;
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;

            if (href.startsWith('tel:') || href.startsWith('mailto:')) return;

            const resolved = new URL(href, location.origin).toString();
            if (!isInAppZenLink(resolved)) {
                e.preventDefault();
                e.stopPropagation();
                window.notifyZeniumApp('external', { url: resolved });
                if (!window.ZeniumAndroid) {
                    window.open(resolved, '_blank', 'noopener,noreferrer');
                }
            }
        }, true);
    }

    // Listen for App Header search / navigation commands (including /zen/category-app)
    window.addEventListener('message', function(event) {
        const data = event.data;
        if (!data || data.source !== 'zenium-app') return;

        if (data.type === 'search' && typeof data.query === 'string') {
            const q = data.query.trim();
            const target = q
                ? '<?php echo $url_prefix; ?>/search?query=' + encodeURIComponent(q) + '&in_app=true'
                : '<?php echo $url_prefix; ?>/home?in_app=true';
            if (typeof window.navigateTo === 'function') {
                window.navigateTo(target);
            } else {
                window.location.href = target;
            }
        } else if (data.type === 'navigate' && typeof data.url === 'string') {
            if (typeof window.navigateTo === 'function') {
                window.navigateTo(data.url);
            } else {
                window.location.href = data.url;
            }
        }
    });

    // Notify initial cart count & route once loaded
    document.addEventListener('DOMContentLoaded', function() {
        window.notifyZeniumApp('cart', { count: window.ZENIUM_CART_COUNT });
        window.notifyZeniumApp('route', { url: location.href });
    });

    // Watch hidden .cart strong badge so any AJAX add-to-cart pushes live count to header Cart badge
    const cartBadge = document.querySelector('.cart strong');
    if (cartBadge && typeof MutationObserver !== 'undefined') {
        new MutationObserver(function() {
            const text = (cartBadge.innerText || '0').trim();
            window.notifyZeniumApp('cart', { count: text });
        }).observe(cartBadge, { childList: true, characterData: true, subtree: true });
    }
})();
</script>
`;
}

export function getFixedIndexCssCode(): string {
  return `/* =========================================================
   ZENIUM IN-APP MODE OVERRIDES (Add at top of index.css)
   Fixes:
   • Removes stray comma before first CSS comment
   • Zero-flicker hiding of main site header & footer in app mode
   • Clean WebView scrolling & safe spacing
========================================================= */

html.zenium-in-app .header-top,
html.zenium-in-app .header-bottom,
html.zenium-in-app #nav-bottom,
html.zenium-in-app .mobile-sticky-search,
html.zenium-in-app #mobile-sticky-search,
html.zenium-in-app footer,
html.zenium-in-app .back-to-top {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    pointer-events: none !important;
}

html.zenium-in-app body {
    background-color: var(--bg-main, #eaeded);
    overscroll-behavior-y: contain;
    -webkit-tap-highlight-color: transparent;
}

html.zenium-in-app .main-content.home-layout {
    margin-top: 0 !important;
    padding-top: 12px !important;
}

html.zenium-in-app .sub-page-container {
    min-height: 100vh;
    min-height: 100dvh;
    border-radius: 0;
}

/* Remove content-visibility glitch inside older Android WebViews */
html.zenium-in-app .empty-state-wrapper,
html.zenium-in-app footer {
    content-visibility: visible;
    contain-intrinsic-size: auto;
}

html.zenium-in-app .global-toast-container {
    bottom: 16px;
}

/* Keep logo crisp inside cached app shell */
.logo-area img,
.footer-logo img {
    image-rendering: auto;
    object-fit: contain;
}

/* Fix mobile sticky search z-index stacking on web */
@media (max-width: 768px) {
    html:not(.zenium-in-app) .mobile-sticky-search.visible:not(.force-hide) {
        transform: translateY(0) !important;
        z-index: 9999 !important;
    }
}
`;
}

export function getAndroidKotlinCode(supportPhone: string): string {
  const cleanPhone = supportPhone.trim() || 'YOUR_PHONE_NUMBER';
  return `// MainActivity.kt — Zenium Android WebView App
// Features:
//  • Android 13+ runtime POST_NOTIFICATIONS permission on first open
//  • First-open Login screen flag with Skip option (SharedPreferences)
//  • Native Google Sign-In bridge (avoids WebView double login & disallowed_useragent)
//  • No hide-header or hide-footer arrows (clean fixed Amazon-style shell)
//  • Top-right Cart button with LIVE cart product count badge
//  • Center bottom button opens /zen/category-app?in_app=true via AJAX in same window
//  • Smart link routing: /zen/* opens in same WebView, all other links open in Browser!
//  • Uses "ZeniumAndroidApp" User-Agent + ?in_app=true so site header/footer hide instantly
//  • Local offline banner (res/drawable/offline_banner.jpg) + auto-refresh ONCE on reconnect
//  • Bundled local logo (res/drawable/zenium_logo.webp) — never reloaded from site!
//
// AndroidManifest.xml reminder:
//  <uses-permission android:name="android.permission.INTERNET" />
//  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
//  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

package shop.zenium.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.*
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.*
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.isVisible
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var offlineOverlay: View
    private lateinit var searchInput: EditText
    private lateinit var callButton: View
    private lateinit var headerCartBtn: View
    private lateinit var headerCartBadge: TextView

    private var wasOffline = false
    private val supportPhone = "${cleanPhone}" // Leave empty "" to hide Call button
    private val homeUrl = "https://www.zenium.shop/zen/home?in_app=true"
    private val loginUrl = "https://www.zenium.shop/zen/login?in_app=true"
    private val categoriesUrl = "https://www.zenium.shop/zen/category-app?in_app=true"
    private val cartUrl = "https://www.zenium.shop/zen/cart?in_app=true"
    private lateinit var connectivityManager: ConnectivityManager

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ ->
            // Proceed to initial screen regardless of allow/deny
        }

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            runOnUiThread {
                offlineOverlay.isVisible = false
                webView.isVisible = true
                if (wasOffline) {
                    wasOffline = false
                    webView.reload()
                }
            }
        }

        override fun onLost(network: Network) {
            runOnUiThread {
                wasOffline = true
                offlineOverlay.isVisible = true
                webView.isVisible = false
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        offlineOverlay = findViewById(R.id.offlineOverlay)
        searchInput = findViewById(R.id.searchInput)
        callButton = findViewById(R.id.callButton)
        headerCartBtn = findViewById(R.id.headerCartBtn)
        headerCartBadge = findViewById(R.id.headerCartBadge)

        requestNotificationPermissionOnFirstOpen()

        // Show Call button ONLY when phone number is configured
        callButton.isVisible = supportPhone.isNotBlank() && supportPhone != "YOUR_PHONE_NUMBER"
        callButton.setOnClickListener {
            startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$supportPhone")))
        }

        // Top-right Cart button opens /zen/cart inside the same WebView
        headerCartBtn.setOnClickListener { navigateInApp(cartUrl) }

        // App Header Search Bar linked to Zenium site search
        searchInput.setOnEditorActionListener { v, _, _ ->
            val q = v.text.toString().trim()
            val url = if (q.isNotEmpty()) {
                "https://www.zenium.shop/zen/search?in_app=true&query=" + Uri.encode(q)
            } else {
                homeUrl
            }
            navigateInApp(url)
            true
        }

        // Bottom 5 buttons: Home, Orders, Categories (CENTER: /zen/category-app), Account, Menu
        findViewById<View>(R.id.navHome).setOnClickListener { navigateInApp(homeUrl) }
        findViewById<View>(R.id.navOrders).setOnClickListener { navigateInApp("https://www.zenium.shop/zen/orders?in_app=true") }
        findViewById<View>(R.id.navCategories).setOnClickListener { navigateInApp(categoriesUrl) }
        findViewById<View>(R.id.navAccount).setOnClickListener { navigateInApp("https://www.zenium.shop/zen/account?in_app=true") }
        findViewById<View>(R.id.navMenu).setOnClickListener { showMenuDialog() }

        findViewById<View>(R.id.btnRetryOffline).setOnClickListener {
            if (isNetworkOnline()) {
                offlineOverlay.isVisible = false
                webView.isVisible = true
                webView.reload()
            }
        }

        // WebView configuration (ZeniumAndroidApp UA activates instant in-app mode)
        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = "$userAgentString ZeniumAndroidApp"
        }

        // Bridge for live header Cart count, external browser links & single Google Sign-In
        webView.addJavascriptInterface(object {
            @JavascriptInterface
            fun onCartUpdated(count: String) {
                runOnUiThread {
                    headerCartBadge.text = count.ifBlank { "0" }
                }
            }

            @JavascriptInterface
            fun openExternalUrl(url: String) {
                runOnUiThread { openInBrowser(url) }
            }

            @JavascriptInterface
            fun startGoogleSignIn() {
                // Launch Android Credential Manager / Google Sign-In ONCE here!
                // On success, obtain the verified Firebase/Google idToken and send it directly to api_auth.php
                // so the user never logs in twice inside WebView.
                runOnUiThread {
                    launchNativeGoogleCredentialSignIn()
                }
            }

            @JavascriptInterface
            fun markOnboardingDone() {
                getSharedPreferences("zenium_app_prefs", MODE_PRIVATE)
                    .edit()
                    .putBoolean("onboarding_done", true)
                    .apply()
            }
        }, "ZeniumAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("tel:") || url.startsWith("mailto:")) {
                    openInBrowser(url)
                    return true
                }
                // Keep /zen/* pages inside the same WebView; open everything else in Browser
                return if (isInAppZenUrl(url)) {
                    false
                } else {
                    openInBrowser(url)
                    true
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                injectHideHeaderFooter(view)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                injectHideHeaderFooter(view)
            }

            override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                if (request?.isForMainFrame == true) {
                    wasOffline = true
                    offlineOverlay.isVisible = true
                    webView.isVisible = false
                }
            }
        }

        connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        connectivityManager.registerDefaultNetworkCallback(networkCallback)

        // Show Login page on first open (user can tap Skip inside login.php to enter home)
        val prefs = getSharedPreferences("zenium_app_prefs", MODE_PRIVATE)
        val firstOpen = !prefs.getBoolean("onboarding_done", false)
        val startUrl = if (firstOpen) loginUrl else homeUrl

        if (isNetworkOnline()) {
            webView.loadUrl(startUrl)
        } else {
            wasOffline = true
            offlineOverlay.isVisible = true
            webView.isVisible = false
        }
    }

    private fun requestNotificationPermissionOnFirstOpen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val prefs = getSharedPreferences("zenium_app_prefs", MODE_PRIVATE)
            val alreadyAsked = prefs.getBoolean("notif_prompted", false)
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted && !alreadyAsked) {
                prefs.edit().putBoolean("notif_prompted", true).apply()
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun launchNativeGoogleCredentialSignIn() {
        // Connect Android Credential Manager (GetGoogleIdOption with your Web Client ID)
        // or Firebase Auth native signInWithCredential, then call forwardGoogleTokenToWebView(idToken, email, name).
        // That signs into zenium.shop/api_auth.php ONCE with zero WebView popup!
        Toast.makeText(this, "Connect Google Credential Manager Web Client ID here", Toast.LENGTH_SHORT).show()
    }

    @Suppress("unused")
    private fun forwardGoogleTokenToWebView(idToken: String, email: String, name: String) {
        val payload = JSONObject()
            .put("action", "google_firebase_login")
            .put("id_token", idToken)
            .put("email", email)
            .put("name", name)
            .toString()

        val js = """
            fetch('/api_auth.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify($payload)
            })
            .then(function(r){ return r.json(); })
            .then(function(data){
                if (data.status === 'success') {
                    if (window.ZeniumAndroid) window.ZeniumAndroid.markOnboardingDone();
                    window.location.href = '/zen/home?in_app=true';
                } else if (data.phone_missing && typeof showPhoneStep === 'function') {
                    showPhoneStep();
                }
            });
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun isInAppZenUrl(rawUrl: String): Boolean {
        val uri = Uri.parse(rawUrl)
        val host = uri.host?.lowercase() ?: return false
        val path = uri.path ?: ""
        return (host == "zenium.shop" || host == "www.zenium.shop") && path.startsWith("/zen/")
    }

    private fun navigateInApp(url: String) {
        val safe = url.replace("'", "\\\\'")
        val js = "if (typeof window.navigateTo === 'function') { window.navigateTo('$safe'); } else { window.location.href = '$safe'; }"
        webView.evaluateJavascript(js, null)
    }

    private fun openInBrowser(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {}
    }

    private fun showMenuDialog() {
        val items = arrayOf(
            "About Us (In-App)",
            "All Categories (In-App)",
            "Sell on Zenium (In-App)",
            "Become an Affiliate (In-App)",
            "Join as Influencer (In-App)",
            "Returns Centre (In-App)",
            "Help (In-App)",
            "Zenium Blog (Browser)",
            "Influencers Collab Brands (Browser)",
            "Policies & Privacy (Browser)",
            "Investor Relations (Browser)",
            "Staff Portal (Browser)"
        )
        val urls = arrayOf(
            "https://www.zenium.shop/zen/about-us?in_app=true",
            "https://www.zenium.shop/zen/category-app?in_app=true",
            "https://www.zenium.shop/zen/seller?in_app=true",
            "https://www.zenium.shop/zen/affiliate?in_app=true",
            "https://www.zenium.shop/zen/influencer?in_app=true",
            "https://www.zenium.shop/zen/returns?in_app=true",
            "https://www.zenium.shop/zen/help?in_app=true",
            "https://blog.zenium.shop",
            "https://influencers.zenium.shop",
            "https://policies.zenium.shop",
            "https://zenium.shop/invest",
            "https://staff.zenium.shop"
        )
        android.app.AlertDialog.Builder(this)
            .setTitle("Zenium Menu")
            .setItems(items) { _, index ->
                val target = urls[index]
                if (isInAppZenUrl(target)) navigateInApp(target) else openInBrowser(target)
            }
            .show()
    }

    private fun injectHideHeaderFooter(view: WebView?) {
        val js = """
            (function() {
                document.documentElement.classList.add('zenium-in-app');
                if (!document.getElementById('zen-wv-hide')) {
                    var s = document.createElement('style');
                    s.id = 'zen-wv-hide';
                    s.innerHTML = '.header-top, .header-bottom, #nav-bottom, #mobile-sticky-search, footer, .back-to-top { display: none !important; height: 0 !important; overflow: hidden !important; }';
                    (document.head || document.documentElement).appendChild(s);
                }
            })();
        """.trimIndent()
        view?.evaluateJavascript(js, null)
    }

    private fun isNetworkOnline(): Boolean {
        val active = connectivityManager.activeNetwork ?: return false
        val caps = connectivityManager.getNetworkCapabilities(active) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    override fun onDestroy() {
        try { connectivityManager.unregisterNetworkCallback(networkCallback) } catch (_: Exception) {}
        super.onDestroy()
    }
}`;
}

export function getFixedLoginPhpCode(): string {
  return `<?php
// =========================================================================
// Zenium login.php Fixes
//  1. Preserves ?in_app=true on EVERY redirect (already logged in, login, skip)
//  2. Fixes Montenegro dial code typo: "me" => ["🇲🇪", "+382"] (was +227)
//  3. Detects ZeniumAndroidApp WebView and delegates Google Sign-In ONCE
//     to native Android Credential Manager (eliminates double login & popup block)
// =========================================================================

$raw_ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
$is_app = (
    (isset($_GET['in_app']) && $_GET['in_app'] === 'true') ||
    (isset($_SESSION['is_app']) && $_SESSION['is_app'] === true) ||
    (isset($_COOKIE['zen_in_app']) && $_COOKIE['zen_in_app'] === '1') ||
    stripos($raw_ua, 'ZeniumAndroidApp') !== false
);
$home_redirect = $is_app ? '/zen/home?in_app=true' : '/zen/home';

// Redirect already-logged-in users WITHOUT dropping in_app=true
if (!empty($_SESSION['user_id']) && empty($_SESSION['is_guest'])) {
    header('Location: ' . $home_redirect);
    exit();
}

// Fix Montenegro country code in your $countries array:
// 'me' => ['🇲🇪', '+382'],
?>

<script>
// 1. Expose app mode + post-login redirect target
window.ZENIUM_IS_APP = <?php echo $is_app ? 'true' : 'false'; ?>;
window.ZENIUM_HOME_URL = <?php echo json_encode($home_redirect); ?>;

// 2. Replace your Google button handler with this SINGLE-LOGIN version:
async function handleGoogleButtonClick() {
    // Inside Android APK: use phone's existing Google account ONCE (no WebView double login!)
    if (window.ZeniumAndroid && typeof window.ZeniumAndroid.startGoogleSignIn === 'function') {
        window.ZeniumAndroid.startGoogleSignIn();
        return;
    }

    // On Web / PWA: single Firebase popup -> pass verified ID token to api_auth.php
    try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const result = await signInWithPopup(auth, provider);
        const idToken = await result.user.getIdToken();

        const res = await fetch('/api_auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
                action: 'google_firebase_login',
                id_token: idToken,
                email: result.user.email || '',
                name: result.user.displayName || ''
            })
        });
        const data = await res.json();
        if (data.status === 'success') {
            if (window.ZeniumAndroid && window.ZeniumAndroid.markOnboardingDone) {
                window.ZeniumAndroid.markOnboardingDone();
            }
            window.location.href = window.ZENIUM_HOME_URL;
        } else if (data.phone_missing && typeof showPhoneStep === 'function') {
            showPhoneStep();
        } else {
            showError(data.message || 'Google sign-in failed.');
        }
    } catch (err) {
        showError('Google sign-in was cancelled or blocked.');
    }
}

// 3. Skip button handler (marks onboarding done & preserves ?in_app=true)
async function handleSkipLogin() {
    try {
        await fetch('/api_auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'skip_login' })
        });
    } catch (e) {}
    if (window.ZeniumAndroid && window.ZeniumAndroid.markOnboardingDone) {
        window.ZeniumAndroid.markOnboardingDone();
    }
    window.location.href = window.ZENIUM_HOME_URL;
}
</script>
`;
}

export function getFixedApiAuthPhpCode(): string {
  return `<?php
// =========================================================================
// Zenium api_auth.php Security & Reliability Fixes
//
// IMPORTANT:
//  • Rotate the Gmail App Password you pasted in chat immediately!
//  • Store GMAIL_APP_USER and GMAIL_APP_PASS in server environment variables.
//  • Delete any existing public /tablet_errors.txt file from your web root.
// =========================================================================

ob_start();
error_reporting(E_ALL);
ini_set('display_errors', '0');

header('Content-Type: application/json; charset=utf-8');
header('Cross-Origin-Opener-Policy: same-origin-allow-popups');

// 1. Safer 30-day session cookie (instead of 10 years)
$lifetime = 60 * 60 * 24 * 30;
ini_set('session.gc_maxlifetime', (string)$lifetime);
session_set_cookie_params([
    'lifetime' => $lifetime,
    'path'     => '/',
    'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Lax',
]);
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// 2. NEVER log raw POST bodies (contains passwords and OTPs!)
//    Log only sanitized errors outside public web root:
$safe_log = dirname(__DIR__) . '/logs/zenium_auth_errors.log';
set_exception_handler(function ($e) use ($safe_log) {
    if (ob_get_length()) ob_clean();
    error_log('[' . date('c') . '] ' . $e->getMessage() . " in " . $e->getFile() . ':' . $e->getLine() . "\\n", 3, $safe_log);
    echo json_encode(['status' => 'error', 'message' => 'Authentication service error.']);
    exit();
});

// 3. Load SMTP credentials from environment variables (NO hardcoded passwords)
$GMAIL_USER  = getenv('GMAIL_APP_USER') ?: '';
$GMAIL_PASS  = getenv('GMAIL_APP_PASS') ?: '';
$SENDER_NAME = 'Zenium Store';
$FIREBASE_WEB_API_KEY = getenv('FIREBASE_WEB_API_KEY') ?: '';

// 4. Verify Firebase ID token BEFORE trusting email in google_firebase_login
function verifyFirebaseIdToken(string $idToken, string $apiKey): ?array {
    if ($idToken === '' || $apiKey === '') return null;
    $url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . rawurlencode($apiKey);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 8,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS     => json_encode(['idToken' => $idToken]),
    ]);
    $raw = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code !== 200 || !$raw) return null;

    $decoded = json_decode($raw, true);
    $user = $decoded['users'][0] ?? null;
    if (!$user || empty($user['email']) || empty($user['emailVerified'])) {
        return null;
    }
    return [
        'uid'   => (string)$user['localId'],
        'email' => strtolower(trim((string)$user['email'])),
        'name'  => trim((string)($user['displayName'] ?? '')),
    ];
}

// 5. Example: Safe google_firebase_login handler with prepared statements
if ($action === 'google_firebase_login') {
    $idToken = (string)($data['id_token'] ?? '');
    $verified = verifyFirebaseIdToken($idToken, $FIREBASE_WEB_API_KEY);
    if (!$verified) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid or expired Google sign-in token.']);
        exit();
    }

    $email = $verified['email'];
    $name  = $verified['name'] !== '' ? $verified['name'] : 'Zenium Customer';

    $stmt = $conn->prepare('SELECT id, name, phone FROM users WHERE email = ? LIMIT 1');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res->fetch_assoc();
    $stmt->close();

    if (!$user) {
        $randomHash = password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT);
        $ins = $conn->prepare('INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, NOW())');
        $ins->bind_param('sss', $name, $email, $randomHash);
        $ins->execute();
        $userId = (int)$ins->insert_id;
        $ins->close();
        $phone = '';
    } else {
        $userId = (int)$user['id'];
        $name   = (string)$user['name'];
        $phone  = (string)($user['phone'] ?? '');
    }

    session_regenerate_id(true);
    $_SESSION['user_id']  = $userId;
    $_SESSION['email']    = $email;
    $_SESSION['name']     = $name;
    $_SESSION['is_guest'] = false;

    if (trim($phone) === '') {
        echo json_encode([
            'status'        => 'phone_missing',
            'phone_missing' => true,
            'email'         => $email,
            'name'          => $name,
        ]);
        exit();
    }

    echo json_encode([
        'status' => 'success',
        'email'  => $email,
        'name'   => $name,
    ]);
    exit();
}

// 6. Convert all remaining SQL queries (mergeGuestCart, verify, reset_password, update_phone)
//    to prepared statements:
//    $stmt = $conn->prepare('UPDATE users SET phone = ? WHERE id = ?');
//    $stmt->bind_param('si', $phone, $userId);
//    $stmt->execute();
//    $stmt->close();
?>
`;
}

