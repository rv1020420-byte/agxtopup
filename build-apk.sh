#!/usr/bin/env bash
set -euo pipefail

# AGXTOPUP Android APK Build Script (Linux / macOS)
# প্রয়োজন: Node.js 20+, Java JDK 17+, Android SDK

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

echo "1) ওয়েব অ্যাপ বিল্ড হচ্ছে (npm run build)..."
npm install
npm run build

echo "2) Capacitor প্যাকেজ সেটআপ হচ্ছে..."
if [ ! -f "capacitor.config.json" ]; then
  cp apk-build/capacitor.config.json capacitor.config.json
fi
npm install @capacitor/core @capacitor/cli @capacitor/android

if [ ! -d "android" ]; then
  npx cap add android
fi

echo "3) ওয়েব বিল্ড Android প্রজেক্টে কপি হচ্ছে..."
npx cap sync android

echo "4) APK কম্পাইল হচ্ছে (Debug APK)..."
cd android
chmod +x ./gradlew
./gradlew assembleDebug

OUT_DIR="$ROOT_DIR/apk-build/output"
mkdir -p "$OUT_DIR"
cp app/build/outputs/apk/debug/app-debug.apk "$OUT_DIR/AGXTOPUP-debug.apk"

echo "✅ APK তৈরি হয়েছে: $OUT_DIR/AGXTOPUP-debug.apk"
