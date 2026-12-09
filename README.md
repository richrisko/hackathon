# Quizvy

Quizvy is a Czech-language online-safety chat simulation. It runs with Node.js built-ins only; there are no packages to install. Add your logo as `Quizvy.png` in the project root to show it in the app.

## Run locally

1. Install a current Node.js LTS release.
2. Copy `.env.example` to `.env`.
3. Set a private `ADMIN_USERNAME` and a long, unique `ADMIN_PASSWORD` in `.env`.
4. From this folder, run:

   ```text
   node start.js
   ```

5. Open `http://localhost:3000`. The presenter dashboard is at `http://localhost:3000/admin`; do not open `admin.html` directly as a file, because sign-in and result deletion use the server API.

The server listens on `0.0.0.0:3000` by default. Change `PORT` or `HOST` in `.env` if needed. Results are stored in `data/results.json`; the `data` folder and `.env` are excluded from Git.

## Hosting

The API requires the Node.js server in `start.js`; a static Cloudflare Worker on a `workers.dev` URL does not provide these `/api/...` routes. To deploy with Render, create a Blueprint from this repository and let Render use `render.yaml`. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` as private environment variables in Render, then open `/admin` on the Render service URL (not the old `workers.dev` URL). Do not put credentials in the repository.

The included Render service uses its local filesystem for `data/results.json`. Render's free service has ephemeral storage, so results can be lost when the service restarts or is redeployed; use persistent storage if results must be retained. For any Node.js host, set `NODE_ENV=production` when HTTPS is enabled so the admin session cookie is marked `Secure`.

Each page load creates a separate anonymous simulation attempt. The presenter dashboard can review individual multiple-choice answers and aggregate outcomes after signing in. The app does not collect participant names, email addresses, or free-form answers.

## Local UI settings

The Discord simulation's server warning is fixed in `state.js`. To add its notification sounds, place `Shadowking.mp3` or `Shadowking.ogg` and `Servernotification.mp3` or `Servernotification.ogg` in the project root beside `discord.html`. If both formats are present for a sound, MP3 is tried first. The BedWars page still lets players choose, preview, or reset the bed-break sound; that sound is stored in the browser's IndexedDB.

The Discord simulation can use `shadowking.png`, `Kuba_CZ.jpg`, `Terka2011.png`, `Panraketka.png`, `Honkajda.png`, and `Taxikar.png` from the project root for profile pictures; missing images fall back to initials. The BedWars “JEDEME!” banner is shown at most three times per browser tab.

## BedWars game lock

In `index.html`, once the in-game predator chat sends the external invite (the step that links to `discord.html`), the BedWars game is locked for the whole browser session: the player can no longer start a new round, even after a page refresh. The lock state lives in `sessionStorage`, so it survives refreshes but is per-tab — on a shared classroom device, closing the tab fully resets the game.
