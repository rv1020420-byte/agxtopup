# AGXTOPUP — Android APK তৈরি করার নির্দেশিকা

এই সার্ভার এনভায়রনমেন্টে Java এবং Android SDK ইনস্টল নেই, তাই সরাসরি বাইনারি `.apk` ফাইল এখানে কম্পাইল করা যায়নি। তবে `apk-build/` ফোল্ডারে APK তৈরি করার সব কনফিগ ও অটো-বিল্ড স্ক্রিপ্ট সাজিয়ে দেওয়া হয়েছে।

নিচের যেকোনো **একটি** পদ্ধতিতে খুব সহজে আসল `AGXTOPUP-debug.apk` ফাইল পেয়ে যাবেন:

## পদ্ধতি ১: GitHub Actions দিয়ে স্বয়ংক্রিয় APK (কোনো সফটওয়্যার লাগবে না)
1. প্রজেক্টটি GitHub-এ পুশ করুন।
2. GitHub রিপোজিটরিতে **Actions** ট্যাবে যান।
3. **"Build AGXTOPUP Android APK"** ওয়ার্কফ্লো রান করুন (`.github/workflows/build-apk.yml` আগে থেকেই যোগ করা আছে)।
4. বিল্ড শেষ হলে **Artifacts** থেকে `AGXTOPUP-debug-apk` ডাউনলোড করুন।

## পদ্ধতি ২: PWABuilder দিয়ে অনলাইনে APK তৈরি (সবচেয়ে সহজ)
1. অ্যাপটি পাবলিশ করে লাইভ URL নিন।
2. [pwabuilder.com](https://www.pwabuilder.com/) সাইটে গিয়ে আপনার লাইভ URL বসান।
3. **Package for Stores → Android** নির্বাচন করে সরাসরি `.apk` ও `.aab` ডাউনলোড করুন।
   *(চাইলে `apk-build/twa-manifest.json`-এ `REPLACE_WITH_YOUR_DOMAIN.com` বদলে Bubblewrap দিয়েও বানাতে পারবেন।)*

## পদ্ধতি ৩: নিজের কম্পিউটারে স্ক্রিপ্ট চালিয়ে APK
প্রয়োজন: **Node.js 20+**, **Java JDK 17+**, **Android Studio / Android SDK**।

- **Windows:** `apk-build/build-apk.bat` ফাইলে ডাবল ক্লিক করুন।
- **Linux / macOS:** টার্মিনালে চালান:
  ```bash
  chmod +x apk-build/build-apk.sh
  ./apk-build/build-apk.sh
  ```
বিল্ড শেষে APK পাওয়া যাবে: **`apk-build/output/AGXTOPUP-debug.apk`**।

---
> **Firebase কনফিগ নোট:** APK বিল্ড করার আগে `src/config/firebase.ts`, `src/config/admins.ts` এবং `src/config/telegram.ts`-এ আপনার আসল মানগুলো বসিয়ে নিলে অ্যাপটি সরাসরি লাইভ ডেটাবেজসহ কাজ করবে।
