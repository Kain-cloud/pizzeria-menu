# Pizzeria Ardi - Digital Menu & Admin Panel

A modern, offline-capable digital restaurant menu with a built-in admin panel, real-time updates, and AI translations.

## Features

**For Customers:**
- 📱 Responsive, app-like mobile experience
- 🌐 Multi-language support (Albanian, English, Italian, Spanish)
- 📶 Offline caching (works even with poor restaurant Wi-Fi)
- 🔍 Fast client-side search across languages

**For Admins:**
- 🔐 Secure admin panel (accessible at `/admin`)
- 🍕 Manage categories and menu items
- 🖼️ Image upload directly to Supabase Storage
- ✨ Auto-translate dishes into Italian and Spanish using Gemini AI
- 📊 Analytics dashboard tracking dish views and category popularity
- 🔄 Real-time live sync to connected customer menus

## Setup & Installation

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env` file in the root based on `.env.example`:
   ```env
   VITE_SUPABASE_URL=your-supabase-project-url
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   The Gemini API key is **not** a client variable. It is consumed only by the
   Cloudflare Pages Function at `functions/api/translate.js`. For local testing
   of the Function, create a `.dev.vars` file (gitignored):
   ```env
   GEMINI_API_KEY=your-gemini-api-key
   SUPABASE_URL=your-supabase-project-url
   SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   and run `npm run build && npx wrangler pages dev dist`.

   On Cloudflare Pages, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as
   build environment variables, and `GEMINI_API_KEY`, `SUPABASE_URL`,
   `SUPABASE_ANON_KEY` as secrets for the Function (Functions cannot read
   `VITE_`-prefixed build vars at runtime, so the Supabase pair is duplicated).

3. **Supabase Setup:**
   Run the SQL commands found in `supabase/schema.sql` in your Supabase SQL Editor. This will set up:
   - `categories`, `menu_items`, and `menu_views` tables
   - Row Level Security (RLS) policies
   - Real-time subscriptions

4. **Storage Bucket:**
   In the Supabase Dashboard, go to **Storage** and create a new bucket named `menu-images`. Set it to **Public**.

5. **Initial Data (Optional):**
   To populate initial categories, run:
   ```bash
   node setup-data.js
   ```

6. **Start the Development Server:**
   ```bash
   npm run dev
   ```

## Tech Stack

- **Framework:** React + Vite
- **Styling:** Tailwind CSS
- **State Management:** Zustand
- **Database/Auth/Storage:** Supabase
- **AI/LLM:** Google Gemini API (server-side, via Cloudflare Pages Function)
- **i18n:** react-i18next
