import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  MessageCircle,
  RefreshCw,
  Send,
  X,
  Zap,
} from 'lucide-react';
import { DEFAULT_SLIDES } from '../data/defaultData';
import {
  LegalDocKey,
  PackageItem,
  Product,
  RecentOrderRecord,
  StoreSettings,
} from '../types/store';
import {
  calcDiscountPercent,
  formatBDT,
  formatRelativeTimeBn,
  getFlashSaleRemaining,
} from '../utils/format';
import { ProductArtwork } from './ProductArtwork';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  products: Product[];
  settings: StoreSettings;
  recentOrders: RecentOrderRecord[];
  onRefreshRecent: () => Promise<void>;
  onSelectProduct: (product: Product, preselectPkgId?: string) => void;
  onGoAddMoney: () => void;
  onOpenLegal: (key: LegalDocKey) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  settings,
  recentOrders,
  onRefreshRecent,
  onSelectProduct,
  onGoAddMoney,
  onOpenLegal,
}) => {
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [countdown, setCountdown] = useState(() => getFlashSaleRemaining());
  const [refreshingRecent, setRefreshingRecent] = useState(false);

  const slides = useMemo(() => {
    const customUrls = (settings.bannerUrls || []).map((u) => u.trim()).filter(Boolean).slice(0, 8);
    if (customUrls.length > 0) {
      return customUrls.map((url, idx) => ({
        id: `custom-${idx}`,
        imageUrl: url,
        title: '',
        subtitle: '',
        ctaLabel: '',
        targetProductId: undefined,
      }));
    }
    return DEFAULT_SLIDES;
  }, [settings.bannerUrls]);

  // Auto-rotate banner every 4s
  useEffect(() => {
    if (slides.length <= 1) return;
    const t = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(t);
  }, [slides.length]);

  useEffect(() => {
    if (slideIdx >= slides.length) setSlideIdx(0);
  }, [slides.length, slideIdx]);

  // 6-hour rolling countdown timer
  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown(getFlashSaleRemaining());
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  // Auto refresh recent orders every 20s
  useEffect(() => {
    const t = window.setInterval(() => {
      void onRefreshRecent();
    }, 20000);
    return () => window.clearInterval(t);
  }, [onRefreshRecent]);

  const flashItems = useMemo(() => {
    const list: Array<{ product: Product; pkg: PackageItem; discount: number }> = [];
    for (const product of products) {
      for (const pkg of product.packages) {
        if (pkg.oldPrice && pkg.oldPrice > pkg.price && !pkg.stockOut) {
          list.push({
            product,
            pkg,
            discount: calcDiscountPercent(pkg.price, pkg.oldPrice),
          });
        }
      }
    }
    return list;
  }, [products]);

  const specialProducts = useMemo(
    () => products.filter((p) => p.section === 'special'),
    [products]
  );

  const topupProducts = useMemo(
    () => products.filter((p) => p.section === 'topup'),
    [products]
  );

  const waHref = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`;
  const tgHref = settings.telegram.startsWith('http')
    ? settings.telegram
    : `https://t.me/${settings.telegram.replace(/^@/, '')}`;

  const handleManualRefresh = async () => {
    setRefreshingRecent(true);
    try {
      await onRefreshRecent();
    } finally {
      window.setTimeout(() => setRefreshingRecent(false), 350);
    }
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Dismissible Notice Bar */}
      {!noticeDismissed && settings.noticeText && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#0a4d0a] px-3 py-2 text-white shadow-sm overflow-hidden">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f5b400] px-2 py-0.5 text-xs font-bold text-[#112411]">
            <Bell className="w-3.5 h-3.5" />
            নোটিশ
          </span>
          <div className="flex-1 overflow-hidden min-w-0">
            <div className="animate-agx-marquee text-xs sm:text-sm font-medium">
              <span className="pr-10">{settings.noticeText}</span>
              <span className="pr-10" aria-hidden="true">{settings.noticeText}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            aria-label="নোটিশ বন্ধ করুন"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-white/15 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Slider / Banner */}
      <section aria-label="প্রমোশনাল ব্যানার" className="relative overflow-hidden rounded-3xl bg-[#063006] shadow-md">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${slideIdx * 100}%)` }}
        >
          {slides.map((slide) => (
            <div
              key={slide.id}
              className="relative w-full shrink-0 aspect-[16/9] sm:aspect-[21/9] max-h-[300px]"
            >
              <img
                src={slide.imageUrl}
                alt={slide.title || 'AGXTOPUP ব্যানার'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {slide.title && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-r from-[#062b06]/95 via-[#062b06]/65 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-center px-5 sm:px-8 max-w-[82%] sm:max-w-[60%]">
                    <h2 className="text-xl sm:text-3xl font-bold text-white leading-tight text-balance">
                      {slide.title}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-white/85 line-clamp-2 leading-relaxed">
                      {slide.subtitle}
                    </p>
                    {slide.ctaLabel && (
                      <div className="mt-3 sm:mt-4">
                        <button
                          type="button"
                          onClick={() => {
                            if (slide.targetProductId) {
                              const found = products.find((p) => p.id === slide.targetProductId);
                              if (found) onSelectProduct(found);
                            } else {
                              onGoAddMoney();
                            }
                          }}
                          className="min-h-[40px] rounded-xl bg-[#f5b400] px-4 py-2 text-xs sm:text-sm font-bold text-[#112411] shadow hover:bg-[#ffca2c] active:scale-95 transition whitespace-nowrap"
                        >
                          {slide.ctaLabel}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Dots */}
        {slides.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`স্লাইড ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === slideIdx ? 'w-6 bg-[#f5b400]' : 'w-2 bg-white/55 hover:bg-white/85'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Support Quick Buttons + Optional PWA Install */}
      <div className="grid grid-cols-2 gap-3">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#16a34a] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#15803d] active:scale-[0.98] transition whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          হোয়াটসঅ্যাপ
        </a>
        <a
          href={tgHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0284c7] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0369a1] active:scale-[0.98] transition whitespace-nowrap"
        >
          <Send className="w-4 h-4 shrink-0" />
          টেলিগ্রাম
        </a>
      </div>

      {/* Flash Sale (Live) */}
      {flashItems.length > 0 && (
        <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fef2f2] text-[#dc2626]">
                <Zap className="w-4 h-4 fill-[#dc2626]" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#112411]">
                ফ্ল্যাশ সেল (লাইভ)
              </h2>
            </div>
            <div
              className="flex items-center gap-1 font-mono font-tabular text-xs font-bold"
              aria-label="ফ্ল্যাশ সেল কাউন্টডাউন"
            >
              <span className="rounded-lg bg-[#0a4d0a] px-2 py-1 text-white">{countdown.hours}</span>
              <span className="text-[#0a4d0a]">:</span>
              <span className="rounded-lg bg-[#0a4d0a] px-2 py-1 text-white">{countdown.minutes}</span>
              <span className="text-[#0a4d0a]">:</span>
              <span className="rounded-lg bg-[#dc2626] px-2 py-1 text-white">{countdown.seconds}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {flashItems.map(({ product, pkg, discount }) => (
              <button
                key={pkg.id}
                type="button"
                onClick={() => onSelectProduct(product, pkg.id)}
                className="group text-left rounded-2xl bg-[#f7faf7] border border-[#dce8dc] p-3 hover:border-[#0a4d0a] hover:shadow-sm active:scale-[0.98] transition flex flex-col"
              >
                <div className="flex items-center justify-between gap-1 w-full mb-2">
                  <span className="text-xs font-bold text-[#dc2626]">-{discount}% ছাড়</span>
                  <span className="text-xs text-[#4a664a] truncate">{product.name}</span>
                </div>
                <p className="text-sm font-bold text-[#112411] line-clamp-1">{pkg.name}</p>
                <div className="mt-2 flex items-baseline gap-2 font-tabular">
                  <span className="text-base font-bold text-[#0a4d0a]">{formatBDT(pkg.price)}</span>
                  {pkg.oldPrice && (
                    <span className="text-xs text-[#738a73] line-through">
                      {formatBDT(pkg.oldPrice)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SPECIAL OFFER Grid */}
      {specialProducts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-base sm:text-lg font-bold text-[#0a4d0a] tracking-tight">
              SPECIAL OFFER
            </h2>
            <span className="text-xs text-[#4a664a]">বিশেষ মূল্যছাড় ও অফার</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {specialProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onSelectProduct(product)}
                className="group rounded-2xl bg-white p-2.5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition flex flex-col"
              >
                <ProductArtwork product={product} className="w-full aspect-square rounded-xl" />
                <div className="mt-2.5 px-1 pb-1">
                  <p className="text-xs font-medium text-[#158415] truncate">{product.badge}</p>
                  <h3 className="mt-0.5 text-sm font-bold text-[#112411] line-clamp-2 leading-snug">
                    {product.name}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* FREE FIRE TOP-UP Grid */}
      {topupProducts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-base sm:text-lg font-bold text-[#0a4d0a] tracking-tight">
              FREE FIRE TOP-UP
            </h2>
            <span className="text-xs text-[#4a664a]">ডায়মন্ড, মেম্বারশিপ ও ভাউচার</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {topupProducts.map((product) => {
              const allStockOut =
                product.packages.length > 0 && product.packages.every((pkg) => pkg.stockOut);
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="group rounded-2xl bg-white p-2.5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition flex flex-col"
                >
                  <ProductArtwork
                    product={product}
                    className={`w-full aspect-square rounded-xl ${allStockOut ? 'grayscale opacity-80' : ''}`}
                  />
                  <div className="mt-2.5 px-1 pb-1">
                    <p
                      className={`text-xs font-medium truncate ${
                        allStockOut ? 'text-[#dc2626]' : 'text-[#158415]'
                      }`}
                    >
                      {allStockOut ? 'স্টক আউট' : product.badge}
                    </p>
                    <h3 className="mt-0.5 text-sm font-bold text-[#112411] line-clamp-2 leading-snug">
                      {product.name}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Recent Orders */}
      <section className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#112411]">সর্বশেষ অর্ডার (Live)</h2>
            <p className="text-xs text-[#4a664a]">প্রতি ২০ সেকেন্ডে স্বয়ংক্রিয়ভাবে আপডেট হয়</p>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#eef4ee] px-3 py-2 text-xs font-semibold text-[#0a4d0a] hover:bg-[#dff0df] active:scale-95 transition whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshingRecent ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#f7faf7] border border-dashed border-[#c7dcc7] px-4 py-7 text-center text-sm text-[#4a664a]">
            এখনো কোনো সম্পন্ন অর্ডার তালিকাভুক্ত হয়নি। অ্যাডমিন অর্ডার কনফার্ম করলে এখানে দেখা যাবে।
          </div>
        ) : (
          <div className="divide-y divide-[#eaf1ea]">
            {recentOrders.slice(0, 10).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-mono font-bold text-[#0a4d0a]">{item.maskedName}</span>
                    <span className="text-[#94a894]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#5d755d] truncate">
                      {formatRelativeTimeBn(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#2b422b] truncate">
                    {item.productName} — {item.packageName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-tabular text-sm font-bold text-[#112411]">
                    {formatBDT(item.amount)}
                  </p>
                  <p className="text-xs font-semibold text-[#158415]">complete</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contact & Support Box */}
      <section className="rounded-3xl bg-[#0a4d0a] p-5 text-white shadow-sm">
        <h2 className="text-base sm:text-lg font-bold">যোগাযোগ ও সাপোর্ট</h2>
        <div className="mt-2 flex items-center gap-2 text-sm text-white/90">
          <Clock className="w-4 h-4 text-[#f5b400] shrink-0" />
          <span>সাপোর্ট সময়: <strong>{settings.supportHours}</strong></span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#16a34a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#15803d] transition"
          >
            <MessageCircle className="w-4 h-4" />
            হোয়াটসঅ্যাপ
          </a>
          <a
            href={tgHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0369a1] transition"
          >
            <Send className="w-4 h-4" />
            টেলিগ্রাম
          </a>
          {settings.facebook && (
            <a
              href={settings.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 transition"
            >
              Facebook
            </a>
          )}
          {settings.youtube && (
            <a
              href={settings.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25 transition"
            >
              YouTube
            </a>
          )}
        </div>
        <div className="mt-4">
          <PWAInstallButton compact />
        </div>
      </section>

      {/* Footer with 5 Legal Links */}
      <footer className="border-t border-[#d5e3d5] pt-5 pb-2 text-center">
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs font-medium text-[#2d4a2d]">
          {(
            [
              ['about', 'আমাদের সম্পর্কে'],
              ['terms', 'শর্তাবলী'],
              ['privacy', 'গোপনীয়তা নীতি'],
              ['refund', 'রিফান্ড ও রিটার্ন পলিসি'],
              ['delete', 'অ্যাকাউন্ট ডিলিট নীতি'],
            ] as Array<[LegalDocKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onOpenLegal(key)}
              className="hover:text-[#0a4d0a] hover:underline py-1"
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#5d755d]">
          © {new Date().getFullYear()} AGXTOPUP • সর্বস্বত্ব সংরক্ষিত
        </p>
      </footer>
    </div>
  );
};
