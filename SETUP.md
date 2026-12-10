# Study buddy setup (about 10 minutes, free)

Until this is done the app works as before, saving to your browser only.
To try the buddy features first, open the app with `?demo` on the end of the URL.

1. Go to https://console.firebase.google.com and create a project
   (Google Analytics not needed).
2. **Authentication** → Get started → Sign-in method → enable **Google**.
3. **Authentication** → Settings → Authorized domains → add
   `vidyasagar17.github.io`.
4. **Firestore Database** → Create database → production mode.
5. **Firestore** → Rules → paste the contents of `firestore.rules`, replace the
   two example emails with yours and your friend's Google emails → Publish.
6. **Project settings** → Your apps → Web (`</>`) → register the app, then copy
   the `firebaseConfig` values into `src/firebaseConfig.js`.
7. Commit and push to `main`. GitHub Pages redeploys automatically.

Open the site in the browser that already has your tasks and sign in first time
there — they're copied into your shared board.

The web config is safe to commit. Your emails only need to be in the rules in
the Firebase console, not in this repo.
