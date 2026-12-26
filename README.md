# EPILOGUE — Live Viewer & Admin Studio (GitHub Pages + Supabase)

This folder is ready to push directly to **GitHub Pages**!

## Pages
- **`index.html` (Viewer Link — send this to your friend):** Zero editing tabs, zero sliders. Shows a clean **`Tap to Begin`** gate, then runs the Cursor IDE intro → opening quote + song → zoom-out portrait + auto color brush tour. Always loads the **latest live state** from Supabase on every refresh.
- **`admin.html` (Your Private Studio):** Bookmark this for yourself. Change photos/videos, songs, opening quote, custom text, themes, and sliders, then click **`Publish Live`** to update your friend's exact same viewer URL in under a second.

## One-Time Admin Setup (2 Minutes)
1. Open your Supabase project (`epilogue-studio` → `ap-south-1` Mumbai):  
   https://supabase.com/dashboard/project/yfnsctuohqihflmgqvra/auth/users
2. Create **your single Admin user**: **Authentication → Users → Add user → Create new user** (enter your email + strong password, check **Auto Confirm User**).
3. Disable public sign-ups so nobody else can register: **Authentication → Sign In / Providers → Email → turn off Allow new users to sign up**.
4. Open **`admin.html`**, click **`Publish Live`**, sign in with that email/password — ownership is automatically locked to your account!

## Deploy to GitHub Pages
1. Create a GitHub repository and upload all files from this folder (`index.html`, `admin.html`, `style.css`, `script.js`, `supabase-config.js`, `photo.jpg`, `song.mp3`).
2. Go to **Repo Settings → Pages → Source: Deploy from a branch (`main` / root)**.
3. Share **only**: `https://<your-username>.github.io/<repo-name>/`  
   Keep for yourself: `https://<your-username>.github.io/<repo-name>/admin.html`

> **Privacy tip:** `supabase-config.js` only holds the public **publishable** key (safe for frontend code). All write permissions to `reel_state` and the `reel-media` Storage bucket are strictly locked via Row Level Security (RLS) to your claimed `owner_id`.
