import React, { useState } from 'react';
import { Check, Copy, ShoppingBag, Ticket } from 'lucide-react';
import { OrderRecord } from '../types/store';
import { formatBDT, formatDateTimeBn, toBnDigits } from '../utils/format';

interface OrdersViewProps {
  orders: OrderRecord[];
  onGoHome: () => void;
}

const STATUS_STYLE = {
  pending: { label: 'Pending', cls: 'bg-[#fef3c7] text-[#92400e]' },
  complete: { label: 'complete', cls: 'bg-[#dff0df] text-[#0a4d0a]' },
  cancel: { label: 'cancel', cls: 'bg-[#fee2e2] text-[#b91c1c]' },
} as const;

export const OrdersView: React.FC<OrdersViewProps> = ({ orders, onGoHome }) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-bold text-[#0a4d0a]">আমার অর্ডার</h1>
        <span className="text-xs text-[#4a664a] font-tabular">
          মোট {toBnDigits(orders.length)}টি
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef4ee] text-[#0a4d0a]">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-[#112411]">এখনো কোনো অর্ডার করেননি</h2>
          <p className="mt-1 text-sm text-[#4a664a]">
            আপনার পছন্দের ফ্রি ফায়ার প্যাকেজ বাছাই করে প্রথম অর্ডার করুন।
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-5 min-h-[46px] rounded-xl bg-[#0a4d0a] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0f680f] transition"
          >
            হোম পেজে যান
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const st = STATUS_STYLE[order.status];
            const methodLabel =
              order.paymentMethod === 'wallet'
                ? 'ওয়ালেট'
                : order.paymentMethod === 'bkash'
                  ? 'বিকাশ (পেমেন্ট)'
                  : 'নগদ (সেন্ড মানি)';
            return (
              <article key={order.id} className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#158415]">{order.productName}</p>
                    <h3 className="text-base font-bold text-[#112411] leading-snug">
                      {order.packageName}
                      {order.qty > 1 ? ` × ${toBnDigits(order.qty)}` : ''}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-2xl bg-[#f7faf7] p-3 text-xs sm:text-sm">
                  {order.playerUid && (
                    <div>
                      <span className="text-[#5d755d]">Player UID: </span>
                      <span className="font-mono font-semibold text-[#112411]">
                        {order.playerUid}
                      </span>
                    </div>
                  )}
                  {order.phoneNumber && (
                    <div>
                      <span className="text-[#5d755d]">ফোন: </span>
                      <span className="font-mono font-semibold text-[#112411]">
                        {order.phoneNumber}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-[#5d755d]">পদ্ধতি: </span>
                    <span className="font-semibold text-[#112411]">{methodLabel}</span>
                  </div>
                  <div>
                    <span className="text-[#5d755d]">দাম: </span>
                    <span className="font-tabular font-bold text-[#0a4d0a]">
                      {formatBDT(order.totalPrice)}
                    </span>
                  </div>
                  {order.trxId && (
                    <div className="col-span-2">
                      <span className="text-[#5d755d]">TrxID: </span>
                      <span className="font-mono font-semibold text-[#112411]">{order.trxId}</span>
                    </div>
                  )}
                  <div className="col-span-2 text-xs text-[#698069]">
                    সময়: {formatDateTimeBn(order.createdAt)} · আইডি: {order.id}
                  </div>
                </div>

                {order.status === 'pending' && (
                  <p className="text-xs text-[#92400e]">
                    অর্ডার পেন্ডিং আছে — অ্যাডমিন কনফার্ম করলে ডেলিভারি হবে।
                  </p>
                )}

                {order.status === 'cancel' && order.rejectReason && (
                  <p className="text-xs text-[#b91c1c]">
                    বাতিলের কারণ: {order.rejectReason}
                    {order.paymentMethod === 'wallet' ? ' (টাকা ওয়ালেটে ফেরত দেওয়া হয়েছে)' : ''}
                  </p>
                )}

                {order.status === 'complete' &&
                  order.redeemCodes &&
                  order.redeemCodes.length > 0 && (
                    <div className="rounded-2xl bg-[#eef8ee] border border-[#b9deb9] p-3.5 space-y-2">
                      <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0a4d0a]">
                        <Ticket className="w-4 h-4" />
                        রিডিম কোড
                      </p>
                      <div className="space-y-2">
                        {order.redeemCodes.map((code) => (
                          <div
                            key={code}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#cfe5cf] px-3 py-2"
                          >
                            <code className="font-mono text-sm font-bold text-[#112411] break-all">
                              {code}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(code)}
                              className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#0a4d0a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f680f] transition whitespace-nowrap"
                            >
                              {copiedCode === code ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  কপি হয়েছে
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  কপি
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
