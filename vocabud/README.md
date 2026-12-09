# VocaBuddy

A cosy, subscription-free vocab app for Android (phone and tablet). Learn **German** (default) or **UK English**.

- **Continue with Google** sign-in (free, see [GOOGLE_LOGIN.md](GOOGLE_LOGIN.md) to switch it on)
- Quick welcome questions: why you're learning, your level, and a daily goal
- **Collections**: 22 ready-made decks, over 3,000 words. German levels A1 (650), A2 (556), B1 (685), B2 (435) and C1 (406), unofficial lists with original example sentences, plus themes like verbs, food, travel and feelings. Tap a deck to see every word, then add it with one tap
- Flashcards with an example sentence: tap anywhere to reveal, swipe right if you knew it, left if not
- Smart repeats: missed words come back in the same session; known words return after 1, 3, 7, 14, 30 and 60 days
- **Stats**: streak, best streak, daily goal, 14-day chart, progress per collection
- 🔊 reads each card in a native voice; 🎙 opens a free AI tutor (Google Gemini) you can talk to. German parts of an answer are spoken in a German voice, English parts in a British voice. Switch the mic between English and German
- Fill-the-gap cards: English meaning, a picture and the German sentence with a gap. Tap (or Reveal) flips the card, fills the gap and reads the German sentence aloud. With a Gemini key, each card also gets an English translation and a better picture (fetched once, then saved)
- **My collections**: make your own decks and add words by hand. Type a word and tap ✨ AI to fill in the meaning and an example sentence
- Pictures: Microsoft Fluent Emoji 3D illustrations (MIT licence), downloaded once and cached
- Practice reminders: a welcome notification on sign-up, then a nudge every 4 hours (not between 22:00 and 08:00)
- Full screen: the Android back/home bar hides (swipe up from the bottom to show it)

Tip for the best voices on Samsung: Settings → General management → Text-to-speech → set **Google** as the engine, then download the German (Deutschland) and English (UK) voices.
- Import your own CSV too

Everything is stored on your device.

## CSV format

First row is a header. Columns can be in any order; `sentence` is optional.
German headers work too (`Wort;Bedeutung;Satz`), and so do `;` separators from German Excel.
For German nouns, put the article in the word (`der Regenschirm`). The tutor always tells you der/die/das anyway.
Save as **CSV UTF-8** if you can; older "CSV (Trennzeichen-getrennt)" files are handled as well.

```csv
word,meaning,sentence
der Regenschirm,umbrella,"Vergiss deinen Regenschirm nicht, es regnet."
aufräumen,to tidy up,"Ich muss heute mein Zimmer aufräumen."
```

UK English example:

```csv
word,meaning,sentence
knackered,very tired,"After the night shift I was absolutely knackered."
skint,having no money,"I can't come out tonight, I'm skint until payday."
```

Tip: in Google Sheets or Excel, make three columns, then File > Download > CSV. Put a sentence in quotes if it contains a comma.
See `sample-uk-vocab.csv` for a full example.

## Build the APK (one-time setup, about 20 minutes)

You build in Expo's cloud for free, so you don't need Android Studio. Do this on your Linux/WSL2 machine.

1. Install Node.js 20 or newer: `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs`
2. Make a free account at https://expo.dev/signup
3. In this folder, run:
   ```bash
   npm install
   npx eas-cli@latest login
   npx eas-cli@latest build -p android --profile preview
   ```
   Say **yes** when it asks to create a project and to generate a new Android keystore.
4. After ~10–15 minutes it prints a link and a QR code. Open the link on your Samsung phone or tablet, download the `.apk`, and tap it.
5. Android will ask to allow installing from your browser ("Install unknown apps"). Allow it, then install.

To update the app later: change the code, bump `versionCode` in `app.json`, and run step 3 again. Installing the new APK keeps your words.

**Faster: build on your own Linux / WSL2 machine** with no queue. See [LOCAL_BUILD.md](LOCAL_BUILD.md): run `bash scripts/setup-local-build.sh` once, then `bash scripts/build-apk.sh`.

## Turning on the AI tutor (free)

The tutor uses Google Gemini's free tier. No card, no subscription.

1. Go to https://aistudio.google.com/apikey and sign in with your Google account.
2. Tap **Create API key** (accept the terms if asked) and copy the key. It starts with `AIza`.
3. In VocaBud tap ⚙︎, paste the key and tap Save. It's stored in the phone's encrypted keystore.

Models in Settings:
- **Gemini 3.8 Flash** (default): best explanations.
- **Gemini 3.5 Flash-Lite**: faster, with a bigger free daily allowance.

If the free daily limit runs out, the app switches to Flash-Lite automatically. Limits reset each day; you can see yours at https://aistudio.google.com/rate-limit.
On the free tier Google may use what you ask to improve its products, so keep questions about vocab, not personal stuff.

Voice input uses your phone's built-in Google speech recognition (free). Spoken replies use the phone's text-to-speech (free). For the nicest British voice: Settings > General management > Text-to-speech > Google > English (United Kingdom).

## Publishing on Google Play (optional, later)

1. Pay the one-time $25 Google Play developer fee at https://play.google.com/console
2. `npx eas-cli@latest build -p android --profile production` (makes an `.aab`)
3. Upload it in Play Console (or `npx eas-cli@latest submit -p android`)

Note: a published app with the key typed in by each user is fine for personal use. If other people will use it, put the AI call behind a small server so your key isn't shared.

## Developing

```bash
npm install
npx eas-cli@latest build -p android --profile development   # one time, installs a dev app on your phone
npx expo start                                              # live reload while you edit
```

Expo Go won't work for this app because speech recognition needs native code; use the development build above.

Code map: `src/screens` (Home, Study, Settings), `src/components/SwipeCard.tsx` (the card), `src/components/VoiceAssistant.tsx` (mic + tutor), `src/ai.ts` (Gemini call), `src/speech.ts` (voices), `src/collections` (decks; level lists in `data/` as `word|meaning|sentence` lines), `src/csv.ts` (import), `src/srs.ts` (review schedule), `src/theme.ts` (colours).
