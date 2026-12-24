# ChitraSetu

**ChitraSetu** — *Every Face, Every Memory.*  
A multi-tenant photography management SaaS for individual photographers and photography studios.

> All user-facing text is in **English only**. Original specification files `design-system.json` and `image-manifest.json` remain preserved untouched. Zero hardcoded demo records, zero fake KPIs, zero simulated uploads, and zero Rust.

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
| `npm test` | Run Vitest security & validation unit tests |
| `npm run bootstrap:super-admin` | Idempotently bootstrap initial `SUPER_ADMIN` (`mr.yakshu.official@gmail.com`) |

---

## Supabase Project & Migration Setup

Create a **dedicated** ChitraSetu Supabase project (do **not** reuse unrelated projects).

### Migration Files
```text
supabase/
  config.toml
  migrations/
    20261221000001_initial_schema.sql
    20261221000002_rls_and_storage.sql
    20261221000003_optional_pgvector_embeddings.sql
  tests/
    rls_isolation.test.sql
```

### Run Migrations
```bash
npx supabase login

npx supabase link --project-ref YOUR_PROJECT_REF

npx supabase db push

npx supabase gen types typescript --linked --schema public > src/lib/supabase/database.types.ts
```

### Environment Variables
Copy `.env.example` to `.env.local` and configure:
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `APP_ENCRYPTION_KEY` *(32-byte base64 key for AES-256-GCM encryption of SMTP & Google Drive tokens)*
- `SMTP_*` *(initial/fallback server-only defaults; live SMTP is managed inside `/admin/smtp`)*
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_DRIVE_REDIRECT_URI` *(for real event-wise Google Drive OAuth & Guest Google Sign-In)*

Generate `APP_ENCRYPTION_KEY`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Platform Super Admin Bootstrap

The public login page contains **no** shortcut link to `/admin`. The Super Admin console is accessible only after real authenticated authorization with role `SUPER_ADMIN`.

Bootstrap the initial account idempotently (never hardcode its password):

```bash
BOOTSTRAP_SUPER_ADMIN_EMAIL=mr.yakshu.official@gmail.com \
BOOTSTRAP_SUPER_ADMIN_PASSWORD='<strong-one-time-password>' \
npm run bootstrap:super-admin
```

*(Or set `BOOTSTRAP_SUPER_ADMIN_SEND_INVITE=true` to send an invite email via Supabase Auth.)*

After authentication, the `SUPER_ADMIN` account is automatically redirected to `/admin`.

---

## Google Drive Event-Wise Integration

Inside each event (`Events → Manage → Storage → Google Drive`):
1. Click **Connect Google Account** (initiates server-side OAuth 2.0 with CSRF nonce state validation and least-privilege scopes).
2. Refresh token is encrypted using **AES-256-GCM** and stored strictly server-side in `storage_connections.encrypted_credentials`.
3. Browse existing Drive folders or create a dedicated folder for that specific event.
4. Scan supported image files (`JPG`, `PNG`, `WebP`, `TIFF`) and choose **Link Existing Files** or **Import / Copy to Managed Storage**.
5. Each event stores an independent assignment in `event_storage_assignments` so files never mix between events.

---

## Security & Architecture Notes

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Tenant hierarchy, per-event storage isolation, Super Admin isolation, and Event Detail performance optimizations.
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — Threat model, `@vladmandic/face-api` 128-D face model notes, backup/restore, and retention notes.

---

## Local Mobile QR & Camera Testing

- `npm run dev` and `npm run start` bind to `0.0.0.0:3000` so phones on the same Wi-Fi network can open `http://<YOUR-LAN-IP>:3000/guest/<slug>`.
- `next.config.ts` includes `allowedDevOrigins` for LAN dev access.
- If your phone cannot reach port `3000`, allow inbound TCP `3000` on your Private Wi-Fi profile in an **Administrator** PowerShell:
  ```powershell
  New-NetFirewallRule -DisplayName "ChitraSetu Dev 3000" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -Profile Private
  ```
- Note: Mobile browsers disable live `getUserMedia` camera previews on plain `http://192.168.x.x` origins. On HTTP LAN, ChitraSetu automatically switches to the **Take / Upload Selfie** native camera button (`capture="user"`). For live in-page camera previews on mobile, serve over `https://` (e.g. a reverse proxy or tunnel).

---

## Face Recognition Scan Model (`@vladmandic/face-api`)

1. Model weights are bundled locally inside `public/models/` (`tiny_face_detector`, `ssd_mobilenetv1`, `face_landmark_68`, `face_recognition`).
2. Inside an event (`Photos` or `Guest Gallery` tab), click **Scan Faces** after uploading photos. Descriptors (128-D) are persisted strictly in `public.face_embeddings` (`vector(128)`).
3. On `/guest/[slug]`, guests give explicit consent, take/upload a selfie, extract a 128-D signature on-device, and match strictly against published photos inside that single event. Raw selfies never leave the device.
