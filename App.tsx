/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Headphones,
  Home,
  Plus,
  ShoppingBag,
  User,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AddMoneyView } from './components/AddMoneyView';
import { AgeGateModal } from './components/AgeGateModal';
import { BrandLogo } from './components/BrandLogo';
import { HomeView } from './components/HomeView';
import { LegalModal } from './components/LegalModal';
import { LoginView } from './components/LoginView';
import { OrdersView } from './components/OrdersView';
import { ProductDetailView } from './components/ProductDetailView';
import { ProfileView } from './components/ProfileView';
import { SuccessOverlay } from './components/SuccessOverlay';
import { SupportModal } from './components/SupportModal';
import { WalletView } from './components/WalletView';
import { DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from './data/defaultData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  canUserAccessAdmin,
  confirmAge,
  fetchCatalog,
  fetchRecentOrders,
  fetchSettings,
  placeOrder,
  signInWithGoogle,
  signOutUser,
  submitDeposit,
  subscribeAuthState,
  subscribeUserDeposits,
  subscribeUserOrders,
  subscribeUserProfile,
} from './services/storeService';
import {
  DepositRecord,
  LegalDocKey,
  ManualPaymentMethod,
  OrderRecord,
  PaymentMethod,
  Product,
  RecentOrderRecord,
  StoreSettings,
  UserProfile,
  UserRoleTab,
} from './types/store';
import { formatBDT } from './utils/format';

export default function App() {
  const isOnline = useOnlineStatus();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);

  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [recentOrders, setRecentOrders] = useState<RecentOrderRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);

  const [activeTab, setActiveTab] = useState<UserRoleTab>('home');
  const [selectedProduct, setSelectedProduct] = useState<{
    product: Product;
    preselectPkgId?: string;
  } | null>(null);
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash === '#admin' : false
  );

  const [supportOpen, setSupportOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [successModal, setSuccessModal] = useState<{
    title: string;
    message: string;
    nextTab: UserRoleTab;
  } | null>(null);

  // Sync #admin hash route
  useEffect(() => {
    const onHash = () => setIsAdminRoute(window.location.hash === '#admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Auth subscription
  useEffect(() => {
    const unsub = subscribeAuthState((u, verified) => {
      setUser(u);
      setEmailVerified(verified);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Keep user profile balance / ageConfirmed live
  useEffect(() => {
    if (!user?.uid) return;
    return subscribeUserProfile(user.uid, (next) => {
      if (next) setUser(next);
    });
  }, [user?.uid]);

  // Subscribe orders & deposits for logged-in user
  useEffect(() => {
    if (!user?.uid) {
      setOrders([]);
      setDeposits([]);
      return;
    }
    const unsubOrders = subscribeUserOrders(user.uid, setOrders);
    const unsubDeposits = subscribeUserDeposits(user.uid, setDeposits);
    return () => {
      unsubOrders();
      unsubDeposits();
    };
  }, [user?.uid]);

  const loadPublicData = useCallback(async () => {
    try {
      const [cat, set, rec] = await Promise.all([
        fetchCatalog(),
        fetchSettings(),
        fetchRecentOrders(),
      ]);
      setProducts(cat);
      setSettings(set);
      setRecentOrders(rec);
    } catch {
      // keep existing defaults on offline/error
    }
  }, []);

  const refreshRecent = useCallback(async () => {
    try {
      const rec = await fetchRecentOrders();
      setRecentOrders(rec);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const isAdmin = canUserAccessAdmin(user, emailVerified);

  const navigateTab = (tab: UserRoleTab) => {
    setSelectedProduct(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdmin = () => {
    window.location.hash = 'admin';
    setIsAdminRoute(true);
  };

  const exitAdmin = () => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setIsAdminRoute(false);
    setActiveTab('home');
    setSelectedProduct(null);
  };

  const handlePlaceOrder = async (payload: {
    product: Product;
    packageId: string;
    qty: number;
    paymentMethod: PaymentMethod;
    playerUid?: string;
    phoneNumber?: string;
    trxId?: string;
  }) => {
    if (!user) return;
    await placeOrder({ user, ...payload });
    setSelectedProduct(null);
    setSuccessModal({
      title: 'অর্ডার জমা হয়েছে!',
      message: 'অর্ডার জমা হয়েছে, অ্যাডমিন কনফার্ম করলে ডেলিভারি হবে।',
      nextTab: 'home',
    });
  };

  const handleSubmitDeposit = async (payload: {
    amount: number;
    method: ManualPaymentMethod;
    trxId: string;
  }) => {
    if (!user) return;
    await submitDeposit({ user, settings, ...payload });
    setSuccessModal({
      title: 'পেমেন্ট জমা হয়েছে!',
      message: 'আপনার অ্যাড মানি অনুরোধ জমা হয়েছে। অ্যাডমিন কনফার্ম করলে ব্যালেন্স ওয়ালেটে যোগ হবে।',
      nextTab: 'wallet',
    });
  };

  if (!authReady) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#eef4ee] gap-3">
        <BrandLogo size="lg" />
        <p className="text-sm font-medium text-[#4a664a]">লোড হচ্ছে...</p>
      </div>
    );
  }

  // Admin Panel Route (black-orange)
  if (isAdminRoute && user && isAdmin) {
    return <AdminPanel onExit={exitAdmin} onDataUpdated={loadPublicData} />;
  }

  // Login Screen
  if (!user) {
    return <LoginView onLogin={async () => { await signInWithGoogle(); }} />;
  }

  // Mandatory 18+ Notice Gate
  if (!user.ageConfirmed) {
    return (
      <AgeGateModal
        onConfirm={() => confirmAge(user.uid)}
        onLogout={signOutUser}
      />
    );
  }

  const profileInitial = (user.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-dvh flex flex-col bg-[#eef4ee] text-[#112411] overflow-x-hidden">
      {/* Offline banner */}
      {!isOnline && (
        <div className="bg-amber-600 text-white text-xs font-semibold px-4 py-1.5 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          অফলাইন মোড — সংরক্ষিত ডেটা দেখানো হচ্ছে
        </div>
      )}

      {/* Compact Sticky Header (keeps total sticky height <= 15% mobile viewport) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#dce8dc] shadow-xs">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 px-3 sm:px-5">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center shrink-0"
            aria-label="AGXTOPUP হোম"
          >
            <BrandLogo size="sm" />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {/* Wallet Balance Chip */}
            <div className="flex items-center rounded-full bg-[#eef8ee] border border-[#c8e0c8] pl-2.5 pr-1 py-1 gap-1.5">
              <button
                type="button"
                onClick={() => navigateTab('wallet')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold font-tabular text-[#0a4d0a] whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                {formatBDT(user.balance)}
              </button>
              <button
                type="button"
                onClick={() => navigateTab('add-money')}
                aria-label="অ্যাড মানি"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0a4d0a] text-white hover:bg-[#0f680f] active:scale-95 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Photo */}
            <button
              type="button"
              onClick={() => navigateTab('profile')}
              aria-label="প্রোফাইল"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full overflow-hidden border-2 border-[#0a4d0a] bg-[#0a4d0a] text-xs font-bold text-[#f5b400]"
            >
              {user.photo ? (
                <img
                  src={user.photo}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                profileInitial
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Viewport */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-3 sm:px-5 pt-4 pb-24">
        {selectedProduct ? (
          <ProductDetailView
            product={selectedProduct.product}
            initialPackageId={selectedProduct.preselectPkgId}
            user={user}
            settings={settings}
            onBack={() => setSelectedProduct(null)}
            onPlaceOrder={handlePlaceOrder}
            onGoAddMoney={() => navigateTab('add-money')}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            products={products}
            settings={settings}
            recentOrders={recentOrders}
            onRefreshRecent={refreshRecent}
            onSelectProduct={(product, preselectPkgId) => {
              setSelectedProduct({ product, preselectPkgId });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoAddMoney={() => navigateTab('add-money')}
            onOpenLegal={setLegalDoc}
          />
        ) : activeTab === 'orders' ? (
          <OrdersView orders={orders} onGoHome={() => navigateTab('home')} />
        ) : activeTab === 'add-money' ? (
          <AddMoneyView
            user={user}
            settings={settings}
            onSubmitDeposit={handleSubmitDeposit}
          />
        ) : activeTab === 'wallet' ? (
          <WalletView
            user={user}
            deposits={deposits}
            onGoAddMoney={() => navigateTab('add-money')}
          />
        ) : (
          <ProfileView
            user={user}
            isAdmin={isAdmin}
            onOpenSupport={() => setSupportOpen(true)}
            onOpenAdmin={openAdmin}
            onGoWallet={() => navigateTab('wallet')}
            onLogout={signOutUser}
          />
        )}
      </main>

      {/* Floating Support Button (Bottom Right above nav bar) */}
      <button
        type="button"
        onClick={() => setSupportOpen(true)}
        aria-label="সাপোর্ট খুলুন"
        className="fixed right-4 bottom-20 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#0a4d0a] text-[#f5b400] shadow-lg shadow-[#0a4d0a]/30 hover:bg-[#0f680f] active:scale-95 transition"
      >
        <Headphones className="w-5 h-5" />
      </button>

      {/* Fixed Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#dce8dc] pb-safe"
      >
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-5 items-center px-1">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap ${
              activeTab === 'home' && !selectedProduct ? 'text-[#0a4d0a]' : 'text-[#5b705b]'
            }`}
          >
            <Home className="w-5 h-5" />
            হোম
          </button>

          <button
            type="button"
            onClick={() => navigateTab('orders')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap ${
              activeTab === 'orders' ? 'text-[#0a4d0a]' : 'text-[#5b705b]'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            আমার অর্ডার
          </button>

          {/* Center Big Round + Add Money Button */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={() => navigateTab('add-money')}
              aria-label="অ্যাড মানি"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#158415] to-[#0a4d0a] text-white shadow-lg shadow-[#0a4d0a]/35 border-4 border-white hover:from-[#1aa01a] active:scale-95 transition"
            >
              <Plus className="w-7 h-7 stroke-[2.75]" />
            </button>
            <span
              className={`mt-0.5 text-[10px] font-bold whitespace-nowrap ${
                activeTab === 'add-money' ? 'text-[#0a4d0a]' : 'text-[#4a664a]'
              }`}
            >
              অ্যাড মানি
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigateTab('wallet')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap ${
              activeTab === 'wallet' ? 'text-[#0a4d0a]' : 'text-[#5b705b]'
            }`}
          >
            <Wallet className="w-5 h-5" />
            ওয়ালেট
          </button>

          <button
            type="button"
            onClick={() => navigateTab('profile')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap ${
              activeTab === 'profile' ? 'text-[#0a4d0a]' : 'text-[#5b705b]'
            }`}
          >
            <User className="w-5 h-5" />
            প্রোফাইল
          </button>
        </div>
      </nav>

      {/* Modals */}
      <SupportModal open={supportOpen} onClose={() => setSupportOpen(false)} settings={settings} />
      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} />
      <SuccessOverlay
        visible={Boolean(successModal)}
        title={successModal?.title || ''}
        message={successModal?.message || ''}
        actionLabel={successModal?.nextTab === 'wallet' ? 'ওয়ালেটে যান' : 'হোমে ফিরুন'}
        onDone={() => {
          const next = successModal?.nextTab || 'home';
          setSuccessModal(null);
          navigateTab(next);
        }}
      />
    </div>
  );
}
