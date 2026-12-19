import { useEffect, useState } from 'react';
import { Download, RefreshCw, Share, X } from 'lucide-react';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { MobileBottomSheet } from './MobileBottomSheet';

export function MobileInstallBanner() {
  const { shouldShowBanner, canPrompt, isIOS, promptInstall, dismissPrompt } = usePwaInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (!shouldShowBanner) return null;

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F0FDF4] border border-emerald-200 px-3.5 py-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#052E16] truncate">Install SupplySarthi App</p>
            <p className="text-[11px] text-[#14532D] truncate">
              {canPrompt ? 'Faster access from your home screen' : 'Add to home screen for app mode'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (canPrompt) {
                void promptInstall();
              } else if (isIOS) {
                setIosGuideOpen(true);
              }
            }}
            className="h-8 px-3 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#14532D] transition-colors"
          >
            Install
          </button>
          <button
            type="button"
            aria-label="Dismiss install prompt"
            onClick={dismissPrompt}
            className="p-1.5 rounded-lg text-[#14532D]/70 hover:bg-emerald-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <MobileBottomSheet
        open={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        title="Install on iPhone / iPad"
        subtitle="Use SupplySarthi as a standalone app"
      >
        <ol className="space-y-3 text-sm text-[#0F172A]">
          <li className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#15803D] text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <span>
              Tap the <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Share</strong> button in Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#15803D] text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <span>Scroll down and select <strong>Add to Home Screen</strong>.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#15803D] text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <span>Tap <strong>Add</strong> in the top-right corner to finish.</span>
          </li>
        </ol>
      </MobileBottomSheet>
    </>
  );
}

export function MobileUpdatePrompt() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    let isMounted = true;
    const checkRegistration = async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg || !isMounted) return;

        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller && isMounted) {
              setWaitingWorker(installing);
              setDismissed(false);
            }
          });
        });
      } catch {
        // Ignore service worker lookup errors in unsupported environments
      }
    };

    void checkRegistration();

    return () => {
      isMounted = false;
    };
  }, []);

  if (!waitingWorker || dismissed) return null;

  const handleUpdate = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });
    window.setTimeout(() => {
      if (!reloaded) window.location.reload();
    }, 1000);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 left-3 right-3 sm:left-auto sm:right-4 sm:w-80 z-50 rounded-xl bg-[#052E16] text-white shadow-xl border border-emerald-800 p-3.5 flex items-start gap-3 animate-fade-in"
    >
      <RefreshCw className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">New version available</p>
        <p className="text-[11px] text-emerald-100/85 mt-0.5">
          Update now when you have saved your current entry.
        </p>
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            onClick={handleUpdate}
            className="h-7 px-3 rounded-md bg-[#16A34A] text-white text-[11px] font-semibold hover:bg-[#15803D]"
          >
            Update Now
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="h-7 px-2.5 rounded-md text-[11px] text-emerald-100 hover:bg-emerald-900"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}

