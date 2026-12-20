# Lichtblick

Lichtblick ist ein Foto-Tagebuch fürs Handy. Nimm Fotos auf, schreibe Titel und Untertitel, ordne sie Kategorien zu und suche nach Namen oder Zeiten. Alle Fotos bleiben auf deinem Gerät. Backups kannst du als Datei exportieren und wieder importieren.

## Download

- **Android-APK:** [Lichtblick.apk herunterladen](https://github.com/INDDYtran/Lichtblick/releases/latest/download/Lichtblick.apk)

## Als Web-App starten

```bash
npm install
npm run dev
```

## APK selbst bauen

```bash
npm install
npm run android:apk
```

Die APK liegt danach unter `android/app/build/outputs/apk/debug/app-debug.apk`.

Die APK von GitHub wird mit einem festen Release-Schlüssel signiert. Ein neuer Build lässt sich deshalb über die alte App installieren. Der Schlüssel liegt in den GitHub-Secrets `RELEASE_KEYSTORE_BASE64` und `RELEASE_KEYSTORE_PASSWORD`.

## Technik

React, TypeScript, Vite, IndexedDB und Capacitor.
