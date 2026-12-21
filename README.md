# ChitraSetu

**ChitraSetu** — *Every Face, Every Memory.*  
A multi-tenant photography management SaaS for individual photographers and photography studios (**Phases 1, 2 & 3 implementation**).

> All user-facing interface text is in **English only** (`ChitraSetu` — *Every Face, Every Memory.*). Zero Rust. Original root specification files `design-system.json` and `image-manifest.json` remain preserved untouched.

---

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | Description |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run typecheck` | TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | ESLint check |
| `npm test` | Run Vitest unit/security tests |
| `npm run bootstrap:super-admin` | Idempotently bootstrap initial `SUPER_ADMIN` (`mr.yakshu.official@gmail.com`) |

---

## Supabase & Production Setup Checklist

1. **Create a dedicated ChitraSetu Supabase project** (PostgreSQL 17). Do **not** reuse unrelated databases.
2. Copy `.env.example` to `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(server-side only — never expose to browser)*
   - `APP_ENCRYPTION_KEY` *(32-byte base64 key for AES-256-GCM SMTP/storage secret encryption)*
3. **Apply SQL migrations**:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Migrations checked in:
   - `supabase/migrations/20261221000001_initial_schema.sql` — 21 multi-tenant & platform tables, enums, indexes, and triggers.
   - `supabase/migrations/20261221000002_rls_and_storage.sql` — RLS on every table, privilege-escalation trigger, and private Storage bucket `chitrasetu-events`.
   - `supabase/migrations/20261221000003_optional_pgvector_embeddings.sql.disabled` — opt-in template only after model licensing & privacy review.
4. **Configure Auth Providers in Supabase**:
   - Enable **Phone Auth** + an SMS provider (Twilio, MessageBird, Vonage, or Textlocal) for real SMS OTP.
   - Enable **Email Auth** (with confirmation & password recovery).
   - Optional: enable **Google OAuth** for Guest Sign-In and configure server-side Drive API credentials (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
5. **Bootstrap Platform Super Admin (`mr.yakshu.official@gmail.com`)**:
   ```bash
   # Provide password via environment variable only — never commit it!
   BOOTSTRAP_SUPER_ADMIN_EMAIL=mr.yakshu.official@gmail.com \
   BOOTSTRAP_SUPER_ADMIN_PASSWORD='<strong-one-time-password>' \
   npm run bootstrap:super-admin
   ```
   *(Or set `BOOTSTRAP_SUPER_ADMIN_SEND_INVITE=true` to send an invite email via Supabase Auth.)*
6. **Configure Global SMTP** inside `/admin/smtp` (accessible only to `SUPER_ADMIN`):
   - Host, Port, Username, Password (encrypted with AES-256-GCM), Encryption (TLS/SSL/None), Sender Name, Sender Email.
   - Click **Test Connection** and **Send Test** to verify delivery across OTP, verification, password reset, security alerts, invites, event/guest notifications, and announcements.
7. **Run negative RLS checks**:
   ```bash
   supabase test db
   ```

---

## Key Routes

- `/` & `/login` — Phone OTP, Phone+Password, Email+Password, Email OTP, Forgot Password, Onboarding.
- `/dashboard` — Photographer Studio Overview (exact Phase 1 design tokens & charts).
- `/dashboard/events` & `/dashboard/events/[id]` — Event CRUD, multi-function weddings, code-split tabs (`Overview`, `Photos`, `Guest Gallery`, `QR Access`, `Storage`, `Album Selection`, `Settings`), real scannable QR PNG/SVG/Print.
- `/dashboard/storage` — All 7 storage providers (`Google Drive` default/not-configured, `This PC / Local Folder` File System Access API + `webkitdirectory` fallback, `External HDD/SSD`, `NAS`, `S3`, `Custom Endpoint`, `Future Cloud`).
- `/dashboard/library` — Event-scoped photo library, drag/drop, duplicate detection (metadata + SHA-256), bulk ops, upload queue drawer.
- `/dashboard/settings` — Studio profile, theme/sidebar preferences, **Password & Account Security** (Set/Change password).
- `/guest/[slug]` — Isolated mobile-first public guest QR flow with versioned consent, unconfigured Google OAuth honesty, camera permission-on-click, mock match disclaimer, and consent withdrawal/delete.
- `/admin` & `/admin/smtp` — Completely isolated **Platform Super Admin** console & encrypted Global SMTP settings.

---

## Architecture & Security Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Tenant hierarchy, per-event storage isolation, Super Admin isolation, and event-detail performance fixes.
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — Threat model, face model licensing requirements, backup/restore, and retention notes.

---

## Honest Current Status

- **Implemented & Verified Locally**: Schema migrations, RLS & private Storage policies, encryption/rate-limit/RBAC/Zod utilities, Nodemailer SMTP transport, API route handlers, idempotent Super Admin bootstrap script, isolated `/admin` + `/admin/smtp` console, OTP + Password UI, code-split Event Detail tabs + loading/error boundaries, Vitest unit tests, and Phase 1–2 UI flows.
- **Awaiting Live Credentials**: Dedicated ChitraSetu Supabase project env vars, SMS OTP provider, Google OAuth credentials, live SMTP relay, and RLS live DB execution (`supabase test db`).
- **Deferred / Not Enabled**: Licensed real face-recognition worker & `pgvector` embeddings (kept visibly disabled/mocked in guest demo), desktop background sync companion (no Rust added), and billing/subscriptions.
- **Temporary Demo Images**: External URLs in `public/data/image-manifest.json` must be replaced with owned/licensed assets before public launch.
