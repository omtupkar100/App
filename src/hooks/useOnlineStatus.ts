import { useCallback, useEffect, useRef, useState } from 'react';

export function useOnlineStatus(onReconnected?: () => void) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isChecking, setIsChecking] = useState(false);
  const wasOfflineRef = useRef<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const callbackRef = useRef(onReconnected);
  callbackRef.current = onReconnected;

  const markOnline = useCallback(() => {
    setIsOnline(true);
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      callbackRef.current?.();
    }
  }, []);

  const markOffline = useCallback(() => {
    wasOfflineRef.current = true;
    setIsOnline(false);
  }, []);

  const checkConnectivity = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      markOffline();
      return false;
    }

    setIsChecking(true);
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      await fetch(`/?_ping=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      markOnline();
      return true;
    } catch {
      // Fallback: if navigator explicitly says offline, treat as offline
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        markOffline();
        return false;
      }
      markOnline();
      return true;
    } finally {
      setIsChecking(false);
    }
  }, [markOffline, markOnline]);

  useEffect(() => {
    const handleOnline = () => {
      void checkConnectivity();
    };
    const handleOffline = () => {
      markOffline();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Lightweight check if user switches back to the app tab while offline
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && wasOfflineRef.current) {
        void checkConnectivity();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [checkConnectivity, markOffline]);

  return {
    isOnline,
    isChecking,
    checkConnectivity,
  };
}
