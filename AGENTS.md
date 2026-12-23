## Architecture & Security Notes
- **Assets:** Local React image imports for bundled branding instead of external hotlinks.
- **Verification:** Server-side email OTP verification via Brevo HTTP API with HMAC purpose-bound hashes, single-use consumption, and server-enforced expiry.
- **Database Guardrails:** Campus safety enforced at the database trigger level alongside client validation; schema changes managed through controlled migrations (`supabase/` / `drizzle/`).
- **Privacy:** Daily votes remain immutable with vote-gated aggregate counts.
- **PWA & Release Hygiene:** Manifest-only install support (no offline service worker cache), zero secrets in git, and non-destructive branch updates.
