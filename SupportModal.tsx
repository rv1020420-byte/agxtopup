import React from 'react';
import { Clock, Headphones, MessageCircle, Send, X } from 'lucide-react';
import { StoreSettings } from '../types/store';

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
  settings: StoreSettings;
}

export const SupportModal: React.FC<SupportModalProps> = ({ open, onClose, settings }) => {
  if (!open) return null;

  const waHref = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`;
  const tgHref = settings.telegram.startsWith('http')
    ? settings.telegram
    : `https://t.me/${settings.telegram.replace(/^@/, '')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dff0df] text-[#0a4d0a]">
              <Headphones className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#112411]">যোগাযোগ ও সাপোর্ট</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#4a664a] hover:bg-[#eef4ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f7faf7] border border-[#dce8dc] px-3.5 py-2.5 text-sm text-[#1e3a1e]">
          <Clock className="w-4 h-4 text-[#0a4d0a] shrink-0" />
          <span>সাপোর্ট সময়: <strong>{settings.supportHours}</strong></span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16a34a] px-4 py-3 text-sm font-semibold text-white hover:bg-[#15803d] transition"
          >
            <MessageCircle className="w-5 h-5" />
            হোয়াটসঅ্যাপ সাপোর্ট
          </a>
          <a
            href={tgHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0284c7] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0369a1] transition"
          >
            <Send className="w-5 h-5" />
            টেলিগ্রাম সাপোর্ট
          </a>
        </div>
      </div>
    </div>
  );
};
