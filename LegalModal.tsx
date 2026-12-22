import React from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCS } from '../data/defaultData';
import { LegalDocKey } from '../types/store';

interface LegalModalProps {
  docKey: LegalDocKey | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ docKey, onClose }) => {
  if (!docKey) return null;
  const doc = LEGAL_DOCS[docKey];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e0ebe0] px-5 py-4">
          <h3 className="text-lg font-bold text-[#0a4d0a]">{doc.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#4a664a] hover:bg-[#eef4ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 space-y-3 text-sm leading-relaxed text-[#243d24]">
          {doc.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="border-t border-[#e0ebe0] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#0a4d0a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f680f] transition"
          >
            বুঝেছি
          </button>
        </div>
      </div>
    </div>
  );
};
