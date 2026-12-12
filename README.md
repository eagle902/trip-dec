# Paris Trip – offline PWA

A small trip companion for 16–19 Dec 2026: today's plan with "Now / Next", the full 4-day plan, a document vault for visa / passports / tickets, weather, sunrise & sunset, a 5-currency converter (EUR · SAR · USD · MAD · TRY), checklist, emergency numbers, halal food spots and French phrases.

No build step, no frameworks, no accounts, no tracking.

## Privacy – read this first
- **Your documents never go to GitHub.** You add them inside the app on your phone; they're stored in the browser's on-device storage (IndexedDB) and nothing is uploaded anywhere.
- **The code and `data.js` are public** when hosted on GitHub Pages (free Pages needs a public repo). `data.js` holds the plan and the apartment's public contact details – **don't put booking numbers, names or passport details in it.**
- The only network calls are weather (api.open-meteo.com) and exchange rates (open.er-api.com). Both are cached so the app keeps working offline.

## 1. Put it on GitHub Pages (5 minutes)
1. Sign in at github.com → **New repository** → pick a name (e.g. `trip`) → **Public** → Create.
2. On the empty repo page click **"uploading an existing file"**, drag in **all files and folders** from this zip (`index.html`, `app.js`, `data.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `icons/`, `vendor/`) → **Commit changes**.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → **Save**.
4. After ~1 minute your app is at `https://<your-username>.github.io/<repo-name>/`.

## 2. Install on GrapheneOS
1. Open the link in **Vanadium** (GrapheneOS's browser).
2. Menu **⋮ → Install app** (or *Add to Home screen*). It now opens full-screen like an app.
3. Open it once while online so it caches everything (and weather / rates).
4. Go to **Docs → ＋ Add** and add your Schengen visa, passports, flight tickets, apartment booking, Eiffel / Louvre / Notre-Dame tickets (PDF or photos). PDFs open inside the app, offline – handy for QR codes at gates.
5. Tap **Export backup** once and keep the file on the phone.

**Keep in mind**
- Don't use "Clear site data" for this site in Vanadium – that deletes the stored documents (use your backup to restore).
- Location/map buttons use `geo:` links – install **Organic Maps** or **OsmAnd** (F-Droid / Accrescent / Play) and download the Paris map for offline navigation. The "OSM" button opens OpenStreetMap in the browser.
- The 🔊 phrase button needs a French text-to-speech voice (e.g. RHVoice); otherwise just read the pronunciation.

## Changing things
- Edit the plan, places, checklist or food list in **`data.js`**.
- After any change, bump `VERSION` in **`sw.js`** (e.g. `paris-v2`) and upload again; on the phone use **More → Check for app update** and reopen the app.

## Credits
PDF rendering: Mozilla pdf.js (Apache 2.0, see `vendor/PDFJS-LICENSE`). Weather: Open-Meteo. Rates: ExchangeRate-API (open.er-api.com).
