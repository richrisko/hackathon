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

Use a Node.js host with a persistent writable filesystem, configure the admin credentials as environment variables, and put the app behind an HTTPS reverse proxy. Set `NODE_ENV=production` when HTTPS is enabled so the admin session cookie is marked `Secure`. Keep the `data` directory on persistent storage when deploying updates.

Each page load creates a separate anonymous simulation attempt. The presenter dashboard can review individual multiple-choice answers and aggregate outcomes after signing in. The app does not collect participant names, email addresses, or free-form answers.

## Local UI settings

On the Discord simulation page, open the settings gear to edit the server warning and choose or preview a sound for messages from ShadowKing. On the BedWars page, use the gear button to select, preview, or reset the bed-break sound. Audio files are limited to 10 MB and are stored in the browser's IndexedDB; the warning text is stored in local storage. These settings are local to the current browser and are not uploaded.

The Discord simulation can use `shadowking.png`, `Kuba_CZ.jpg`, `Terka2011.png`, `Panraketka.png`, `Honkajda.png`, and `Taxikar.png` from the project root for profile pictures; missing images fall back to initials. The BedWars “JEDEME!” banner is shown at most three times per browser tab.

## BedWars game lock

In `index.html`, once the in-game predator chat sends the external invite (the step that links to `discord.html`), the BedWars game is locked for the whole browser session: the player can no longer start a new round, even after a page refresh. The lock state lives in `sessionStorage`, so it survives refreshes but is per-tab — on a shared classroom device, closing the tab fully resets the game.
