import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AgeGateModalProps {
  onConfirm: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({ onConfirm, onLogout }) => {
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!checked) {
      setError('চালিয়ে যেতে অনুগ্রহ করে সম্মতি টিক বক্সে ক্লিক করুন।');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সম্মতি সংরক্ষণে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062406]/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex justify-center mb-4">
          <BrandLogo size="md" />
        </div>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fef2f2] text-[#dc2626]">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h2 className="text-center text-xl font-bold text-[#112411]">১৮+ গুরুত্বপূর্ণ নোটিশ</h2>
        <p className="mt-2.5 text-center text-sm leading-relaxed text-[#2d4a2d]">
          এই সাইট শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য। আপনি সম্মত হলে চালিয়ে যান।
        </p>

        <label className="mt-5 flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[#cfe0cf] bg-[#f7faf7] p-3.5 text-sm text-[#112411]">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => {
              setChecked(e.target.checked);
              if (e.target.checked) setError('');
            }}
            className="mt-0.5 h-5 w-5 rounded accent-[#0a4d0a] shrink-0"
          />
          <span>আমার বয়স ১৮ বছর বা তার বেশি এবং আমি এই শর্তে সম্মত আছি।</span>
        </label>

        {error && (
          <p className="mt-2.5 text-xs font-medium text-[#dc2626]">{error}</p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          disabled={!checked || submitting}
          className={`mt-5 w-full min-h-[48px] rounded-xl px-5 py-3 text-sm font-semibold text-white transition ${
            checked && !submitting
              ? 'bg-[#0a4d0a] hover:bg-[#0f680f] active:scale-[0.98]'
              : 'bg-slate-300 cursor-not-allowed text-slate-600'
          }`}
        >
          {submitting ? 'সংরক্ষণ হচ্ছে...' : 'সম্মত আছি'}
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="mt-2.5 w-full min-h-[44px] rounded-xl px-4 py-2 text-xs font-medium text-[#4a664a] hover:bg-[#eef4ee] transition"
        >
          লগআউট করুন
        </button>
      </div>
    </div>
  );
};
