import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  History,
  KeyRound,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  adminAddCodes,
  adminAdjustUserBalance,
  adminConfirmDeposit,
  adminConfirmOrder,
  adminRejectDeposit,
  adminRejectOrder,
  adminSaveCatalog,
  adminSaveSettings,
  AdminSnapshot,
  fetchAdminSnapshot,
  isLiveFirebase,
} from '../services/storeService';
import {
  DepositRecord,
  OrderRecord,
  PackageItem,
  Product,
  StoreSettings,
} from '../types/store';
import { buildPriceMap, formatBDT, formatDateTimeBn, isToday, toBnDigits } from '../utils/format';

type AdminTab =
  | 'dashboard'
  | 'pending'
  | 'history'
  | 'catalog'
  | 'codes'
  | 'users'
  | 'settings';

interface AdminPanelProps {
  onExit: () => void;
  onDataUpdated: () => Promise<void>;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'pending', label: 'অর্ডার ও ডিপোজিট', icon: <ShoppingCart className="w-4 h-4" /> },
  { id: 'history', label: 'হিস্ট্রি', icon: <History className="w-4 h-4" /> },
  { id: 'catalog', label: 'প্রোডাক্ট ও দাম', icon: <Package className="w-4 h-4" /> },
  { id: 'codes', label: 'কোড স্টক', icon: <KeyRound className="w-4 h-4" /> },
  { id: 'users', label: 'ইউজার', icon: <Users className="w-4 h-4" /> },
  { id: 'settings', label: 'সেটিংস', icon: <Settings className="w-4 h-4" /> },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExit, onDataUpdated }) => {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [snapshot, setSnapshot] = useState<AdminSnapshot>({
    orders: [],
    deposits: [],
    users: [],
    codes: [],
    products: [],
    settings: {
      noticeText: '',
      bannerUrls: [],
      tutorialYoutubeId: '',
      whatsapp: '',
      telegram: '',
      facebook: '',
      youtube: '',
      supportHours: '',
      bkashNumber: '',
      nagadNumber: '',
      minDeposit: 10,
      maxDeposit: 20000,
    },
  });

  // Editable catalog & settings drafts
  const [draftProducts, setDraftProducts] = useState<Product[]>([]);
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(snapshot.settings);
  const [bannerText, setBannerText] = useState('');

  // Code stock form
  const [selectedCodePkg, setSelectedCodePkg] = useState('');
  const [codePasteText, setCodePasteText] = useState('');

  // User search & balance adjustments
  const [userSearch, setUserSearch] = useState('');
  const [balanceInputs, setBalanceInputs] = useState<Record<string, string>>({});

  // History sub-filter
  const [historyMode, setHistoryMode] = useState<'orders' | 'deposits'>('orders');

  const notify = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner(null), 3500);
  };

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminSnapshot();
      setSnapshot(data);
      setDraftProducts(JSON.parse(JSON.stringify(data.products)) as Product[]);
      setDraftSettings(data.settings);
      setBannerText((data.settings.bannerUrls || []).join('\n'));
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'ডেটা লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const codePackages = useMemo(() => {
    const items: Array<{ productId: string; productName: string; pkg: PackageItem }> = [];
    for (const p of snapshot.products) {
      if (p.deliveryType === 'code') {
        for (const pkg of p.packages) {
          items.push({ productId: p.id, productName: p.name, pkg });
        }
      }
    }
    return items;
  }, [snapshot.products]);

  useEffect(() => {
    if (!selectedCodePkg && codePackages.length > 0) {
      setSelectedCodePkg(codePackages[0].pkg.id);
    }
  }, [codePackages, selectedCodePkg]);

  const priceMap = useMemo(() => buildPriceMap(snapshot.products), [snapshot.products]);

  const metrics = useMemo(() => {
    const completeOrders = snapshot.orders.filter((o) => o.status === 'complete');
    const todayOrders = completeOrders.filter((o) => isToday(o.updatedAt || o.createdAt));
    const todaySales = todayOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const totalSales = completeOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const pendingOrders = snapshot.orders.filter((o) => o.status === 'pending').length;
    const pendingDeposits = snapshot.deposits.filter((d) => d.status === 'pending').length;
    const totalUsers = snapshot.users.length;
    const totalUserBalance = snapshot.users.reduce((sum, u) => sum + Number(u.balance || 0), 0);
    return {
      todaySales,
      completeCount: completeOrders.length,
      totalSales,
      pendingOrders,
      pendingDeposits,
      totalUsers,
      totalUserBalance,
    };
  }, [snapshot]);

  const pendingOrders = useMemo(
    () => snapshot.orders.filter((o) => o.status === 'pending'),
    [snapshot.orders]
  );

  const pendingDeposits = useMemo(
    () => snapshot.deposits.filter((d) => d.status === 'pending'),
    [snapshot.deposits]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return snapshot.users;
    return snapshot.users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [snapshot.users, userSearch]);

  const getAvailableCodeCount = (pkgId: string) =>
    snapshot.codes.filter((c) => c.packageId === pkgId && !c.used).length;

  const isPriceMismatch = (order: OrderRecord) => {
    const catalogPrice = priceMap[order.packageId];
    if (catalogPrice === undefined) return true;
    return catalogPrice * order.qty !== order.totalPrice;
  };

  /* ---- Handlers ---- */

  const handleConfirmOrder = async (order: OrderRecord) => {
    setBusyId(order.id);
    try {
      await adminConfirmOrder(order);
      notify('ok', `অর্ডার ${order.id} কনফার্ম হয়েছে।`);
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'কনফার্ম করতে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectOrder = async (order: OrderRecord) => {
    setBusyId(order.id);
    try {
      await adminRejectOrder(order, 'অ্যাডমিন কর্তৃক বাতিল');
      notify('ok', `অর্ডার ${order.id} রিজেক্ট করা হয়েছে।`);
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'রিজেক্ট করতে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeposit = async (dep: DepositRecord) => {
    setBusyId(dep.id);
    try {
      await adminConfirmDeposit(dep);
      notify('ok', `${formatBDT(dep.amount)} ব্যালেন্স যোগ করা হয়েছে।`);
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'ডিপোজিট কনফার্মে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectDeposit = async (dep: DepositRecord) => {
    setBusyId(dep.id);
    try {
      await adminRejectDeposit(dep, 'TrxID মেলেনি');
      notify('ok', `ডিপোজিট ${dep.id} বাতিল করা হয়েছে।`);
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'ডিপোজিট বাতিলে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCatalog = async () => {
    setBusyId('catalog');
    try {
      await adminSaveCatalog(draftProducts);
      notify('ok', 'ক্যাটালগ ও দাম সংরক্ষণ হয়েছে (config/catalog)।');
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'ক্যাটালগ সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddProduct = () => {
    const newId = `prod-${Date.now().toString(36)}`;
    setDraftProducts((prev) => [
      {
        id: newId,
        name: 'নতুন প্রোডাক্ট',
        badge: 'নতুন',
        section: 'topup',
        artworkKey: 'diamonds',
        deliveryType: 'uid',
        inputType: 'uid',
        terms: ['সঠিক Bangladesh সার্ভারের Player ID/UID দিন।'],
        packages: [{ id: `${newId}-pkg-1`, name: 'নতুন প্যাকেজ', price: 100 }],
      },
      ...prev,
    ]);
  };

  const handleAddPackage = (productId: string) => {
    setDraftProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              packages: [
                ...p.packages,
                {
                  id: `${productId}-pkg-${Date.now().toString(36)}`,
                  name: 'নতুন প্যাকেজ',
                  price: 100,
                },
              ],
            }
          : p
      )
    );
  };

  const handleAddCodes = async () => {
    const target = codePackages.find((c) => c.pkg.id === selectedCodePkg);
    if (!target) {
      notify('err', 'একটি কোড-ভিত্তিক প্যাকেজ বাছুন।');
      return;
    }
    if (!codePasteText.trim()) {
      notify('err', 'কমপক্ষে একটি কোড পেস্ট করুন।');
      return;
    }
    setBusyId('codes');
    try {
      const res = await adminAddCodes(target.productId, target.pkg.id, codePasteText);
      notify(
        'ok',
        `${toBnDigits(res.added)}টি নতুন কোড যোগ হয়েছে (${toBnDigits(res.skipped)}টি ডুপ্লিকেট বাদ)।`
      );
      setCodePasteText('');
      await loadSnapshot();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'কোড যোগ করতে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustBalance = async (uid: string, sign: 1 | -1) => {
    const raw = balanceInputs[uid] || '';
    const amount = Math.round(Number(raw.replace(/\D/g, '')));
    if (!amount || amount <= 0) {
      notify('err', 'সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    setBusyId(uid);
    try {
      await adminAdjustUserBalance(uid, sign * amount);
      notify('ok', `ইউজারের ব্যালেন্স আপডেট হয়েছে।`);
      setBalanceInputs((prev) => ({ ...prev, [uid]: '' }));
      await loadSnapshot();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'ব্যালেন্স আপডেটে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    setBusyId('settings');
    try {
      const bannerUrls = bannerText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);
      await adminSaveSettings({
        ...draftSettings,
        bannerUrls,
        minDeposit: Math.max(1, Number(draftSettings.minDeposit) || 10),
        maxDeposit: Math.max(10, Number(draftSettings.maxDeposit) || 20000),
      });
      notify('ok', 'সেটিংস সংরক্ষণ হয়েছে (config/settings)।');
      await loadSnapshot();
      await onDataUpdated();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'সেটিংস সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111114] text-zinc-200 border-r border-zinc-800">
      <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800">
        <div>
          <p className="font-brand text-lg font-black tracking-tight text-white">
            AGX<span className="text-[#f97316]">ADMIN</span>
          </p>
          <p className="text-xs text-zinc-400">
            {isLiveFirebase() ? 'লাইভ Firebase' : 'লোকাল প্রিভিউ'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 lg:hidden"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          const badge =
            item.id === 'pending' ? metrics.pendingOrders + metrics.pendingDeposits : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setDrawerOpen(false);
              }}
              className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-[#f97316] text-black shadow-sm'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                {item.icon}
                {item.label}
              </span>
              {badge > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs font-bold font-tabular ${
                    active ? 'bg-black/20 text-black' : 'bg-[#f97316]/20 text-[#fb923c]'
                  }`}
                >
                  {toBnDigits(badge)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-zinc-800 p-3">
        <button
          type="button"
          onClick={onExit}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          স্টোরে ফিরে যান
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-[#09090b] text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/70"
          onClick={() => setDrawerOpen(false)}
        >
          <div className="w-64 max-w-[82vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-zinc-800 bg-[#09090b]/95 backdrop-blur-md px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="মেনু খুলুন"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-zinc-200 hover:bg-zinc-800 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-white truncate">
              {NAV_ITEMS.find((i) => i.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadSnapshot}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              রিফ্রেশ
            </button>
            <button
              type="button"
              onClick={onExit}
              className="lg:hidden inline-flex min-h-[38px] items-center rounded-xl bg-[#f97316] px-3 py-1.5 text-xs font-bold text-black"
            >
              স্টোর
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {banner && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                banner.type === 'ok'
                  ? 'border-emerald-700/60 bg-emerald-950/70 text-emerald-200'
                  : 'border-red-700/60 bg-red-950/70 text-red-200'
              }`}
            >
              {banner.text}
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: 'আজকের বিক্রি', value: formatBDT(metrics.todaySales), accent: 'text-[#fb923c]' },
                { label: 'কমপ্লিট অর্ডার', value: toBnDigits(metrics.completeCount), accent: 'text-emerald-400' },
                { label: 'মোট বিক্রি', value: formatBDT(metrics.totalSales), accent: 'text-white' },
                { label: 'পেন্ডিং অর্ডার', value: toBnDigits(metrics.pendingOrders), accent: 'text-amber-400' },
                { label: 'পেন্ডিং ডিপোজিট', value: toBnDigits(metrics.pendingDeposits), accent: 'text-amber-400' },
                { label: 'মোট ইউজার', value: toBnDigits(metrics.totalUsers), accent: 'text-white' },
                { label: 'মোট ইউজার ব্যালেন্স', value: formatBDT(metrics.totalUserBalance), accent: 'text-[#fb923c]' },
                { label: 'উপলব্ধ কোড স্টক', value: toBnDigits(snapshot.codes.filter((c) => !c.used).length), accent: 'text-emerald-400' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-[#141417] border border-zinc-800 p-4"
                >
                  <p className="text-xs text-zinc-400">{stat.label}</p>
                  <p className={`mt-2 font-tabular text-2xl font-bold ${stat.accent}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: PENDING ORDERS & DEPOSITS */}
          {tab === 'pending' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="text-base font-bold text-[#fb923c]">
                  পেন্ডিং অর্ডার ({toBnDigits(pendingOrders.length)})
                </h2>
                {pendingOrders.length === 0 ? (
                  <p className="rounded-2xl bg-[#141417] border border-zinc-800 p-6 text-center text-sm text-zinc-400">
                    কোনো পেন্ডিং অর্ডার নেই।
                  </p>
                ) : (
                  pendingOrders.map((order) => {
                    const mismatch = isPriceMismatch(order);
                    const availCodes =
                      order.deliveryType === 'code' ? getAvailableCodeCount(order.packageId) : null;
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 space-y-3"
                      >
                        {mismatch && (
                          <div className="flex items-center gap-2 rounded-xl bg-red-950/70 border border-red-700/60 px-3 py-2 text-xs font-semibold text-red-200">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                            সতর্কবার্তা: অর্ডারের দাম বর্তমান ক্যাটালগের সাথে মিলছে না!
                          </div>
                        )}
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">
                              {order.productName} — {order.packageName}
                              {order.qty > 1 ? ` × ${toBnDigits(order.qty)}` : ''}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {order.userName} ({order.userEmail})
                            </p>
                          </div>
                          <p className="font-tabular text-lg font-bold text-[#fb923c]">
                            {formatBDT(order.totalPrice)}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-300 bg-zinc-900/70 rounded-xl p-3">
                          {order.playerUid && (
                            <p>Player UID: <span className="font-mono text-white">{order.playerUid}</span></p>
                          )}
                          {order.phoneNumber && (
                            <p>ফোন: <span className="font-mono text-white">{order.phoneNumber}</span></p>
                          )}
                          <p>পদ্ধতি: <strong className="text-white">{order.paymentMethod}</strong></p>
                          {order.trxId && (
                            <p>TrxID: <span className="font-mono text-[#fb923c]">{order.trxId}</span></p>
                          )}
                          {availCodes !== null && (
                            <p className={availCodes < order.qty ? 'text-red-400 font-semibold' : 'text-emerald-400'}>
                              উপলব্ধ কোড স্টক: {toBnDigits(availCodes)}টি
                            </p>
                          )}
                          <p className="text-zinc-400">{formatDateTimeBn(order.createdAt)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleConfirmOrder(order)}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                            কনফার্ম
                          </button>
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleRejectOrder(order)}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
                          >
                            <X className="w-4 h-4" />
                            রিজেক্ট
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-[#fb923c]">
                  পেন্ডিং ডিপোজিট ({toBnDigits(pendingDeposits.length)})
                </h2>
                {pendingDeposits.length === 0 ? (
                  <p className="rounded-2xl bg-[#141417] border border-zinc-800 p-6 text-center text-sm text-zinc-400">
                    কোনো পেন্ডিং ডিপোজিট নেই।
                  </p>
                ) : (
                  pendingDeposits.map((dep) => (
                    <div
                      key={dep.id}
                      className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">
                            {dep.method === 'bkash' ? 'বিকাশ (পেমেন্ট)' : 'নগদ (সেন্ড মানি)'}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {dep.userName} ({dep.userEmail})
                          </p>
                          <p className="mt-1 font-mono text-xs text-[#fb923c]">
                            TrxID: {dep.trxId}
                          </p>
                          <p className="text-xs text-zinc-500">{formatDateTimeBn(dep.createdAt)}</p>
                        </div>
                        <p className="font-tabular text-xl font-bold text-emerald-400">
                          {formatBDT(dep.amount)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === dep.id}
                          onClick={() => handleConfirmDeposit(dep)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          কনফার্ম
                        </button>
                        <button
                          type="button"
                          disabled={busyId === dep.id}
                          onClick={() => handleRejectDeposit(dep)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                          রিজেক্ট
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}

          {/* TAB 3: HISTORY (latest 60) */}
          {tab === 'history' && (
            <div className="space-y-4">
              <div className="inline-flex rounded-xl bg-[#141417] border border-zinc-800 p-1">
                <button
                  type="button"
                  onClick={() => setHistoryMode('orders')}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    historyMode === 'orders' ? 'bg-[#f97316] text-black' : 'text-zinc-300'
                  }`}
                >
                  অর্ডার ({toBnDigits(Math.min(60, snapshot.orders.length))})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryMode('deposits')}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    historyMode === 'deposits' ? 'bg-[#f97316] text-black' : 'text-zinc-300'
                  }`}
                >
                  ডিপোজিট ({toBnDigits(Math.min(60, snapshot.deposits.length))})
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#141417]">
                {historyMode === 'orders' ? (
                  <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
                    <thead className="border-b border-zinc-800 text-zinc-400">
                      <tr>
                        <th className="px-4 py-3">ইউজার</th>
                        <th className="px-4 py-3">প্যাকেজ</th>
                        <th className="px-4 py-3">দাম</th>
                        <th className="px-4 py-3">অবস্থা</th>
                        <th className="px-4 py-3">সময়</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {snapshot.orders.slice(0, 60).map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 text-white">{o.userName}</td>
                          <td className="px-4 py-3 text-zinc-300">
                            {o.productName} · {o.packageName}
                          </td>
                          <td className="px-4 py-3 font-tabular font-bold text-[#fb923c]">
                            {formatBDT(o.totalPrice)}
                          </td>
                          <td className="px-4 py-3 font-semibold">{o.status}</td>
                          <td className="px-4 py-3 text-zinc-400">{formatDateTimeBn(o.createdAt)}</td>
                        </tr>
                      ))}
                      {snapshot.orders.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                            কোনো অর্ডার ইতিহাস নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
                    <thead className="border-b border-zinc-800 text-zinc-400">
                      <tr>
                        <th className="px-4 py-3">ইউজার</th>
                        <th className="px-4 py-3">পদ্ধতি ও TrxID</th>
                        <th className="px-4 py-3">পরিমাণ</th>
                        <th className="px-4 py-3">অবস্থা</th>
                        <th className="px-4 py-3">সময়</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {snapshot.deposits.slice(0, 60).map((d) => (
                        <tr key={d.id}>
                          <td className="px-4 py-3 text-white">{d.userName}</td>
                          <td className="px-4 py-3 font-mono text-zinc-300">
                            {d.method} · {d.trxId}
                          </td>
                          <td className="px-4 py-3 font-tabular font-bold text-emerald-400">
                            {formatBDT(d.amount)}
                          </td>
                          <td className="px-4 py-3 font-semibold">{d.status}</td>
                          <td className="px-4 py-3 text-zinc-400">{formatDateTimeBn(d.createdAt)}</td>
                        </tr>
                      ))}
                      {snapshot.deposits.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                            কোনো ডিপোজিট ইতিহাস নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CATALOG & PRICING */}
          {tab === 'catalog' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
                >
                  <Plus className="w-4 h-4" />
                  নতুন প্রোডাক্ট
                </button>
                <button
                  type="button"
                  disabled={busyId === 'catalog'}
                  onClick={handleSaveCatalog}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#f97316] px-5 py-2 text-sm font-bold text-black hover:bg-[#fb923c] disabled:opacity-50"
                >
                  {busyId === 'catalog' ? 'সেভ হচ্ছে...' : 'সব পরিবর্তন সেভ করুন'}
                </button>
              </div>

              {draftProducts.map((product, pIdx) => (
                <div
                  key={product.id}
                  className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      value={product.name}
                      onChange={(e) =>
                        setDraftProducts((prev) =>
                          prev.map((p, i) => (i === pIdx ? { ...p, name: e.target.value } : p))
                        )
                      }
                      placeholder="প্রোডাক্টের নাম"
                      className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      value={product.badge}
                      onChange={(e) =>
                        setDraftProducts((prev) =>
                          prev.map((p, i) => (i === pIdx ? { ...p, badge: e.target.value } : p))
                        )
                      }
                      placeholder="ব্যাজ"
                      className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      value={product.imageUrl || ''}
                      onChange={(e) =>
                        setDraftProducts((prev) =>
                          prev.map((p, i) => (i === pIdx ? { ...p, imageUrl: e.target.value } : p))
                        )
                      }
                      placeholder="ছবির লিংক (ঐচ্ছিক)"
                      className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                    />
                    <div className="flex items-center gap-2">
                      <select
                        value={product.section}
                        onChange={(e) =>
                          setDraftProducts((prev) =>
                            prev.map((p, i) =>
                              i === pIdx
                                ? { ...p, section: e.target.value as 'special' | 'topup' }
                                : p
                            )
                          )
                        }
                        className="flex-1 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                      >
                        <option value="special">SPECIAL OFFER</option>
                        <option value="topup">FREE FIRE TOP-UP</option>
                      </select>
                      <button
                        type="button"
                        aria-label="প্রোডাক্ট মুছুন"
                        onClick={() =>
                          setDraftProducts((prev) => prev.filter((_, i) => i !== pIdx))
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-950 text-red-400 hover:bg-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={product.deliveryType === 'code'}
                        onChange={(e) =>
                          setDraftProducts((prev) =>
                            prev.map((p, i) =>
                              i === pIdx
                                ? {
                                    ...p,
                                    deliveryType: e.target.checked ? 'code' : 'uid',
                                    inputType: e.target.checked ? 'none' : 'uid',
                                  }
                                : p
                            )
                          )
                        }
                        className="accent-[#f97316]"
                      />
                      কোড দিয়ে ডেলিভারি
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(product.hasQty)}
                        onChange={(e) =>
                          setDraftProducts((prev) =>
                            prev.map((p, i) => (i === pIdx ? { ...p, hasQty: e.target.checked } : p))
                          )
                        }
                        className="accent-[#f97316]"
                      />
                      Quantity (১–১০) চালু
                    </label>
                  </div>

                  <textarea
                    value={product.terms.join('\n')}
                    onChange={(e) =>
                      setDraftProducts((prev) =>
                        prev.map((p, i) =>
                          i === pIdx
                            ? { ...p, terms: e.target.value.split('\n').filter(Boolean) }
                            : p
                        )
                      )
                    }
                    rows={2}
                    placeholder="নিয়মকানুন (প্রতি লাইনে একটি)"
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-xs text-zinc-200"
                  />

                  <div className="space-y-2 border-t border-zinc-800 pt-3">
                    {product.packages.map((pkg, kIdx) => (
                      <div key={pkg.id} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
                        <input
                          value={pkg.name}
                          onChange={(e) =>
                            setDraftProducts((prev) =>
                              prev.map((p, i) =>
                                i === pIdx
                                  ? {
                                      ...p,
                                      packages: p.packages.map((pk, j) =>
                                        j === kIdx ? { ...pk, name: e.target.value } : pk
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                          placeholder="প্যাকেজ নাম"
                          className="col-span-2 sm:col-span-4 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={pkg.price}
                          onChange={(e) =>
                            setDraftProducts((prev) =>
                              prev.map((p, i) =>
                                i === pIdx
                                  ? {
                                      ...p,
                                      packages: p.packages.map((pk, j) =>
                                        j === kIdx ? { ...pk, price: Number(e.target.value) || 0 } : pk
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                          placeholder="দাম"
                          className="sm:col-span-2 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-mono text-white"
                        />
                        <input
                          type="number"
                          value={pkg.oldPrice || ''}
                          onChange={(e) =>
                            setDraftProducts((prev) =>
                              prev.map((p, i) =>
                                i === pIdx
                                  ? {
                                      ...p,
                                      packages: p.packages.map((pk, j) =>
                                        j === kIdx
                                          ? {
                                              ...pk,
                                              oldPrice: e.target.value ? Number(e.target.value) : undefined,
                                            }
                                          : pk
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                          placeholder="আগের দাম"
                          className="sm:col-span-2 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-mono text-white"
                        />
                        <label className="sm:col-span-3 inline-flex items-center gap-1.5 text-xs text-zinc-300">
                          <input
                            type="checkbox"
                            checked={Boolean(pkg.stockOut)}
                            onChange={(e) =>
                              setDraftProducts((prev) =>
                                prev.map((p, i) =>
                                  i === pIdx
                                    ? {
                                        ...p,
                                        packages: p.packages.map((pk, j) =>
                                          j === kIdx ? { ...pk, stockOut: e.target.checked } : pk
                                        ),
                                      }
                                    : p
                                )
                              )
                            }
                            className="accent-red-500"
                          />
                          স্টক আউট
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftProducts((prev) =>
                              prev.map((p, i) =>
                                i === pIdx
                                  ? { ...p, packages: p.packages.filter((_, j) => j !== kIdx) }
                                  : p
                              )
                            )
                          }
                          className="sm:col-span-1 flex h-8 w-8 items-center justify-center rounded-lg bg-red-950/70 text-red-400 hover:bg-red-900"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAddPackage(product.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-[#fb923c] hover:bg-zinc-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      প্যাকেজ যোগ করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: CODE STOCK */}
          {tab === 'codes' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 space-y-3">
                <h2 className="text-base font-bold text-[#fb923c]">নতুন কোড যোগ করুন</h2>
                <select
                  value={selectedCodePkg}
                  onChange={(e) => setSelectedCodePkg(e.target.value)}
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2.5 text-sm text-white"
                >
                  {codePackages.map(({ productName, pkg }) => (
                    <option key={pkg.id} value={pkg.id}>
                      {productName} — {pkg.name} (স্টক: {getAvailableCodeCount(pkg.id)})
                    </option>
                  ))}
                </select>
                <textarea
                  value={codePasteText}
                  onChange={(e) => setCodePasteText(e.target.value)}
                  rows={6}
                  placeholder="প্রতি লাইনে একটি করে রিডিম কোড পেস্ট করুন (ডুপ্লিকেট অটো বাদ যাবে)"
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-700 p-3 font-mono text-sm text-white"
                />
                <button
                  type="button"
                  disabled={busyId === 'codes'}
                  onClick={handleAddCodes}
                  className="min-h-[44px] rounded-xl bg-[#f97316] px-5 py-2.5 text-sm font-bold text-black hover:bg-[#fb923c] disabled:opacity-50"
                >
                  {busyId === 'codes' ? 'যোগ হচ্ছে...' : 'কোড স্টকে যোগ করুন'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {codePackages.map(({ productName, pkg }) => {
                  const avail = getAvailableCodeCount(pkg.id);
                  return (
                    <div
                      key={pkg.id}
                      className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-zinc-400 truncate">{productName}</p>
                        <p className="text-sm font-bold text-white truncate">{pkg.name}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold font-tabular ${
                          avail > 0
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-red-950 text-red-300 border border-red-800'
                        }`}
                      >
                        {toBnDigits(avail)}টি
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="নাম বা ইমেইল দিয়ে সার্চ করুন..."
                  className="w-full min-h-[46px] rounded-xl bg-[#141417] border border-zinc-800 pl-10 pr-4 text-sm text-white outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="space-y-2.5">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="rounded-2xl bg-[#141417] border border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{u.name}</p>
                      <p className="text-xs text-zinc-400 truncate">{u.email}</p>
                      <p className="mt-1 text-sm font-bold text-[#fb923c] font-tabular">
                        ব্যালেন্স: {formatBDT(u.balance)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="tel"
                        inputMode="numeric"
                        placeholder="টাকা"
                        value={balanceInputs[u.uid] || ''}
                        onChange={(e) =>
                          setBalanceInputs((prev) => ({
                            ...prev,
                            [u.uid]: e.target.value.replace(/\D/g, ''),
                          }))
                        }
                        className="w-24 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm font-mono text-white"
                      />
                      <button
                        type="button"
                        disabled={busyId === u.uid}
                        onClick={() => handleAdjustBalance(u.uid, 1)}
                        className="min-h-[40px] rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        + যোগ
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.uid}
                        onClick={() => handleAdjustBalance(u.uid, -1)}
                        className="min-h-[40px] rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                      >
                        − কমান
                      </button>
                    </div>
                  </div>
                ))}
                {filteredUsers.length === 0 && (
                  <p className="rounded-2xl bg-[#141417] border border-zinc-800 p-6 text-center text-sm text-zinc-400">
                    কোনো ইউজার পাওয়া যায়নি।
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: SETTINGS */}
          {tab === 'settings' && (
            <div className="rounded-2xl bg-[#141417] border border-zinc-800 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-400 mb-1">চলমান নোটিশ বার</label>
                  <input
                    value={draftSettings.noticeText}
                    onChange={(e) => setDraftSettings({ ...draftSettings, noticeText: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-400 mb-1">
                    ব্যানার ছবির লিংক (প্রতি লাইনে একটি, সর্বোচ্চ ৮টি; ফাঁকা থাকলে ডিফল্ট স্লাইড দেখাবে)
                  </label>
                  <textarea
                    rows={3}
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    placeholder="https://example.com/banner1.jpg"
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">বিকাশ নম্বর</label>
                  <input
                    value={draftSettings.bkashNumber}
                    onChange={(e) => setDraftSettings({ ...draftSettings, bkashNumber: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">নগদ নম্বর</label>
                  <input
                    value={draftSettings.nagadNumber}
                    onChange={(e) => setDraftSettings({ ...draftSettings, nagadNumber: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">সর্বনিম্ন ডিপোজিট (৳)</label>
                  <input
                    type="number"
                    value={draftSettings.minDeposit}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, minDeposit: Number(e.target.value) })
                    }
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">সর্বোচ্চ ডিপোজিট (৳)</label>
                  <input
                    type="number"
                    value={draftSettings.maxDeposit}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, maxDeposit: Number(e.target.value) })
                    }
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">WhatsApp নম্বর</label>
                  <input
                    value={draftSettings.whatsapp}
                    onChange={(e) => setDraftSettings({ ...draftSettings, whatsapp: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Telegram লিংক</label>
                  <input
                    value={draftSettings.telegram}
                    onChange={(e) => setDraftSettings({ ...draftSettings, telegram: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Facebook লিংক</label>
                  <input
                    value={draftSettings.facebook}
                    onChange={(e) => setDraftSettings({ ...draftSettings, facebook: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">YouTube লিংক</label>
                  <input
                    value={draftSettings.youtube}
                    onChange={(e) => setDraftSettings({ ...draftSettings, youtube: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">YouTube টিউটোরিয়াল ভিডিও আইডি</label>
                  <input
                    value={draftSettings.tutorialYoutubeId}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, tutorialYoutubeId: e.target.value })
                    }
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">সাপোর্ট সময়</label>
                  <input
                    value={draftSettings.supportHours}
                    onChange={(e) => setDraftSettings({ ...draftSettings, supportHours: e.target.value })}
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busyId === 'settings'}
                onClick={handleSaveSettings}
                className="min-h-[46px] rounded-xl bg-[#f97316] px-6 py-2.5 text-sm font-bold text-black hover:bg-[#fb923c] disabled:opacity-50"
              >
                {busyId === 'settings' ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
