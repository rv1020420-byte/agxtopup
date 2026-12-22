import React, { useState } from 'react';
import { Wallet } from 'lucide-react';
import { ManualPaymentMethod, StoreSettings, UserProfile } from '../types/store';
import { formatBDT, isValidTrxId, toBnDigits } from '../utils/format';
import { PaymentBox } from './PaymentBox';

interface AddMoneyViewProps {
  user: UserProfile;
  settings: StoreSettings;
  onSubmitDeposit: (payload: {
    amount: number;
    method: ManualPaymentMethod;
    trxId: string;
  }) => Promise<void>;
}

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000, 2000];

export const AddMoneyView: React.FC<AddMoneyViewProps> = ({
  user,
  settings,
  onSubmitDeposit,
}) => {
  const [amountInput, setAmountInput] = useState('500');
  const [method, setMethod] = useState<ManualPaymentMethod>('bkash');
  const [trxId, setTrxId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const numericAmount = Number(amountInput.replace(/\D/g, '')) || 0;

  const handleSubmit = async () => {
    setError('');
    if (numericAmount < settings.minDeposit || numericAmount > settings.maxDeposit) {
      setError(
        `পরিমাণ ${formatBDT(settings.minDeposit)} থেকে ${formatBDT(settings.maxDeposit)}-এর মধ্যে হতে হবে।`
      );
      return;
    }
    if (!isValidTrxId(trxId)) {
      setError('সঠিক TrxID দিন (শুধু বড় হাতের ইংরেজি অক্ষর ও সংখ্যা, ৮–১৪ অক্ষর)।');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitDeposit({
        amount: numericAmount,
        method,
        trxId: trxId.trim().toUpperCase(),
      });
      setTrxId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অ্যাড মানি জমা দিতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Current Balance Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0a4d0a] to-[#126d12] p-5 text-white shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs text-white/80">বর্তমান ওয়ালেট ব্যালেন্স</p>
          <p className="mt-1 font-tabular text-3xl font-bold">{formatBDT(user.balance)}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
          <Wallet className="w-6 h-6 text-[#f5b400]" />
        </div>
      </div>

      {/* Amount Input Card */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div>
          <h1 className="text-lg font-bold text-[#0a4d0a]">ওয়ালেটে টাকা যোগ করুন</h1>
          <p className="mt-0.5 text-xs text-[#4a664a]">
            সর্বনিম্ন {formatBDT(settings.minDeposit)}, সর্বোচ্চ {formatBDT(settings.maxDeposit)}। অ্যাডমিন কনফার্ম করলে ব্যালেন্স যোগ হবে।
          </p>
        </div>

        <div>
          <label htmlFor="deposit-amount" className="block text-sm font-semibold text-[#112411] mb-1.5">
            পরিমাণ (টাকা)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#0a4d0a]">
              ৳
            </span>
            <input
              id="deposit-amount"
              type="tel"
              inputMode="numeric"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value.replace(/\D/g, '').slice(0, 5));
                setError('');
              }}
              placeholder="500"
              className="w-full min-h-[50px] rounded-xl border border-[#c4d8c4] bg-white pl-9 pr-4 font-mono font-tabular text-lg font-bold text-[#112411] outline-none focus:border-[#0a4d0a]"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => {
                setAmountInput(String(amt));
                setError('');
              }}
              className={`min-h-[42px] rounded-xl border text-sm font-bold font-tabular transition ${
                numericAmount === amt
                  ? 'border-[#0a4d0a] bg-[#0a4d0a] text-white'
                  : 'border-[#d4e3d4] bg-[#f7faf7] text-[#112411] hover:border-[#0a4d0a]'
              }`}
            >
              ৳{toBnDigits(amt)}
            </button>
          ))}
        </div>
      </section>

      {/* Payment Box */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <PaymentBox
          method={method}
          onMethodChange={setMethod}
          trxId={trxId}
          onTrxIdChange={(val) => {
            setTrxId(val);
            setError('');
          }}
          amount={numericAmount}
          settings={settings}
        />

        {error && (
          <p className="rounded-xl bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#b91c1c]">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full min-h-[50px] rounded-xl bg-[#0a4d0a] px-5 py-3 text-base font-bold text-white shadow hover:bg-[#0f680f] active:scale-[0.98] transition disabled:opacity-60"
        >
          {submitting ? 'জমা হচ্ছে...' : 'পেমেন্ট জমা দিন'}
        </button>
      </section>
    </div>
  );
};
