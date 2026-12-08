# Turn on "Continue with Google" (free, about 10 minutes)

The app uses Google's own sign-in, so there's no Firebase and no server, and it costs nothing.
You only need to tell Google "this app, signed with this key, is allowed to ask people to sign in".
You do this once. **You don't need to rebuild the app afterwards**, because the setting lives on Google's side.

Until you do it, the app shows "Google sign-in isn't switched on for this build yet" with a
"Continue without signing in" link, so you can still use it.

## 1. Get your app's SHA-1 fingerprint

On your Linux machine, in the `vocabud` folder (the one with `package.json`):

```bash
npx eas-cli@latest credentials -p android
```

Choose the **preview** build profile, then look for **SHA1 Fingerprint** under the keystore.
Copy it. It looks like `AB:CD:12:...` (20 pairs).
(Local builds and cloud builds use the same key, so one fingerprint covers both.)

## 2. Create the Google project

1. Go to https://console.cloud.google.com and sign in with your Google account.
2. At the top, click the project picker, then **New project**. Name it `VocaBuddy` and click **Create**, then select it.
3. Open the menu (☰), then **APIs & Services**, then **OAuth consent screen** (it may be called **Google Auth Platform**). Click **Get started**.
   - App name: `VocaBuddy`. User support email: your Gmail.
   - Audience: **External**.
   - Contact email: your Gmail. Agree to the policy and click **Create**.
4. Go to **Audience** and click **Publish app**, so anyone can sign in, not only test users.
   (VocaBuddy only asks for name, email and photo, so Google doesn't need to review it.)

## 3. Add the Android client

1. Go to **Clients** (or **Credentials**), then **Create client**.
2. Application type: **Android**.
3. Package name: `com.vocabud.app`
4. SHA-1 certificate fingerprint: paste the one from step 1.
5. Click **Create**.

Wait about 5 minutes, then open VocaBuddy and tap **Continue with Google**. Done!

## If it still says it isn't switched on

- Check the package name is exactly `com.vocabud.app` (it stays the same even though the app is now called VocaBuddy, so your words carry over).
- Check you copied the SHA-1 for the **preview** profile, the one you build with.
- If you ever put the app on Google Play, Play re-signs it with a different key. Add a second Android client with the SHA-1 shown in Play Console, under **Test and release > App integrity**.
