import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'auth';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'auth' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'navbar'
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C89B3C]/50 bg-[#143A2C] text-[#DFB75B] text-xs font-semibold hover:bg-[#1C4D3B] transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#C89B3C]/60 bg-[#FAF1D8] text-[#0E2B20] text-xs font-bold hover:bg-[#F3E4B9] transition-colors'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'navbar'
              ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C89B3C]/50 bg-[#143A2C] text-[#DFB75B] text-xs font-semibold hover:bg-[#1C4D3B] transition-colors whitespace-nowrap shrink-0'
              : 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#C89B3C]/60 bg-[#FAF1D8] text-[#0E2B20] text-xs font-bold hover:bg-[#F3E4B9] transition-colors'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#FEFCF8] border border-[#E6DEC9] p-6 shadow-xl text-[#1C1F1D]">
              <h3 className="text-lg font-bold text-[#0E2B20]">Install Smart Estate AI</h3>
              <p className="mt-2 text-sm text-[#525954] leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Open the app anytime — it will always start at Sign In / Sign Up for security.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[#0E2B20] text-[#FBF8F1] py-2.5 text-sm font-semibold hover:bg-[#143A2C]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
