import { LegalDocKey, Product, RecentOrderRecord, StoreSettings } from '../types/store';

export const GENERATED_MEDIA = {
  heroTopup: '/src/assets/images/hero_banner_topup_1797864115008.jpg',
  heroFlash: '/src/assets/images/hero_banner_flash_1797864114818.jpg',
  heroMembership: '/src/assets/images/hero_banner_membership_1797864114160.jpg',
  productDiamonds: '/src/assets/images/product_uid_diamonds_1797864117230.jpg',
  productMembership: '/src/assets/images/product_membership_offer_1797864118301.jpg',
  productVoucher: '/src/assets/images/product_voucher_code_1797864118317.jpg',
} as const;

export interface DefaultSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetProductId?: string;
}

export const DEFAULT_SLIDES: DefaultSlide[] = [
  {
    id: 'slide-1',
    imageUrl: GENERATED_MEDIA.heroTopup,
    title: 'বিকাশ থেকে পেমেন্ট করুন',
    subtitle: 'বিকাশ "পেমেন্ট" ও নগদ "সেন্ড মানি" — অ্যাডমিন কনফার্মে দ্রুত ডেলিভারি',
    ctaLabel: 'অ্যাড মানি করুন',
  },
  {
    id: 'slide-2',
    imageUrl: GENERATED_MEDIA.heroFlash,
    title: 'ফ্ল্যাশ সেলে ১০% ছাড়',
    subtitle: 'FF Account Like সহ বিশেষ অফার প্যাকেজে সীমিত সময়ের মূল্যছাড়',
    ctaLabel: 'অফার দেখুন',
    targetProductId: 'ff-account-like',
  },
  {
    id: 'slide-3',
    imageUrl: GENERATED_MEDIA.heroMembership,
    title: 'ডায়মন্ড, উইকলি ও মান্থলি',
    subtitle: 'সঠিক UID দিন আর নিশ্চিন্তে Bangladesh সার্ভারের টপ-আপ নিন',
    ctaLabel: 'টপ-আপ করুন',
    targetProductId: 'uid-topup-bd',
  },
];

const COMMON_UID_TERMS = [
  'শুধুমাত্র Bangladesh সার্ভারের Player ID/UID দিয়ে টপ আপ হবে।',
  'ভুল Player ID দিলে কর্তৃপক্ষ দায়ী নয়।',
  "পেমেন্ট শুধু বিকাশ 'পেমেন্ট' অথবা নগদ 'সেন্ড মানি' দিয়ে হবে, মোবাইল রিচার্জ গ্রহণযোগ্য নয়।",
  'সমস্যা হলে ৩ দিনের মধ্যে জানান ও পেমেন্টের স্ক্রিনশট রাখুন।',
];

const COMMON_CODE_TERMS = [
  'এই প্যাকেজটি রিডিম কোড দিয়ে ডেলিভারি করা হবে — কোনো Player UID লাগবে না।',
  'অ্যাডমিন অর্ডার কনফার্ম করলে "আমার অর্ডার" পেজে রিডিম কোড দেখা যাবে।',
  'একবার কোড দেখানো হলে তা ফেরত বা পরিবর্তনযোগ্য নয়।',
  'সমস্যা হলে ৩ দিনের মধ্যে পেমেন্ট স্ক্রিনশটসহ সাপোর্টে যোগাযোগ করুন।',
];

export const DEFAULT_PRODUCTS: Product[] = [
  // ---- SPECIAL OFFER SECTION ----
  {
    id: 'ff-account-like',
    name: 'FF Account Like',
    badge: '১০% ছাড়',
    section: 'special',
    artworkKey: 'like',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: [
      'সঠিক Bangladesh সার্ভারের Player ID/UID প্রদান করুন।',
      '১৫ বা ৩০ দিনের মধ্যে ধাপে ধাপে লাইক অ্যাকাউন্টে যোগ হবে।',
      "পেমেন্ট শুধু বিকাশ 'পেমেন্ট' অথবা নগদ 'সেন্ড মানি' দিয়ে হবে, মোবাইল রিচার্জ গ্রহণযোগ্য নয়।",
      'ভুল UID দিলে কর্তৃপক্ষ দায়ী থাকবে না।',
    ],
    packages: [
      { id: 'like-3000', name: '3000 Like (১৫ দিন)', price: 135, oldPrice: 150 },
      { id: 'like-6000', name: '6000 Like (৩০ দিন)', price: 270, oldPrice: 300 },
    ],
  },
  {
    id: 'weekly-monthly-offer',
    name: 'Weekly+Monthly Offer',
    badge: 'স্পেশাল অফার',
    section: 'special',
    imageUrl: GENERATED_MEDIA.productMembership,
    artworkKey: 'membership',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: COMMON_UID_TERMS,
    packages: [
      { id: 'offer-weekly-1x', name: 'Weekly 1x', price: 150, stockOut: true },
      { id: 'offer-monthly-1x', name: 'Monthly 1x', price: 770 },
    ],
  },
  {
    id: 'ff-guild-glory',
    name: 'FF GUILD GLORY',
    badge: 'কোড ডেলিভারি',
    section: 'special',
    artworkKey: 'guild',
    deliveryType: 'code',
    inputType: 'none',
    terms: [
      'অর্ডার কনফার্ম হলে গিল্ড গ্লোরি কোড/নির্দেশনা "আমার অর্ডার" পেজে পাবেন।',
      'কোনো Player UID লাগবে না।',
      'কোড ব্যবহৃত হওয়ার পর পরিবর্তন বা রিফান্ড প্রযোজ্য নয়।',
      'সমস্যা হলে ৩ দিনের মধ্যে সাপোর্টে যোগাযোগ করুন।',
    ],
    packages: [
      { id: 'guild-1-basic', name: '1 BASIC (৪টি বট)', price: 130 },
      { id: 'guild-2-basic', name: '2 BASIC (৮টি বট)', price: 250 },
      { id: 'guild-5-basic', name: '5 BASIC (২০টি বট)', price: 560 },
      { id: 'guild-10-basic', name: '10 BASIC (৪০টি বট)', price: 1050 },
    ],
  },

  // ---- FREE FIRE TOP-UP SECTION ----
  {
    id: 'uid-topup-bd',
    name: 'UID Topup [BD]',
    badge: 'জনপ্রিয়',
    section: 'topup',
    imageUrl: GENERATED_MEDIA.productDiamonds,
    artworkKey: 'diamonds',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: COMMON_UID_TERMS,
    packages: [
      { id: 'uid-weekly', name: 'Weekly Membership', price: 158 },
      { id: 'uid-monthly', name: 'Monthly Membership', price: 780 },
      { id: 'uid-25', name: '25 Diamond', price: 20 },
      { id: 'uid-50', name: '50 Diamond', price: 36 },
      { id: 'uid-115', name: '115 Diamond', price: 78 },
      { id: 'uid-240', name: '240 Diamond', price: 160 },
      { id: 'uid-355', name: '355 Diamond', price: 235 },
      { id: 'uid-480', name: '480 Diamond', price: 310 },
      { id: 'uid-505', name: '505 Diamond', price: 330 },
      { id: 'uid-610', name: '610 Diamond', price: 400 },
      { id: 'uid-850', name: '850 Diamond', price: 550 },
      { id: 'uid-1240', name: '1240 Diamond', price: 790 },
      { id: 'uid-1850', name: '1850 Diamond', price: 1200 },
      { id: 'uid-2530', name: '2530 Diamond', price: 1600 },
      { id: 'uid-5060', name: '5060 Diamond', price: 3200 },
      { id: 'uid-10120', name: '10120 Diamond', price: 6390 },
    ],
  },
  {
    id: 'weekly-monthly-combo',
    name: 'Weekly/Monthly Combo',
    badge: 'UID টপ-আপ',
    section: 'topup',
    imageUrl: GENERATED_MEDIA.productMembership,
    artworkKey: 'membership',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: COMMON_UID_TERMS,
    packages: [
      { id: 'combo-weekly', name: 'Weekly', price: 158 },
      { id: 'combo-monthly', name: 'Monthly', price: 780 },
    ],
  },
  {
    id: 'weekly-lite-bd',
    name: 'Weekly Lite [BD]',
    badge: 'বাজেট প্যাক',
    section: 'topup',
    artworkKey: 'weekly-lite',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: COMMON_UID_TERMS,
    packages: [{ id: 'weekly-lite-1x', name: 'Weekly Lite 1x', price: 45 }],
  },
  {
    id: 'level-up-packages',
    name: 'Level Up Packages',
    badge: 'লেভেল আপ',
    section: 'topup',
    artworkKey: 'levelup',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: [
      'যে লেভেল প্যাকেজ কিনবেন, আপনার আইডি অন্তত সেই লেভেলে থাকতে হবে।',
      'আগে নেওয়া লেভেল প্যাকেজ পুনরায় নেওয়া যাবে না।',
      ...COMMON_UID_TERMS,
    ],
    packages: [
      { id: 'level-6', name: 'Level 6', price: 30 },
      { id: 'level-10', name: 'Level 10', price: 45 },
      { id: 'level-15', name: 'Level 15', price: 60 },
      { id: 'level-20', name: 'Level 20', price: 75 },
      { id: 'level-25', name: 'Level 25', price: 90 },
      { id: 'level-30', name: 'Level 30', price: 100 },
    ],
  },
  {
    id: 'ff-airdrop',
    name: 'Free Fire Airdrop (ID Pass)',
    badge: 'স্টক আউট',
    section: 'topup',
    artworkKey: 'airdrop',
    deliveryType: 'uid',
    inputType: 'uid',
    terms: [
      'এয়ারড্রপের সময় শেষ হওয়ার আগেই অর্ডার করুন।',
      ...COMMON_UID_TERMS,
    ],
    packages: [{ id: 'airdrop-099', name: '0.99$ [90 BDT] Airdrop', price: 143, stockOut: true }],
  },
  {
    id: 'unipin-voucher-bd',
    name: 'Unipin Voucher [BD]',
    badge: 'কোড ডেলিভারি',
    section: 'topup',
    imageUrl: GENERATED_MEDIA.productVoucher,
    artworkKey: 'voucher',
    deliveryType: 'code',
    inputType: 'none',
    hasQty: true,
    terms: COMMON_CODE_TERMS,
    packages: [
      { id: 'unipin-161', name: '161 Voucher', price: 150 },
      { id: 'unipin-800', name: '800 Voucher', price: 755 },
      { id: 'unipin-20', name: '20 Voucher', price: 22 },
      { id: 'unipin-36', name: '36 Voucher', price: 37 },
      { id: 'unipin-80', name: '80 Voucher', price: 78 },
      { id: 'unipin-160', name: '160 Voucher', price: 152 },
      { id: 'unipin-405', name: '405 Voucher', price: 382 },
      { id: 'unipin-810', name: '810 Voucher', price: 752 },
      { id: 'unipin-1625', name: '1625 Voucher', price: 1530 },
    ],
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  noticeText: "বিকাশ থেকে 'পেমেন্ট' ও নগদ থেকে 'সেন্ড মানি' করুন • মোবাইল রিচার্জ গ্রহণযোগ্য নয় • ১৮ বছরের নিচে নয়",
  bannerUrls: [],
  tutorialYoutubeId: '',
  whatsapp: '8801301563314',
  telegram: 'https://t.me/agxtopup69',
  facebook: '',
  youtube: '',
  supportHours: 'সকাল ১০টা থেকে রাত ১২টা',
  bkashNumber: '01301563314',
  nagadNumber: '01301563314',
  minDeposit: 10,
  maxDeposit: 20000,
};

export const INITIAL_RECENT_ORDERS: RecentOrderRecord[] = [];

export const LEGAL_DOCS: Record<LegalDocKey, { title: string; paragraphs: string[] }> = {
  about: {
    title: 'আমাদের সম্পর্কে',
    paragraphs: [
      'AGXTOPUP বাংলাদেশের ফ্রি ফায়ার গেমারদের জন্য একটি বিশ্বস্ত ও দ্রুত বাংলা গেম টপ-আপ স্টোর। এখানে ডায়মন্ড, উইকলি ও মান্থলি মেম্বারশিপ, লেভেল আপ প্যাকেজ, গিল্ড গ্লোরি এবং ইউনিপিন ভাউচার সহজ ও নিরাপদ পদ্ধতিতে পাওয়া যায়।',
      'প্রতিটি অর্ডার ও ডিপোজিট আমাদের অ্যাডমিন টিম ম্যানুয়ালি যাচাই করে কনফার্ম করে, যাতে আপনার লেনদেন নিরাপদ থাকে।',
    ],
  },
  terms: {
    title: 'শর্তাবলী',
    paragraphs: [
      '১. এই সেবাটি শুধুমাত্র ১৮ বছর বা তার বেশি বয়সী ব্যবহারকারীদের জন্য প্রযোজ্য।',
      '২. শুধুমাত্র Bangladesh সার্ভারের সঠিক Player ID/UID প্রদান করতে হবে। ভুল UID-তে টপ-আপ হয়ে গেলে AGXTOPUP কর্তৃপক্ষ দায়ী থাকবে না।',
      "৩. পেমেন্ট শুধুমাত্র বিকাশ 'পেমেন্ট' অথবা নগদ 'সেন্ড মানি' অপশন থেকে করতে হবে। কোনোভাবেই মোবাইল রিচার্জ গ্রহণযোগ্য নয়।",
      '৪. একই TrxID দুইবার ব্যবহার করা যাবে না। প্রতারণামূলক লেনদেনের চেষ্টা করলে অ্যাকাউন্ট স্থায়ীভাবে বন্ধ করা হতে পারে।',
    ],
  },
  privacy: {
    title: 'গোপনীয়তা নীতি',
    paragraphs: [
      'আপনার Google সাইন-ইন তথ্য (নাম, ইমেইল, প্রোফাইল ছবি) শুধুমাত্র আপনার অ্যাকাউন্ট পরিচালনা, ওয়ালেট ব্যালেন্স ও অর্ডার ইতিহাস সংরক্ষণের কাজে ব্যবহৃত হয়।',
      'সর্বশেষ অর্ডার তালিকায় কাস্টমারের গোপনীয়তা রক্ষার জন্য নামের প্রথম অক্ষর ছাড়া বাকি অংশ ঢেকে দেখানো হয় (যেমন: Ra***)।',
      'আমরা কখনোই আপনার ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করি না।',
    ],
  },
  refund: {
    title: 'রিফান্ড ও রিটার্ন পলিসি',
    paragraphs: [
      'অ্যাডমিন কোনো অর্ডার রিজেক্ট করলে এবং আপনি ওয়ালেট থেকে পেমেন্ট করে থাকলে পুরো টাকা স্বয়ংক্রিয়ভাবে আপনার AGXTOPUP ওয়ালেটে ফেরত দেওয়া হবে।',
      'সফলভাবে ডেলিভারি হওয়া ডায়মন্ড, মেম্বারশিপ বা রিডিম কোড কোনোভাবেই রিফান্ডযোগ্য নয়।',
      'পেমেন্ট সংক্রান্ত যেকোনো সমস্যায় ৩ দিনের মধ্যে পেমেন্টের স্ক্রিনশট ও TrxID সহ সাপোর্টে যোগাযোগ করুন।',
    ],
  },
  delete: {
    title: 'অ্যাকাউন্ট ডিলিট নীতি',
    paragraphs: [
      'আপনি যদি আপনার AGXTOPUP অ্যাকাউন্ট ও সংশ্লিষ্ট তথ্য মুছে ফেলতে চান, তাহলে আপনার নিবন্ধিত ইমেইল থেকে আমাদের অফিসিয়াল WhatsApp বা Telegram সাপোর্টে অনুরোধ পাঠান।',
      'যাচাইয়ের পর ৭ কার্যদিবসের মধ্যে আপনার প্রোফাইল তথ্য স্থায়ীভাবে মুছে ফেলা হবে। পেন্ডিং অর্ডার বা ওয়ালেট ব্যালেন্স থাকলে ডিলিট করার আগে তা নিষ্পত্তি করে নেওয়া হবে।',
    ],
  },
};
