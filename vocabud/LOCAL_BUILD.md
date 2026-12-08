# Build the APK on your own Linux / WSL2 machine

No cloud queue, and it doesn't use up your free EAS builds. The first build takes about 15–25 minutes
because it downloads everything; after that, builds take about 5–10 minutes.
You need about 15 GB of free disk space.

## 0. Only if you're on WSL2: give Linux enough memory, and let your tablet reach it

WSL2 only gets half your RAM by default (about 5 GB), which isn't enough. On **Windows**, open PowerShell and run:

```powershell
notepad "$env:USERPROFILE\.wslconfig"
```

Paste this, save, and close Notepad:

```ini
[wsl2]
memory=8GB
swap=8GB
processors=4
networkingMode=mirrored
```

Then restart WSL from PowerShell with `wsl --shutdown`, and open Ubuntu again.
(`networkingMode=mirrored` lets your tablet download the APK straight from Linux over Wi-Fi. If Windows asks to allow Python through the firewall, click Allow on **Private networks**.)

## 1. One-time setup

```bash
cd ~/vocabud/vocabud        # wherever you cloned it; the folder that has package.json
git pull
bash scripts/setup-local-build.sh
source ~/.bashrc
npx eas-cli@latest login    # skip this if you're already logged in
```

This installs Java 17, the Android SDK command-line tools (no Android Studio), the NDK, and Node if it's missing.
It also caps Gradle at 4 GB of memory so the build fits in 10 GB of RAM.

## 2. Build (every time you want a new version)

```bash
bash scripts/build-apk.sh
```

It pulls the latest code, builds `builds/vocabud-<date>.apk`, then prints a link like
`http://192.168.1.20:8000/vocabud-20261208-1730.apk`.

## 3. Install it on your tablet or phone

1. Make sure the tablet is on the same Wi-Fi as the computer.
2. Open that link in Chrome or Samsung Internet on the tablet, and download the file.
3. Tap the downloaded file and choose Install. The first time, Android asks you to allow installs from your browser; allow it.
4. Back on the computer, press Ctrl+C to stop sharing.

New builds install over the old app and keep your words and progress, because the signing key comes from your Expo account.

**If the link won't open on the tablet:** copy the APK to Windows and send it another way (Quick Share, USB cable or Google Drive):

```bash
cp builds/*.apk /mnt/c/Users/$(cmd.exe /c "echo %USERNAME%" 2>/dev/null | tr -d '\r')/Downloads/
```

## If something goes wrong

- **"Gradle daemon disappeared" / the build gets killed:** it ran out of memory. Close other apps, check step 0, and run it again.
- **"SDK location not found" or "JAVA_HOME is not set":** open a new terminal, or run `source ~/.bashrc`, and try again.
- **"credentials" error:** run one cloud build first (`npx eas-cli@latest build -p android --profile preview`) so Expo creates your signing key, then use local builds after that.
- **It asks you to commit changes:** run `git stash`, or commit your edits, and run the build again.
