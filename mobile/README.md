# Early Pulse — iOS & Android app

This folder wraps the Early Pulse web app in native iOS and Android shells using
[Capacitor](https://capacitorjs.com). The same HTML/JS runs inside the phone app, and the
model trains on the bundled `www/data/heart.csv`, so it works offline.

```
mobile/
  www/              the web app as the phone loads it (generated, don't edit by hand)
  android/          Android Studio project
  ios/              Xcode project
  prepare.js        copies ../early-pulse.html + data into www/
  capacitor.config.json   app id (com.earlypulse.app) and name
```

Edit the app in `../early-pulse.src.html` (and `../ml.js` for the model), then run:

```
npm run sync
```

## Android → Google Play (works on Windows)

1. Install **Android Studio** (it includes Java and the Android SDK).
2. `npm run android` opens the project. Press ▶ to run on an emulator or a USB-connected phone.
3. Build → Generate Signed Bundle → **Android App Bundle (.aab)**. Create an upload key and back it up.
4. Create a **Google Play Console** developer account (one-time $25 fee).
5. New personal accounts must run a closed test with at least 12 testers for 14 days before production.
6. Fill in the store listing, data-safety form, privacy policy URL, and the **Health apps declaration**.

## iOS → App Store (needs a Mac)

1. On a Mac, install **Xcode**, copy this folder over, run `npm install` then `npm run ios`.
2. Join the **Apple Developer Program** ($99/year).
3. Set your team under Signing & Capabilities, then Product → Archive → Distribute → App Store Connect.
4. Test with TestFlight, then submit for review.
   No Mac? Cloud build services (Codemagic, Ionic Appflow, GitHub Actions macOS runners) can build and upload it.

## Before submitting a health app

- **Both stores review health apps closely.** Apple guideline 1.4.1 and Google Play's health
  policy reject apps that could give inaccurate medical results without clear disclaimers or
  regulatory clearance. Present Early Pulse as an educational and wellness tool, keep the
  "not a medical device, call 911" wording, and don't claim it diagnoses disease.
- **Privacy policy:** required by both stores. Data stays on the device (localStorage) and
  nothing is sent to a server, so say exactly that.
- **App icon and screenshots:** add them with `npx @capacitor/assets generate` (put a 1024×1024
  `assets/icon.png` first) and take screenshots from the emulator or simulator.
- **Real watch data** (next step): the plugins `@capgo/capacitor-health` or
  `capacitor-health-connect` read Apple HealthKit / Android Health Connect. HealthKit apps need an
  extra privacy description and review.
