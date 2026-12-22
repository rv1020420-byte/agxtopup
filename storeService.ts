import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, db, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { isAdminEmail } from '../config/admins';
import { sendTelegramAdminNotice } from '../config/telegram';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  INITIAL_RECENT_ORDERS,
} from '../data/defaultData';
import {
  DepositRecord,
  ManualPaymentMethod,
  OrderRecord,
  PaymentMethod,
  Product,
  RecentOrderRecord,
  RedeemCodeRecord,
  StoreSettings,
  UserProfile,
} from '../types/store';
import { buildPriceMap, isValidTrxId, maskCustomerName } from '../utils/format';

const LS_KEY = 'agxtopup_local_store_v1';

interface LocalStoreState {
  currentUserUid: string | null;
  users: Record<string, UserProfile>;
  orders: OrderRecord[];
  deposits: DepositRecord[];
  usedTrx: Record<string, { uid: string; trxId: string; createdAt: number }>;
  recent: RecentOrderRecord[];
  codes: RedeemCodeRecord[];
  products: Product[];
  settings: StoreSettings;
}

function getDefaultLocalState(): LocalStoreState {
  return {
    currentUserUid: null,
    users: {},
    orders: [],
    deposits: [],
    usedTrx: {},
    recent: INITIAL_RECENT_ORDERS,
    codes: [],
    products: DEFAULT_PRODUCTS,
    settings: DEFAULT_SETTINGS,
  };
}

function readLocal(): LocalStoreState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return getDefaultLocalState();
    const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
    return {
      ...getDefaultLocalState(),
      ...parsed,
      products: parsed.products && parsed.products.length > 0 ? parsed.products : DEFAULT_PRODUCTS,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return getDefaultLocalState();
  }
}

const localListeners = new Set<() => void>();

function writeLocal(next: LocalStoreState) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  localListeners.forEach((fn) => fn());
}

export function subscribeLocalChanges(cb: () => void): () => void {
  localListeners.add(cb);
  return () => {
    localListeners.delete(cb);
  };
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function isLiveFirebase(): boolean {
  return isFirebaseConfigured() && Boolean(auth && db);
}

export function canUserAccessAdmin(user: UserProfile | null, emailVerified?: boolean): boolean {
  if (!user) return false;
  if (isLiveFirebase()) {
    return isAdminEmail(user.email, emailVerified === true);
  }
  // লোকাল প্রিভিউ মোডে সব ফিচার টেস্ট করার জন্য অ্যাডমিন প্যানেল দেখানো হয়।
  // Firebase কনফিগ বসানোর পর শুধু ADMIN_EMAILS-এর ভেরিফায়েড ইমেইলই প্রবেশ করতে পারবে।
  return true;
}

/* ---------------- AUTH ---------------- */

export function subscribeAuthState(
  onUser: (user: UserProfile | null, emailVerified: boolean) => void
): () => void {
  if (isLiveFirebase() && auth && db) {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        onUser(null, false);
        return;
      }
      const userRef = doc(db!, 'users', fbUser.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const newProfile: UserProfile = {
          uid: fbUser.uid,
          name: fbUser.displayName || 'গেমার',
          email: fbUser.email || '',
          photo: fbUser.photoURL || '',
          balance: 0,
          ageConfirmed: false,
          createdAt: Date.now(),
        };
        await setDoc(userRef, newProfile);
        onUser(newProfile, fbUser.emailVerified);
      } else {
        const data = snap.data() as UserProfile;
        onUser(
          {
            uid: fbUser.uid,
            name: data.name || fbUser.displayName || 'গেমার',
            email: data.email || fbUser.email || '',
            photo: data.photo || fbUser.photoURL || '',
            balance: Number(data.balance || 0),
            ageConfirmed: Boolean(data.ageConfirmed),
            createdAt: Number(data.createdAt || Date.now()),
          },
          fbUser.emailVerified
        );
      }
    });
  }

  const emitLocal = () => {
    const state = readLocal();
    const user = state.currentUserUid ? state.users[state.currentUserUid] || null : null;
    onUser(user, Boolean(user));
  };
  emitLocal();
  return subscribeLocalChanges(emitLocal);
}

export async function signInWithGoogle(): Promise<UserProfile> {
  if (isLiveFirebase() && auth && db && googleProvider) {
    const res = await signInWithPopup(auth, googleProvider);
    const fbUser = res.user;
    const userRef = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const profile: UserProfile = {
        uid: fbUser.uid,
        name: fbUser.displayName || 'গেমার',
        email: fbUser.email || '',
        photo: fbUser.photoURL || '',
        balance: 0,
        ageConfirmed: false,
        createdAt: Date.now(),
      };
      await setDoc(userRef, profile);
      return profile;
    }
    return snap.data() as UserProfile;
  }

  // Local preview Google sign-in fallback when firebaseConfig is empty
  const state = readLocal();
  const uid = 'preview-user-1';
  if (!state.users[uid]) {
    state.users[uid] = {
      uid,
      name: 'রাকিব আহমেদ',
      email: 'preview@agxtopup.local',
      photo: '',
      balance: 0,
      ageConfirmed: false,
      createdAt: Date.now(),
    };
  }
  state.currentUserUid = uid;
  writeLocal(state);
  return state.users[uid];
}

export async function signOutUser(): Promise<void> {
  if (isLiveFirebase() && auth) {
    await signOut(auth);
    return;
  }
  const state = readLocal();
  state.currentUserUid = null;
  writeLocal(state);
}

export async function confirmAge(uid: string): Promise<void> {
  if (isLiveFirebase() && db) {
    await updateDoc(doc(db, 'users', uid), { ageConfirmed: true });
    return;
  }
  const state = readLocal();
  if (state.users[uid]) {
    state.users[uid] = { ...state.users[uid], ageConfirmed: true };
    writeLocal(state);
  }
}

export function subscribeUserProfile(uid: string, cb: (profile: UserProfile | null) => void): () => void {
  if (isLiveFirebase() && db) {
    return onSnapshot(doc(db, 'users', uid), (snap) => {
      cb(snap.exists() ? (snap.data() as UserProfile) : null);
    });
  }
  const emit = () => {
    const state = readLocal();
    cb(state.users[uid] || null);
  };
  emit();
  return subscribeLocalChanges(emit);
}

/* ---------------- PUBLIC CONFIG & RECENT ---------------- */

export async function fetchCatalog(): Promise<Product[]> {
  if (isLiveFirebase() && db) {
    const snap = await getDoc(doc(db, 'config', 'catalog'));
    if (snap.exists()) {
      const data = snap.data() as { products?: Product[] };
      if (Array.isArray(data.products) && data.products.length > 0) {
        return data.products;
      }
    }
    return DEFAULT_PRODUCTS;
  }
  return readLocal().products;
}

export async function fetchSettings(): Promise<StoreSettings> {
  if (isLiveFirebase() && db) {
    const snap = await getDoc(doc(db, 'config', 'settings'));
    if (snap.exists()) {
      return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
    }
    return DEFAULT_SETTINGS;
  }
  return readLocal().settings;
}

export async function fetchRecentOrders(): Promise<RecentOrderRecord[]> {
  if (isLiveFirebase() && db) {
    const q = query(collection(db, 'recent'), orderBy('createdAt', 'desc'), limit(15));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecentOrderRecord, 'id'>) }));
  }
  return readLocal()
    .recent.slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 15);
}

/* ---------------- ORDERS & DEPOSITS (USER) ---------------- */

export function subscribeUserOrders(uid: string, cb: (orders: OrderRecord[]) => void): () => void {
  if (isLiveFirebase() && db) {
    const q = query(collection(db, 'orders'), where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
    });
  }
  const emit = () => {
    const orders = readLocal()
      .orders.filter((o) => o.uid === uid)
      .sort((a, b) => b.createdAt - a.createdAt);
    cb(orders);
  };
  emit();
  return subscribeLocalChanges(emit);
}

export function subscribeUserDeposits(uid: string, cb: (deposits: DepositRecord[]) => void): () => void {
  if (isLiveFirebase() && db) {
    const q = query(collection(db, 'deposits'), where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DepositRecord, 'id'>) })));
    });
  }
  const emit = () => {
    const deposits = readLocal()
      .deposits.filter((d) => d.uid === uid)
      .sort((a, b) => b.createdAt - a.createdAt);
    cb(deposits);
  };
  emit();
  return subscribeLocalChanges(emit);
}

export interface PlaceOrderInput {
  user: UserProfile;
  product: Product;
  packageId: string;
  qty: number;
  paymentMethod: PaymentMethod;
  playerUid?: string;
  phoneNumber?: string;
  trxId?: string;
}

export async function placeOrder(input: PlaceOrderInput): Promise<OrderRecord> {
  const pkg = input.product.packages.find((p) => p.id === input.packageId);
  if (!pkg) {
    throw new Error('নির্বাচিত প্যাকেজটি পাওয়া যায়নি।');
  }
  if (pkg.stockOut) {
    throw new Error('এই প্যাকেজটি বর্তমানে স্টক আউট।');
  }
  const qty = Math.max(1, Math.min(10, Math.floor(input.qty || 1)));
  const unitPrice = pkg.price;
  const totalPrice = unitPrice * qty;
  const cleanTrx = (input.trxId || '').trim().toUpperCase();

  if (input.paymentMethod !== 'wallet' && !isValidTrxId(cleanTrx)) {
    throw new Error('সঠিক TrxID দিন (শুধু বড় হাতের ইংরেজি অক্ষর ও সংখ্যা, ৮–১৪ অক্ষর)।');
  }

  const orderId = makeId('ORD');
  const order: OrderRecord = {
    id: orderId,
    uid: input.user.uid,
    userName: input.user.name,
    userEmail: input.user.email,
    productId: input.product.id,
    productName: input.product.name,
    packageId: pkg.id,
    packageName: pkg.name,
    deliveryType: input.product.deliveryType,
    playerUid: input.playerUid?.trim() || '',
    phoneNumber: input.phoneNumber?.trim() || '',
    qty,
    unitPrice,
    totalPrice,
    paymentMethod: input.paymentMethod,
    trxId: input.paymentMethod === 'wallet' ? '' : cleanTrx,
    status: 'pending',
    createdAt: Date.now(),
  };

  if (isLiveFirebase() && db) {
    if (input.paymentMethod === 'wallet') {
      await runTransaction(db, async (tx) => {
        const userRef = doc(db!, 'users', input.user.uid);
        const userSnap = await tx.get(userRef);
        const balance = Number(userSnap.data()?.balance || 0);
        if (balance < totalPrice) {
          throw new Error('আপনার ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই।');
        }
        tx.update(userRef, { balance: balance - totalPrice });
        tx.set(doc(db!, 'orders', orderId), order);
      });
    } else {
      await runTransaction(db, async (tx) => {
        const trxRef = doc(db!, 'used_trx', cleanTrx);
        const trxSnap = await tx.get(trxRef);
        if (trxSnap.exists()) {
          throw new Error('এই TrxID ইতিমধ্যে ব্যবহার করা হয়েছে।');
        }
        tx.set(trxRef, {
          uid: input.user.uid,
          trxId: cleanTrx,
          createdAt: Date.now(),
        });
        tx.set(doc(db!, 'orders', orderId), order);
      });
    }
  } else {
    const state = readLocal();
    const user = state.users[input.user.uid];
    if (!user) throw new Error('লগইন সেশন পাওয়া যায়নি।');
    if (input.paymentMethod === 'wallet') {
      if (user.balance < totalPrice) {
        throw new Error('আপনার ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই।');
      }
      state.users[input.user.uid] = { ...user, balance: user.balance - totalPrice };
    } else {
      if (state.usedTrx[cleanTrx]) {
        throw new Error('এই TrxID ইতিমধ্যে ব্যবহার করা হয়েছে।');
      }
      state.usedTrx[cleanTrx] = {
        uid: input.user.uid,
        trxId: cleanTrx,
        createdAt: Date.now(),
      };
    }
    state.orders.unshift(order);
    writeLocal(state);
  }

  // Send Telegram notice to admin (if configured)
  void sendTelegramAdminNotice({
    type: 'order',
    id: order.id,
    userName: order.userName,
    userEmail: order.userEmail,
    productName: order.productName,
    packageName: order.packageName,
    qty: order.qty,
    amount: order.totalPrice,
    method:
      order.paymentMethod === 'wallet'
        ? 'ওয়ালেট'
        : order.paymentMethod === 'bkash'
          ? 'বিকাশ (পেমেন্ট)'
          : 'নগদ (সেন্ড মানি)',
    uidOrPhone: order.playerUid || order.phoneNumber || undefined,
    trxId: order.trxId || undefined,
  });

  return order;
}

export interface SubmitDepositInput {
  user: UserProfile;
  amount: number;
  method: ManualPaymentMethod;
  trxId: string;
  settings: StoreSettings;
}

export async function submitDeposit(input: SubmitDepositInput): Promise<DepositRecord> {
  const amount = Math.round(input.amount);
  if (Number.isNaN(amount) || amount < input.settings.minDeposit || amount > input.settings.maxDeposit) {
    throw new Error(`পরিমাণ ৳${input.settings.minDeposit} থেকে ৳${input.settings.maxDeposit}-এর মধ্যে হতে হবে।`);
  }
  const cleanTrx = input.trxId.trim().toUpperCase();
  if (!isValidTrxId(cleanTrx)) {
    throw new Error('সঠিক TrxID দিন (শুধু বড় হাতের ইংরেজি অক্ষর ও সংখ্যা, ৮–১৪ অক্ষর)।');
  }

  const depositId = makeId('DEP');
  const deposit: DepositRecord = {
    id: depositId,
    uid: input.user.uid,
    userName: input.user.name,
    userEmail: input.user.email,
    amount,
    method: input.method,
    trxId: cleanTrx,
    status: 'pending',
    createdAt: Date.now(),
  };

  if (isLiveFirebase() && db) {
    await runTransaction(db, async (tx) => {
      const trxRef = doc(db!, 'used_trx', cleanTrx);
      const trxSnap = await tx.get(trxRef);
      if (trxSnap.exists()) {
        throw new Error('এই TrxID ইতিমধ্যে ব্যবহার করা হয়েছে।');
      }
      tx.set(trxRef, { uid: input.user.uid, trxId: cleanTrx, createdAt: Date.now() });
      tx.set(doc(db!, 'deposits', depositId), deposit);
    });
  } else {
    const state = readLocal();
    if (state.usedTrx[cleanTrx]) {
      throw new Error('এই TrxID ইতিমধ্যে ব্যবহার করা হয়েছে।');
    }
    state.usedTrx[cleanTrx] = { uid: input.user.uid, trxId: cleanTrx, createdAt: Date.now() };
    state.deposits.unshift(deposit);
    writeLocal(state);
  }

  void sendTelegramAdminNotice({
    type: 'deposit',
    id: deposit.id,
    userName: deposit.userName,
    userEmail: deposit.userEmail,
    amount: deposit.amount,
    method: deposit.method === 'bkash' ? 'বিকাশ (পেমেন্ট)' : 'নগদ (সেন্ড মানি)',
    trxId: deposit.trxId,
  });

  return deposit;
}

/* ---------------- ADMIN OPERATIONS ---------------- */

export interface AdminSnapshot {
  orders: OrderRecord[];
  deposits: DepositRecord[];
  users: UserProfile[];
  codes: RedeemCodeRecord[];
  products: Product[];
  settings: StoreSettings;
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  if (isLiveFirebase() && db) {
    const [ordersSnap, depositsSnap, usersSnap, codesSnap, catalog, settings] = await Promise.all([
      getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'deposits'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'codes'), limit(500))),
      fetchCatalog(),
      fetchSettings(),
    ]);
    return {
      orders: ordersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })),
      deposits: depositsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DepositRecord, 'id'>) })),
      users: usersSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) })),
      codes: codesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RedeemCodeRecord, 'id'>) })),
      products: catalog,
      settings,
    };
  }

  const s = readLocal();
  return {
    orders: s.orders.slice().sort((a, b) => b.createdAt - a.createdAt),
    deposits: s.deposits.slice().sort((a, b) => b.createdAt - a.createdAt),
    users: Object.values(s.users),
    codes: s.codes,
    products: s.products,
    settings: s.settings,
  };
}

export async function adminConfirmOrder(order: OrderRecord): Promise<void> {
  const recentEntry: RecentOrderRecord = {
    id: order.id,
    maskedName: maskCustomerName(order.userName),
    productName: order.productName,
    packageName: order.packageName,
    amount: order.totalPrice,
    status: 'complete',
    createdAt: Date.now(),
  };

  if (isLiveFirebase() && db) {
    let assignedCodes: string[] = [];
    if (order.deliveryType === 'code') {
      const codesQuery = query(
        collection(db, 'codes'),
        where('packageId', '==', order.packageId),
        where('used', '==', false),
        limit(order.qty)
      );
      const codeSnap = await getDocs(codesQuery);
      if (codeSnap.docs.length < order.qty) {
        throw new Error(`স্টকে পর্যাপ্ত কোড নেই! প্রয়োজন ${order.qty}টি, আছে ${codeSnap.docs.length}টি।`);
      }
      assignedCodes = codeSnap.docs.map((d) => String(d.data().code));
      const batch = writeBatch(db);
      for (const cd of codeSnap.docs) {
        batch.update(cd.ref, { used: true, usedByOrderId: order.id, usedAt: Date.now() });
      }
      batch.update(doc(db, 'orders', order.id), {
        status: 'complete',
        redeemCodes: assignedCodes,
        updatedAt: Date.now(),
      });
      batch.set(doc(db, 'recent', order.id), { ...recentEntry, serverCreatedAt: serverTimestamp() });
      await batch.commit();
      return;
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: 'complete',
      updatedAt: Date.now(),
    });
    batch.set(doc(db, 'recent', order.id), { ...recentEntry, serverCreatedAt: serverTimestamp() });
    await batch.commit();
    return;
  }

  const state = readLocal();
  const idx = state.orders.findIndex((o) => o.id === order.id);
  if (idx === -1) throw new Error('অর্ডার পাওয়া যায়নি।');
  if (state.orders[idx].status !== 'pending') throw new Error('এই অর্ডারটি আগেই প্রক্রিয়া করা হয়েছে।');

  let assignedCodes: string[] = [];
  if (order.deliveryType === 'code') {
    const available = state.codes.filter((c) => c.packageId === order.packageId && !c.used);
    if (available.length < order.qty) {
      throw new Error(`স্টকে পর্যাপ্ত কোড নেই! প্রয়োজন ${order.qty}টি, আছে ${available.length}টি।`);
    }
    const chosenIds = new Set(available.slice(0, order.qty).map((c) => c.id));
    assignedCodes = available.slice(0, order.qty).map((c) => c.code);
    state.codes = state.codes.map((c) =>
      chosenIds.has(c.id) ? { ...c, used: true, usedByOrderId: order.id, usedAt: Date.now() } : c
    );
  }

  state.orders[idx] = {
    ...state.orders[idx],
    status: 'complete',
    redeemCodes: assignedCodes.length ? assignedCodes : undefined,
    updatedAt: Date.now(),
  };
  state.recent.unshift(recentEntry);
  writeLocal(state);
}

export async function adminRejectOrder(order: OrderRecord, reason = 'অ্যাডমিন কর্তৃক বাতিল'): Promise<void> {
  if (isLiveFirebase() && db) {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db!, 'orders', order.id);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('অর্ডার পাওয়া যায়নি।');
      if (orderSnap.data().status !== 'pending') throw new Error('অর্ডারটি আগেই প্রক্রিয়া করা হয়েছে।');
      if (order.paymentMethod === 'wallet') {
        const userRef = doc(db!, 'users', order.uid);
        const userSnap = await tx.get(userRef);
        const currentBal = Number(userSnap.data()?.balance || 0);
        tx.update(userRef, { balance: currentBal + order.totalPrice });
      }
      tx.update(orderRef, { status: 'cancel', rejectReason: reason, updatedAt: Date.now() });
    });
    return;
  }

  const state = readLocal();
  const idx = state.orders.findIndex((o) => o.id === order.id);
  if (idx === -1) throw new Error('অর্ডার পাওয়া যায়নি।');
  if (state.orders[idx].status !== 'pending') throw new Error('অর্ডারটি আগেই প্রক্রিয়া করা হয়েছে।');

  if (order.paymentMethod === 'wallet' && state.users[order.uid]) {
    state.users[order.uid] = {
      ...state.users[order.uid],
      balance: state.users[order.uid].balance + order.totalPrice,
    };
  }
  state.orders[idx] = {
    ...state.orders[idx],
    status: 'cancel',
    rejectReason: reason,
    updatedAt: Date.now(),
  };
  writeLocal(state);
}

export async function adminConfirmDeposit(deposit: DepositRecord): Promise<void> {
  if (isLiveFirebase() && db) {
    await runTransaction(db, async (tx) => {
      const depRef = doc(db!, 'deposits', deposit.id);
      const depSnap = await tx.get(depRef);
      if (!depSnap.exists()) throw new Error('ডিপোজিট পাওয়া যায়নি।');
      if (depSnap.data().status !== 'pending') throw new Error('ডিপোজিটটি আগেই প্রক্রিয়া করা হয়েছে।');
      const userRef = doc(db!, 'users', deposit.uid);
      const userSnap = await tx.get(userRef);
      const currentBal = Number(userSnap.data()?.balance || 0);
      tx.update(userRef, { balance: currentBal + deposit.amount });
      tx.update(depRef, { status: 'complete', updatedAt: Date.now() });
    });
    return;
  }

  const state = readLocal();
  const idx = state.deposits.findIndex((d) => d.id === deposit.id);
  if (idx === -1) throw new Error('ডিপোজিট পাওয়া যায়নি।');
  if (state.deposits[idx].status !== 'pending') throw new Error('ডিপোজিটটি আগেই প্রক্রিয়া করা হয়েছে।');

  if (state.users[deposit.uid]) {
    state.users[deposit.uid] = {
      ...state.users[deposit.uid],
      balance: state.users[deposit.uid].balance + deposit.amount,
    };
  }
  state.deposits[idx] = { ...state.deposits[idx], status: 'complete', updatedAt: Date.now() };
  writeLocal(state);
}

export async function adminRejectDeposit(deposit: DepositRecord, reason = 'TrxID মেলেনি'): Promise<void> {
  if (isLiveFirebase() && db) {
    await updateDoc(doc(db, 'deposits', deposit.id), {
      status: 'cancel',
      rejectReason: reason,
      updatedAt: Date.now(),
    });
    return;
  }
  const state = readLocal();
  const idx = state.deposits.findIndex((d) => d.id === deposit.id);
  if (idx === -1) throw new Error('ডিপোজিট পাওয়া যায়নি।');
  state.deposits[idx] = { ...state.deposits[idx], status: 'cancel', rejectReason: reason, updatedAt: Date.now() };
  writeLocal(state);
}

export async function adminSaveCatalog(products: Product[]): Promise<void> {
  const payload = {
    products,
    priceMap: buildPriceMap(products),
    updatedAt: Date.now(),
  };
  if (isLiveFirebase() && db) {
    await setDoc(doc(db, 'config', 'catalog'), payload);
    return;
  }
  const state = readLocal();
  state.products = products;
  writeLocal(state);
}

export async function adminSaveSettings(settings: StoreSettings): Promise<void> {
  if (isLiveFirebase() && db) {
    await setDoc(doc(db, 'config', 'settings'), settings);
    return;
  }
  const state = readLocal();
  state.settings = settings;
  writeLocal(state);
}

export async function adminAddCodes(
  productId: string,
  packageId: string,
  rawLines: string
): Promise<{ added: number; skipped: number }> {
  const lines = rawLines
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const uniqueIncoming = Array.from(new Set(lines));

  if (isLiveFirebase() && db) {
    const existingSnap = await getDocs(
      query(collection(db, 'codes'), where('packageId', '==', packageId))
    );
    const existingSet = new Set(existingSnap.docs.map((d) => String(d.data().code)));
    const toAdd = uniqueIncoming.filter((code) => !existingSet.has(code));
    if (toAdd.length === 0) {
      return { added: 0, skipped: lines.length };
    }
    const batch = writeBatch(db);
    for (const code of toAdd) {
      const ref = doc(collection(db, 'codes'));
      batch.set(ref, {
        productId,
        packageId,
        code,
        used: false,
        createdAt: Date.now(),
      });
    }
    await batch.commit();
    return { added: toAdd.length, skipped: lines.length - toAdd.length };
  }

  const state = readLocal();
  const existingSet = new Set(state.codes.filter((c) => c.packageId === packageId).map((c) => c.code));
  let added = 0;
  for (const code of uniqueIncoming) {
    if (!existingSet.has(code)) {
      state.codes.push({
        id: makeId('COD'),
        productId,
        packageId,
        code,
        used: false,
        createdAt: Date.now(),
      });
      existingSet.add(code);
      added++;
    }
  }
  writeLocal(state);
  return { added, skipped: lines.length - added };
}

export async function adminAdjustUserBalance(uid: string, delta: number): Promise<number> {
  if (isLiveFirebase() && db) {
    return runTransaction(db, async (tx) => {
      const userRef = doc(db!, 'users', uid);
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('ইউজার পাওয়া যায়নি।');
      const nextBal = Math.max(0, Number(snap.data().balance || 0) + delta);
      tx.update(userRef, { balance: nextBal });
      return nextBal;
    });
  }
  const state = readLocal();
  if (!state.users[uid]) throw new Error('ইউজার পাওয়া যায়নি।');
  const nextBal = Math.max(0, state.users[uid].balance + delta);
  state.users[uid] = { ...state.users[uid], balance: nextBal };
  writeLocal(state);
  return nextBal;
}
