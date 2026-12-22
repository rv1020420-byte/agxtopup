import React from 'react';
import { Plus, Wallet } from 'lucide-react';
import { DepositRecord, UserProfile } from '../types/store';
import { formatBDT, formatDateTimeBn } from '../utils/format';

interface WalletViewProps {
  user: UserProfile;
  deposits: DepositRecord[];
  onGoAddMoney: () => void;
}

const STATUS_META = {
  pending: { label: 'Pending', cls: 'bg-[#fef3c7] text-[#92400e]' },
  complete: { label: 'সফল', cls: 'bg-[#dff0df] text-[#0a4d0a]' },
  cancel: { label: 'বাতিল', cls: 'bg-[#fee2e2] text-[#b91c1c]' },
} as const;

export const WalletView: React.FC<WalletViewProps> = ({ user, deposits, onGoAddMoney }) => {
  return (
    <div className="space-y-5 pb-6">
      <section className="rounded-3xl bg-gradient-to-br from-[#0a4d0a] via-[#0e630e] to-[#063006] p-6 text-white shadow-md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/80">মোট ওয়ালেট ব্যালেন্স</p>
            <p className="mt-1 font-tabular text-4xl font-bold tracking-tight">
              {formatBDT(user.balance)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Wallet className="w-6 h-6 text-[#f5b400]" />
          </div>
        </div>
        <p className="mt-3 text-xs text-white/75 leading-relaxed">
          ব্যালেন্স শুধুমাত্র অ্যাডমিন ডিপোজিট কনফার্ম করলে যোগ হয়। ওয়ালেট দিয়ে যেকোনো অর্ডারে দ্রুত পেমেন্ট করুন।
        </p>
        <button
          type="button"
          onClick={onGoAddMoney}
          className="mt-4 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#f5b400] px-5 py-2.5 text-sm font-bold text-[#112411] hover:bg-[#ffca2c] active:scale-[0.98] transition"
        >
          <Plus className="w-4 h-4" />
          টাকা যোগ করুন (Add Money)
        </button>
      </section>

      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm">
        <h2 className="text-base sm:text-lg font-bold text-[#112411] mb-3">ডিপোজিটের ইতিহাস</h2>
        {deposits.length === 0 ? (
          <div className="rounded-2xl bg-[#f7faf7] border border-dashed border-[#c7dcc7] px-4 py-8 text-center text-sm text-[#4a664a]">
            এখনো কোনো ডিপোজিট অনুরোধ নেই।
          </div>
        ) : (
          <div className="divide-y divide-[#eaf1ea]">
            {deposits.map((dep) => {
              const meta = STATUS_META[dep.status];
              return (
                <div key={dep.id} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#112411]">
                      {dep.method === 'bkash' ? 'বিকাশ (পেমেন্ট)' : 'নগদ (সেন্ড মানি)'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-[#4a664a] truncate">
                      TrxID: {dep.trxId}
                    </p>
                    <p className="mt-0.5 text-xs text-[#698069]">
                      {formatDateTimeBn(dep.createdAt)}
                    </p>
                    {dep.status === 'cancel' && dep.rejectReason && (
                      <p className="mt-1 text-xs text-[#b91c1c]">কারণ: {dep.rejectReason}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-tabular text-base font-bold text-[#0a4d0a]">
                      {formatBDT(dep.amount)}
                    </p>
                    <span
                      className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold ${meta.cls}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
