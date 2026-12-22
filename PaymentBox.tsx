import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Info } from 'lucide-react';
import { ManualPaymentMethod, StoreSettings } from '../types/store';
import { formatBDT, isValidTrxId } from '../utils/format';

interface PaymentBoxProps {
  method: ManualPaymentMethod;
  onMethodChange: (method: ManualPaymentMethod) => void;
  trxId: string;
  onTrxIdChange: (value: string) => void;
  amount: number;
  settings: StoreSettings;
  error?: string;
}

export const PaymentBox: React.FC<PaymentBoxProps> = ({
  method,
  onMethodChange,
  trxId,
  onTrxIdChange,
  amount,
  settings,
  error,
}) => {
  const [copied, setCopied] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const number = method === 'bkash' ? settings.bkashNumber : settings.nagadNumber;
  const actionLabel = method === 'bkash' ? 'পেমেন্ট' : 'সেন্ড মানি';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleTrxInput = (raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
    onTrxIdChange(cleaned);
  };

  const trxValid = trxId.length > 0 && isValidTrxId(trxId);

  return (
    <div className="space-y-4">
      {/* Method Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#eef4ee] p-1.5">
        <button
          type="button"
          onClick={() => onMethodChange('bkash')}
          className={`min-h-[44px] rounded-xl px-3 py-2 text-sm font-semibold transition whitespace-nowrap ${
            method === 'bkash'
              ? 'bg-[#d61f69] text-white shadow-sm'
              : 'text-[#2b422b] hover:bg-white/70'
          }`}
        >
          বিকাশ — পেমেন্ট
        </button>
        <button
          type="button"
          onClick={() => onMethodChange('nagad')}
          className={`min-h-[44px] rounded-xl px-3 py-2 text-sm font-semibold transition whitespace-nowrap ${
            method === 'nagad'
              ? 'bg-[#ea580c] text-white shadow-sm'
              : 'text-[#2b422b] hover:bg-white/70'
          }`}
        >
          নগদ — সেন্ড মানি
        </button>
      </div>

      {/* Instructions & Number */}
      <div className="rounded-2xl bg-[#f7faf7] border border-[#cfe0cf] p-4 space-y-3">
        <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#1e3a1e] leading-relaxed">
          <li>
            {method === 'bkash' ? 'বিকাশ' : 'নগদ'} অ্যাপে{' '}
            <strong className="text-[#0a4d0a]">"{actionLabel}"</strong> অপশনে যান।
          </li>
          <li>
            নিচের নম্বরে নির্ধারিত টাকা{' '}
            <strong className="font-tabular text-[#0a4d0a]">{formatBDT(amount)}</strong> পাঠান।
          </li>
          <li>পেমেন্ট সফল হলে প্রাপ্ত TrxID নিচের ঘরে বসান।</li>
        </ol>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#cfe0cf] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#4a664a]">
              {method === 'bkash' ? 'বিকাশ পেমেন্ট নম্বর' : 'নগদ সেন্ড মানি নম্বর'}
            </p>
            <p className="font-mono font-tabular text-xl font-bold text-[#0a4d0a] tracking-wide truncate">
              {number}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0a4d0a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f680f] active:scale-95 transition whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'কপি হয়েছে' : 'কপি'}
          </button>
        </div>

        <p className="text-xs font-medium text-[#b91c1c]">
          সতর্কতা: মোবাইল রিচার্জ বা ভুল অপশনে টাকা পাঠালে গ্রহণযোগ্য হবে না।
        </p>

        {/* Accordion Guide */}
        <div className="border-t border-[#d8e6d8] pt-2">
          <button
            type="button"
            onClick={() => setGuideOpen((o) => !o)}
            className="flex w-full min-h-[40px] items-center justify-between text-left text-sm font-semibold text-[#0a4d0a]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Info className="w-4 h-4 shrink-0" />
              {method === 'bkash'
                ? 'বিকাশ অ্যাপে পেমেন্ট কোথায়?'
                : 'নগদ অ্যাপে সেন্ড মানি কোথায়?'}
            </span>
            {guideOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {guideOpen && (
            <div className="mt-2 rounded-xl bg-white p-3 text-xs leading-relaxed text-[#2d4a2d] space-y-1.5">
              {method === 'bkash' ? (
                <>
                  <p>১. বিকাশ অ্যাপ খুলে হোম স্ক্রিনে <strong>"Make Payment / পেমেন্ট"</strong> আইকনে ট্যাপ করুন।</p>
                  <p>২. নম্বর <strong>{settings.bkashNumber}</strong> লিখে পরের ধাপে যান।</p>
                  <p>৩. ঠিক <strong>{formatBDT(amount)}</strong> টাকা লিখে পিন দিয়ে সম্পন্ন করুন।</p>
                  <p>৪. কনফার্মেশন পেজের <strong>TrxID</strong> কপি করে নিচের ঘরে বসান।</p>
                </>
              ) : (
                <>
                  <p>১. নগদ অ্যাপ খুলে <strong>"Send Money / সেন্ড মানি"</strong> অপশনে ট্যাপ করুন।</p>
                  <p>২. নম্বর <strong>{settings.nagadNumber}</strong> লিখে পরের ধাপে যান।</p>
                  <p>৩. ঠিক <strong>{formatBDT(amount)}</strong> টাকা লিখে পিন দিয়ে সম্পন্ন করুন।</p>
                  <p>৪. কনফার্মেশন মেসেজের <strong>TrxID</strong> নিচের ঘরে বসান।</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* TrxID Field */}
      <div>
        <label htmlFor="agx-trx-input" className="block text-sm font-semibold text-[#112411] mb-1.5">
          ট্রানজেকশন আইডি (TrxID)
        </label>
        <input
          id="agx-trx-input"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="যেমন: BL74X9K2M1"
          value={trxId}
          onChange={(e) => handleTrxInput(e.target.value)}
          className={`w-full min-h-[48px] rounded-xl border bg-white px-4 font-mono text-base font-semibold tracking-wider text-[#112411] uppercase outline-none transition ${
            error
              ? 'border-[#dc2626] ring-2 ring-[#dc2626]/15'
              : trxValid
                ? 'border-[#158415] ring-2 ring-[#158415]/15'
                : 'border-[#c4d8c4] focus:border-[#0a4d0a]'
          }`}
        />
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className={error ? 'text-[#dc2626] font-medium' : 'text-[#4a664a]'}>
            {error || 'শুধু বড় হাতের ইংরেজি অক্ষর ও সংখ্যা (৮–১৪ অক্ষর)'}
          </span>
          {trxValid && (
            <span className="font-semibold text-[#158415]">সঠিক ফরম্যাট</span>
          )}
        </div>
      </div>
    </div>
  );
};
