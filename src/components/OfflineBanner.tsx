import { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  checking: boolean;
  onRetry: () => void;
}

export function OfflineBanner({ checking, onRetry }: OfflineBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="w-full h-full flex items-center justify-center bg-white px-6 py-10 text-center"
    >
      <div className="max-w-sm w-full flex flex-col items-center">
        <div className="w-56 sm:w-64 aspect-[4/3] mb-5 flex items-center justify-center rounded-2xl overflow-hidden bg-white">
          {!imgFailed ? (
            <img
              src="/offline-banner.jpg"
              alt="No internet connection"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full rounded-2xl bg-[#f5ebff] flex items-center justify-center text-[#8f00e0]">
              <WifiOff className="w-16 h-16" />
            </div>
          )}
        </div>

        <h1 className="text-xl font-bold text-[#0f1111] tracking-tight">
          No internet connection
        </h1>
        <p className="text-sm text-[#565959] mt-2 leading-relaxed">
          Please check your mobile data or Wi-Fi. Zenium will automatically refresh once you are back online.
        </p>

        <button
          type="button"
          onClick={onRetry}
          disabled={checking}
          className="mt-6 min-h-[46px] px-7 rounded-xl bg-[#8f00e0] hover:bg-[#63009e] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f00e0]"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Checking...' : 'Try Again'}</span>
        </button>
      </div>
    </div>
  );
}
