import React, { useState } from 'react';
import { ShieldCheck, Zap, Headphones } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { GENERATED_MEDIA } from '../data/defaultData';
import { isLiveFirebase } from '../services/storeService';

interface LoginViewProps {
  onLogin: () => Promise<void>;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[#eef4ee]">
      {/* Visual side */}
      <div className="relative h-64 sm:h-72 lg:h-auto lg:flex-1 overflow-hidden bg-[#0a4d0a]">
        <img
          src={GENERATED_MEDIA.heroTopup}
          alt="AGXTOPUP ফ্রি ফায়ার টপ-আপ ব্যানার"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#063006]/95 via-[#063006]/45 to-transparent lg:bg-gradient-to-r lg:from-[#063006]/80 lg:to-[#063006]/25" />
        <div className="absolute bottom-6 left-6 right-6 lg:bottom-12 lg:left-12 text-white">
          <BrandLogo size="lg" tone="dark" />
          <h1 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-balance">
            দ্রুত ও বিশ্বস্ত ফ্রি ফায়ার টপ-আপ স্টোর
          </h1>
          <p className="mt-2 max-w-md text-sm sm:text-base text-white/85 leading-relaxed">
            ডায়মন্ড, উইকলি ও মান্থলি মেম্বারশিপ, লেভেল আপ প্যাকেজ ও ইউনিপিন ভাউচার এক জায়গায়।
          </p>
        </div>
      </div>

      {/* Login action panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-8 shadow-xl shadow-[#0a4d0a]/10">
          <div className="flex justify-center mb-5 lg:hidden">
            <BrandLogo size="md" />
          </div>

          <h2 className="text-center text-2xl font-bold text-[#0a4d0a]">অ্যাকাউন্টে প্রবেশ করুন</h2>
          <p className="mt-2 text-center text-sm text-[#4a664a]">
            নিরাপদ অর্ডার, ওয়ালেট ব্যালেন্স ও অর্ডার ইতিহাস দেখতে Google দিয়ে লগইন করুন।
          </p>

          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="mt-6 flex w-full min-h-[52px] items-center justify-center gap-3 rounded-xl border border-[#c8dac8] bg-white px-5 py-3 text-base font-semibold text-[#112411] shadow-sm hover:bg-[#f7faf7] active:scale-[0.98] transition disabled:opacity-60"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {loading ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন'}
          </button>

          {error && (
            <p className="mt-3 rounded-xl bg-[#fef2f2] px-3.5 py-2.5 text-center text-xs font-medium text-[#dc2626]">
              {error}
            </p>
          )}

          {!isLiveFirebase() && (
            <p className="mt-4 rounded-xl bg-[#fffbeb] border border-[#fde68a] px-3.5 py-2.5 text-center text-xs text-[#92400e] leading-relaxed">
              Firebase কনফিগ এখনো ফাঁকা রাখা হয়েছে — আপাতত লোকাল প্রিভিউ মোডে চালু আছে। কনফিগ বসালে আসল Google সাইন-ইন ও Firestore স্বয়ংক্রিয়ভাবে চালু হবে।
            </p>
          )}

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#e5eee5] pt-5 text-center text-xs text-[#3b573b]">
            <div className="flex flex-col items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#f5b400]" />
              <span>দ্রুত ডেলিভারি</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#158415]" />
              <span>নিরাপদ পেমেন্ট</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Headphones className="w-4 h-4 text-[#0a4d0a]" />
              <span>লাইভ সাপোর্ট</span>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#5d755d]">
            এই সাইট শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।
          </p>
        </div>
      </div>
    </div>
  );
};
