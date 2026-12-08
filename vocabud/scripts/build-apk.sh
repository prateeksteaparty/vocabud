#!/usr/bin/env bash
# Build the VocaBud APK on this machine, then share it over Wi-Fi so your tablet can download it.
#   bash scripts/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only || echo "(couldn't pull, building what's here)"
npm install --no-audit --no-fund

mkdir -p builds
OUT="builds/vocabud-$(date +%Y%m%d-%H%M).apk"
# --local builds on this computer instead of Expo's cloud. Your EAS login supplies the signing key,
# so new builds install over the old app and keep your words.
npx eas-cli@latest build --platform android --profile preview --local --non-interactive --output "$OUT"

echo
echo "Built: $(pwd)/$OUT"
IP=$(hostname -I | awk '{print $1}')
echo "On your tablet (same Wi-Fi), open:  http://$IP:8000/$(basename "$OUT")"
echo "Press Ctrl+C here when the download has finished."
cd builds && python3 -m http.server 8000
