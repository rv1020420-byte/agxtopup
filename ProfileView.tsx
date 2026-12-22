import React from 'react';
import { Headphones, LogOut, Shield, Wallet } from 'lucide-react';
import { UserProfile } from '../types/store';
import { formatBDT } from '../utils/format';
import { isLiveFirebase } from '../services/storeService';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  user: UserProfile;
  isAdmin: boolean;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onGoWallet: () => void;
  onLogout: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  isAdmin,
  onOpenSupport,
  onOpenAdmin,
  onGoWallet,
  onLogout,
}) => {
  const initial = (user.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-4 pb-6">
      {/* User Card */}
      <section className="rounded-3xl bg-white p-6 shadow-sm text-center">
        {user.photo ? (
          <img
            src={user.photo}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="mx-auto h-20 w-20 rounded-full object-cover border-4 border-[#dff0df] shadow-sm"
          />
        ) : (
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#0a4d0a] text-3xl font-bold text-[#f5b400] border-4 border-[#dff0df]">
            {initial}
          </div>
        )}
        <h1 className="mt-3 text-xl font-bold text-[#112411]">{user.name}</h1>
        <p className="mt-0.5 text-sm text-[#4a664a] break-all">{user.email}</p>

        <button
          type="button"
          onClick={onGoWallet}
          className="mt-5 w-full rounded-2xl bg-[#eef8ee] border border-[#cfe5cf] px-4 py-3.5 flex items-center justify-between hover:bg-[#e1f3e1] transition"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a4d0a]">
            <Wallet className="w-5 h-5" />
            ওয়ালেট ব্যালেন্স
          </span>
          <span className="font-tabular text-xl font-bold text-[#0a4d0a]">
            {formatBDT(user.balance)}
          </span>
        </button>
      </section>

      {/* Actions */}
      <section className="rounded-3xl bg-white p-4 shadow-sm space-y-2.5">
        <button
          type="button"
          onClick={onOpenSupport}
          className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#0a4d0a] px-4 py-3 text-sm font-bold text-white hover:bg-[#0f680f] transition"
        >
          <Headphones className="w-4 h-4" />
          সাপোর্ট (WhatsApp / Telegram)
        </button>

        <PWAInstallButton />

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#18181b] px-4 py-3 text-sm font-bold text-[#fb923c] hover:bg-[#27272a] transition"
          >
            <Shield className="w-4 h-4" />
            অ্যাডমিন প্যানেল
          </button>
        )}

        {!isLiveFirebase() && isAdmin && (
          <p className="text-center text-xs text-[#698069] px-2">
            প্রিভিউ মোডে সব ফিচার যাচাইয়ের জন্য অ্যাডমিন প্যানেল চালু আছে। Firebase কনফিগ বসালে শুধু ADMIN_EMAILS-এর ইমেইলই ঢুকতে পারবে।
          </p>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm font-bold text-[#dc2626] hover:bg-[#fee2e2] transition"
        >
          <LogOut className="w-4 h-4" />
          লগআউট করুন
        </button>
      </section>
    </div>
  );
};
