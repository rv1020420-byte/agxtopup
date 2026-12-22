import React, { useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#0a4d0a] text-white font-semibold hover:bg-[#0f680f] active:scale-[0.98] transition whitespace-nowrap ${
          compact ? 'min-h-[40px] px-3.5 py-2 text-xs' : 'w-full min-h-[46px] px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        অ্যাপ ইনস্টল করুন
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#0a4d0a] bg-white text-[#0a4d0a] font-semibold hover:bg-[#eef4ee] transition whitespace-nowrap ${
            compact ? 'min-h-[40px] px-3.5 py-2 text-xs' : 'w-full min-h-[46px] px-4 py-2.5 text-sm'
          }`}
        >
          <Share2 className="w-4 h-4 shrink-0" />
          ফোনে অ্যাপ যোগ করুন
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-[#0a4d0a]">iPhone / iPad-এ ইনস্টল করুন</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#eef4ee]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm text-[#243d24] leading-relaxed">
                <li>Safari ব্রাউজারের নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
                <li>নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।</li>
                <li>উপরের ডানে <strong>Add</strong> চাপুন।</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0a4d0a] text-sm font-semibold text-white"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
