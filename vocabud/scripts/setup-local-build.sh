#!/usr/bin/env bash
# One-time setup so you can build the VocaBud APK on this Linux / WSL2 machine
# (no Android Studio, no EAS cloud queue). Safe to run again.
#   bash scripts/setup-local-build.sh
set -euo pipefail

SDK="$HOME/Android/Sdk"
NDK_VERSION="27.1.12297006"   # what Expo SDK 58 / React Native 0.88 use
PLATFORM="android-37"
BUILD_TOOLS="37.0.0"
FALLBACK_TOOLS_ZIP="commandlinetools-linux-13114758_latest.zip"

say() { printf "\n\033[1;33m==> %s\033[0m\n" "$1"; }

say "Installing Java 17, unzip, git (asks for your password)"
sudo apt-get update -y
sudo apt-get install -y openjdk-17-jdk-headless unzip curl git

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  say "Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if [ ! -x "$SDK/cmdline-tools/latest/bin/sdkmanager" ]; then
  say "Downloading Android command-line tools"
  ZIP=$(curl -fsSL https://developer.android.com/studio 2>/dev/null | grep -o 'commandlinetools-linux-[0-9]*_latest\.zip' | head -1 || true)
  ZIP=${ZIP:-$FALLBACK_TOOLS_ZIP}
  mkdir -p "$SDK/cmdline-tools"
  TMP=$(mktemp -d)
  curl -fL "https://dl.google.com/android/repository/$ZIP" -o "$TMP/tools.zip"
  unzip -q "$TMP/tools.zip" -d "$TMP"
  rm -rf "$SDK/cmdline-tools/latest"
  mv "$TMP/cmdline-tools" "$SDK/cmdline-tools/latest"
  rm -rf "$TMP"
fi

say "Adding Android + Java settings to ~/.bashrc"
JAVA_HOME_PATH=$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")
if ! grep -q "# >>> vocabud android >>>" "$HOME/.bashrc"; then
  cat >> "$HOME/.bashrc" <<RC
# >>> vocabud android >>>
export JAVA_HOME="$JAVA_HOME_PATH"
export ANDROID_HOME="$SDK"
export ANDROID_SDK_ROOT="$SDK"
export PATH="\$PATH:\$ANDROID_HOME/cmdline-tools/latest/bin:\$ANDROID_HOME/platform-tools"
# <<< vocabud android <<<
RC
fi
export JAVA_HOME="$JAVA_HOME_PATH" ANDROID_HOME="$SDK" ANDROID_SDK_ROOT="$SDK"
export PATH="$PATH:$SDK/cmdline-tools/latest/bin:$SDK/platform-tools"

say "Installing Android SDK pieces (a few GB, takes a while)"
yes | sdkmanager --licenses >/dev/null || true
# Package names change between Android releases (e.g. android-37 vs android-37.0),
# so look up what Google actually offers and pick the closest match.
LIST=$(sdkmanager --list 2>/dev/null | awk -F'|' '{gsub(/ /,"",$1); print $1}' | sort -u)
pick() { # pick <prefix> <wanted>: exact match, else newest that starts with wanted, else newest with prefix
  local prefix="$1" want="$2" hit
  hit=$(echo "$LIST" | grep -x "$prefix;$want" | head -1)
  [ -z "$hit" ] && hit=$(echo "$LIST" | grep "^$prefix;$want" | grep -vi "rc\|preview\|ext" | sort -V | tail -1)
  [ -z "$hit" ] && hit=$(echo "$LIST" | grep "^$prefix;" | grep -vi "rc\|preview\|ext" | sort -V | tail -1)
  echo "$hit"
}
PLAT_PKG=$(pick platforms "$PLATFORM")
TOOLS_PKG=$(pick build-tools "$BUILD_TOOLS")
echo "Using: $PLAT_PKG, $TOOLS_PKG, ndk;$NDK_VERSION"
sdkmanager "platform-tools" "cmake;3.22.1" "ndk;$NDK_VERSION"
# If these two don't match exactly, the build downloads the right ones itself (licenses are accepted above).
sdkmanager "$PLAT_PKG" "$TOOLS_PKG" || echo "(Skipped $PLAT_PKG / $TOOLS_PKG; the build will fetch what it needs.)"

say "Limiting Gradle memory so 10 GB RAM is enough"
mkdir -p "$HOME/.gradle"
if ! grep -q "org.gradle.jvmargs" "$HOME/.gradle/gradle.properties" 2>/dev/null; then
  cat >> "$HOME/.gradle/gradle.properties" <<'GP'
org.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8
org.gradle.workers.max=3
org.gradle.daemon=true
org.gradle.caching=true
kotlin.daemon.jvmargs=-Xmx2g
GP
fi

say "Installing project packages"
cd "$(dirname "$0")/.."
npm install

say "All set! Open a NEW terminal (or run: source ~/.bashrc), then build with:  bash scripts/build-apk.sh"
