# Afrin AI — Free PWA

A static, installable Progressive Web App. It has no backend, no account, no API key, no analytics, and no external JavaScript dependencies.

## What this free edition does

- Responsive mobile/desktop chat UI
- Saves conversations in the browser's `localStorage` on the current device
- Voice dictation using the browser Web Speech API where supported
- Speech synthesis: double-click/tap an assistant reply to hear it
- Service worker caches the app shell for offline loading
- Installable from supported browsers

## Important AI limitation

This package does **not** include a large language model. Without a server or an AI API, it cannot produce general-purpose AI answers. Its built-in local responder offers simple helper responses and explains this limitation honestly. The interface, voice features, saved chats, and offline app shell work without paid APIs. Voice recognition may use browser/device speech services and may need internet or microphone permission depending on the browser.

## Host free

### GitHub Pages
1. Create a GitHub repository, for example `afrin-ai`.
2. Upload all files and folders from this package to the repository root.
3. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. Wait for deployment and open the Pages URL on Android Chrome.
5. In Chrome, use the browser menu → **Install app** or **Add to Home screen**.

### Vercel
1. Import the repository into Vercel.
2. Framework preset: **Other**.
3. Build command: leave blank. Output directory: `.` (project root).
4. Deploy, open the HTTPS URL, then use the browser menu to install.

No build step or environment variables are required.

## Local preview

Service workers require HTTPS or localhost. For a local preview, run any static file server, such as Python's built-in server (`python -m http.server 8000`) and open `http://localhost:8000`. This is only for preview; hosted static platforms serve it directly.

## Notes

- `localStorage` data belongs to the browser on that device. Clearing site data or changing browsers can remove it.
- The service worker enables offline loading after the first successful online visit. First load requires internet.
- Speech recognition support varies. Chrome on Android commonly supports Web Speech recognition; other browsers may not.
- Speech synthesis is provided by the device/browser's installed voices.
- This is a personal-use starter. Do not store sensitive information in chat history.
