import React, { useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, Wallet } from 'lucide-react';
import {
  ManualPaymentMethod,
  PaymentMethod,
  Product,
  StoreSettings,
  UserProfile,
} from '../types/store';
import {
  formatBDT,
  isValidBdPhone,
  isValidPlayerUid,
  isValidTrxId,
  toBnDigits,
} from '../utils/format';
import { PaymentBox } from './PaymentBox';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailViewProps {
  product: Product;
  initialPackageId?: string;
  user: UserProfile;
  settings: StoreSettings;
  onBack: () => void;
  onPlaceOrder: (payload: {
    product: Product;
    packageId: string;
    qty: number;
    paymentMethod: PaymentMethod;
    playerUid?: string;
    phoneNumber?: string;
    trxId?: string;
  }) => Promise<void>;
  onGoAddMoney: () => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  initialPackageId,
  user,
  settings,
  onBack,
  onPlaceOrder,
  onGoAddMoney,
}) => {
  const firstAvailable = useMemo(
    () => product.packages.find((p) => !p.stockOut)?.id || '',
    [product.packages]
  );

  const [selectedPkgId, setSelectedPkgId] = useState<string>(() => {
    if (initialPackageId) {
      const target = product.packages.find((p) => p.id === initialPackageId && !p.stockOut);
      if (target) return target.id;
    }
    return firstAvailable;
  });

  const [playerUid, setPlayerUid] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [qty, setQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [manualMethod, setManualMethod] = useState<ManualPaymentMethod>('bkash');
  const [trxId, setTrxId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPkg = product.packages.find((p) => p.id === selectedPkgId) || null;
  const effectiveQty = product.hasQty ? qty : 1;
  const totalPrice = selectedPkg ? selectedPkg.price * effectiveQty : 0;
  const walletEnough = selectedPkg ? user.balance >= totalPrice : false;

  const handleSelectMethod = (method: PaymentMethod) => {
    if (method === 'wallet' && !walletEnough) return;
    setPaymentMethod(method);
    if (method === 'bkash' || method === 'nagad') {
      setManualMethod(method);
    }
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    if (!selectedPkg || selectedPkg.stockOut) {
      setError('অনুগ্রহ করে একটি উপলব্ধ প্যাকেজ নির্বাচন করুন।');
      return;
    }

    if (product.inputType === 'uid' && !isValidPlayerUid(playerUid)) {
      setError('সঠিক Player UID দিন (৮ থেকে ১২টি ইংরেজি সংখ্যা)।');
      return;
    }

    if (product.inputType === 'phone' && !isValidBdPhone(phoneNumber)) {
      setError('সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।');
      return;
    }

    if (paymentMethod === 'wallet' && !walletEnough) {
      setError('ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। অ্যাড মানি করুন অথবা বিকাশ/নগদ বাছুন।');
      return;
    }

    const activeMethod: PaymentMethod = paymentMethod === 'wallet' ? 'wallet' : manualMethod;
    if (activeMethod !== 'wallet' && !isValidTrxId(trxId)) {
      setError('সঠিক TrxID দিন (শুধু বড় হাতের ইংরেজি অক্ষর ও সংখ্যা, ৮–১৪ অক্ষর)।');
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        product,
        packageId: selectedPkg.id,
        qty: effectiveQty,
        paymentMethod: activeMethod,
        playerUid: product.inputType === 'uid' ? playerUid.trim() : undefined,
        phoneNumber: product.inputType === 'phone' ? phoneNumber.trim() : undefined,
        trxId: activeMethod === 'wallet' ? undefined : trxId.trim().toUpperCase(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার জমা দিতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Back + Product Header */}
      <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef4ee] text-[#0a4d0a] hover:bg-[#dff0df] transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <ProductArtwork product={product} className="h-14 w-14 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#158415]">{product.badge}</p>
          <h1 className="text-base sm:text-lg font-bold text-[#112411] truncate">{product.name}</h1>
        </div>
      </div>

      {/* Step 1: Select Package */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm">
        <h2 className="text-base font-bold text-[#0a4d0a] mb-3">ধাপ ১: প্যাকেজ বাছুন</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {product.packages.map((pkg) => {
            const active = selectedPkgId === pkg.id && !pkg.stockOut;
            return (
              <button
                key={pkg.id}
                type="button"
                disabled={pkg.stockOut}
                onClick={() => {
                  setSelectedPkgId(pkg.id);
                  setError('');
                  if (paymentMethod === 'wallet' && user.balance < pkg.price * effectiveQty) {
                    setPaymentMethod('bkash');
                  }
                }}
                className={`min-h-[68px] rounded-2xl border p-3 text-left transition flex flex-col justify-between ${
                  pkg.stockOut
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    : active
                      ? 'bg-[#eef8ee] border-[#0a4d0a] ring-2 ring-[#0a4d0a]/15 text-[#0a4d0a]'
                      : 'bg-[#f8fbf8] border-[#d8e6d8] text-[#112411] hover:border-[#158415]'
                }`}
              >
                <span className="text-sm font-bold leading-snug">{pkg.name}</span>
                <div className="mt-1.5 flex items-baseline gap-1.5 font-tabular">
                  {pkg.stockOut ? (
                    <span className="text-xs font-bold text-[#dc2626]">STOCK OUT</span>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-[#0a4d0a]">
                        {formatBDT(pkg.price)}
                      </span>
                      {pkg.oldPrice && pkg.oldPrice > pkg.price && (
                        <span className="text-xs text-[#7a907a] line-through">
                          {formatBDT(pkg.oldPrice)}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Account Info & Qty */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#0a4d0a]">ধাপ ২: অ্যাকাউন্ট তথ্য</h2>

        {product.inputType === 'uid' && (
          <div>
            <label htmlFor="player-uid" className="block text-sm font-semibold text-[#112411] mb-1.5">
              ফ্রি ফায়ার Player UID (৮–১২ সংখ্যা)
            </label>
            <input
              id="player-uid"
              type="tel"
              inputMode="numeric"
              placeholder="যেমন: 1234567890"
              value={playerUid}
              onChange={(e) => {
                setPlayerUid(e.target.value.replace(/\D/g, '').slice(0, 12));
                setError('');
              }}
              className="w-full min-h-[48px] rounded-xl border border-[#c4d8c4] bg-white px-4 font-mono text-base font-semibold tracking-wider text-[#112411] outline-none focus:border-[#0a4d0a]"
            />
          </div>
        )}

        {product.inputType === 'phone' && (
          <div>
            <label htmlFor="phone-input" className="block text-sm font-semibold text-[#112411] mb-1.5">
              মোবাইল নম্বর (01XXXXXXXXX)
            </label>
            <input
              id="phone-input"
              type="tel"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              value={phoneNumber}
              onChange={(e) => {
                setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 11));
                setError('');
              }}
              className="w-full min-h-[48px] rounded-xl border border-[#c4d8c4] bg-white px-4 font-mono text-base font-semibold tracking-wider text-[#112411] outline-none focus:border-[#0a4d0a]"
            />
          </div>
        )}

        {product.inputType === 'none' && (
          <p className="rounded-xl bg-[#f7faf7] border border-[#dce8dc] px-4 py-3 text-sm text-[#2d4a2d]">
            এই প্রোডাক্টে কোনো Player UID লাগবে না। অ্যাডমিন অর্ডার কনফার্ম করলে{' '}
            <strong>"আমার অর্ডার"</strong> পেজে রিডিম কোড পেয়ে যাবেন।
          </p>
        )}

        {product.hasQty && (
          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-sm font-semibold text-[#112411]">পরিমাণ (Quantity)</p>
              <p className="text-xs text-[#4a664a]">সর্বনিম্ন ১, সর্বোচ্চ ১০টি</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-[#eef4ee] p-1">
              <button
                type="button"
                aria-label="পরিমাণ কমান"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0a4d0a] shadow-xs disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-9 text-center font-tabular text-base font-bold text-[#112411]">
                {toBnDigits(qty)}
              </span>
              <button
                type="button"
                aria-label="পরিমাণ বাড়ান"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                disabled={qty >= 10}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0a4d0a] shadow-xs disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Payment Method */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#0a4d0a]">ধাপ ৩: পেমেন্ট পদ্ধতি</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!walletEnough}
            onClick={() => handleSelectMethod('wallet')}
            className={`min-h-[60px] rounded-2xl border p-3.5 text-left transition flex items-center justify-between gap-2 ${
              paymentMethod === 'wallet' && walletEnough
                ? 'border-[#0a4d0a] bg-[#eef8ee] ring-2 ring-[#0a4d0a]/15'
                : !walletEnough
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-[#d8e6d8] bg-[#f8fbf8] hover:border-[#158415]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Wallet className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">ওয়ালেট থেকে পেমেন্ট</p>
                <p className="text-xs font-tabular">
                  ব্যালেন্স: {formatBDT(user.balance)}
                  {!walletEnough && selectedPkg ? ' (পর্যাপ্ত নয়)' : ''}
                </p>
              </div>
            </div>
            {!walletEnough && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  onGoAddMoney();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    onGoAddMoney();
                  }
                }}
                className="shrink-0 rounded-lg bg-[#0a4d0a] px-2.5 py-1 text-xs font-semibold text-white"
              >
                + যোগ
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectMethod(manualMethod)}
            className={`min-h-[60px] rounded-2xl border p-3.5 text-left transition flex items-center gap-2.5 ${
              paymentMethod !== 'wallet'
                ? 'border-[#0a4d0a] bg-[#eef8ee] ring-2 ring-[#0a4d0a]/15'
                : 'border-[#d8e6d8] bg-[#f8fbf8] hover:border-[#158415]'
            }`}
          >
            <div>
              <p className="text-sm font-bold text-[#112411]">বিকাশ / নগদ পেমেন্ট</p>
              <p className="text-xs text-[#4a664a]">TrxID দিয়ে ম্যানুয়াল অর্ডার</p>
            </div>
          </button>
        </div>

        {paymentMethod !== 'wallet' && selectedPkg && (
          <PaymentBox
            method={manualMethod}
            onMethodChange={(m) => {
              setManualMethod(m);
              setPaymentMethod(m);
            }}
            trxId={trxId}
            onTrxIdChange={(val) => {
              setTrxId(val);
              setError('');
            }}
            amount={totalPrice}
            settings={settings}
          />
        )}
      </section>

      {/* Terms */}
      {product.terms.length > 0 && (
        <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#0a4d0a] mb-2">নিয়মকানুন (Terms)</h3>
          <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-[#2d4a2d] leading-relaxed">
            {product.terms.map((term, i) => (
              <li key={i}>{term}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Total & Order CTA */}
      <div className="rounded-3xl bg-white p-4 sm:p-5 shadow-md border border-[#d4e5d4] space-y-3">
        {error && (
          <p className="rounded-xl bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#b91c1c]">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[#4a664a]">মোট দাম</p>
            <p className="font-tabular text-2xl font-bold text-[#0a4d0a]">
              {formatBDT(totalPrice)}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting || !selectedPkg || selectedPkg.stockOut}
            onClick={handleSubmit}
            className="min-h-[50px] rounded-xl bg-[#0a4d0a] px-7 py-3 text-base font-bold text-white shadow hover:bg-[#0f680f] active:scale-[0.98] transition disabled:opacity-50"
          >
            {submitting ? 'জমা হচ্ছে...' : 'অর্ডার করুন'}
          </button>
        </div>
      </div>
    </div>
  );
};
