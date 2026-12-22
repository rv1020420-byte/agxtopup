import React, { useEffect } from 'react';

interface SuccessOverlayProps {
  visible: boolean;
  title: string;
  message: string;
  actionLabel?: string;
  onDone: () => void;
  autoCloseMs?: number;
}

export const SuccessOverlay: React.FC<SuccessOverlayProps> = ({
  visible,
  title,
  message,
  actionLabel = 'হোমে ফিরুন',
  onDone,
  autoCloseMs = 3200,
}) => {
  useEffect(() => {
    if (!visible || !autoCloseMs) return;
    const t = window.setTimeout(onDone, autoCloseMs);
    return () => window.clearTimeout(t);
  }, [visible, autoCloseMs, onDone]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-live="polite"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl animate-agx-scale-in">
        <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#dff0df]">
          <svg
            viewBox="0 0 64 64"
            className="h-16 w-16"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="28" fill="#158415" />
            <path
              d="M20 33.5L28.5 42L45 24"
              stroke="#ffffff"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-agx-stroke-draw"
            />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-[#0a4d0a]">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#2d4a2d]">{message}</p>
        <button
          type="button"
          onClick={onDone}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-[#0a4d0a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f680f] active:scale-[0.98] transition"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
};
