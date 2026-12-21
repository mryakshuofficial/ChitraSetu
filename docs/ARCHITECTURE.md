# ChitraSetu — Architecture Notes

## Multi-Tenant Hierarchy

```text
Platform (SUPER_ADMIN — /admin, isolated console & Global SMTP)
  └── Studio / Workspace (studio_id)
        ├── Studio Members (Owner, Admin, Photographer, Editor, Assistant)
        ├── Clients (client_id, scoped to studio_id)
        └── Events (event_id, strictly isolated security & storage boundary)
              ├── Event Functions (Haldi, Mehendi, Sangeet, Wedding, Reception, custom)
              ├── Event Storage Assignment (independent provider & prefix per event)
              ├── Photos & Photo Assets (originals immutable; previews/thumbnails separate)
              ├── Upload Batches & Upload Items
              ├── Guest Profiles, Access & Versioned Consents (isolated from studio auth)
              ├── Face Jobs & Match Results (embeddings hidden from public clients)
              └── Album Selections
```

## Per-Event Storage Isolation

- Default managed bucket: `chitrasetu-events` (`public = false`).
- Mandatory object path rule enforced by **both** server API (`buildEventStoragePath`) and **PostgreSQL Storage RLS**:
  ```text
  studio/{studio_id}/event/{event_id}/{originals|previews|thumbnails|exports}/{timestamp}-{safeFilename}
  ```
- Every event maintains its own row in `event_storage_assignments`. Reusing a studio-level connection requires explicit owner selection (`explicit_connection_reuse = true`) and never silently migrates data.
- Originals are kept immutable; previews, thumbnails, and exports are written under separate prefixes.

## Platform Super Admin Isolation

- Platform-level administration lives under `/admin/*` with its own `AdminShell` layout and navigation.
- Role lives on `profiles.platform_role` (`USER` | `SUPER_ADMIN`).
- A PostgreSQL `BEFORE INSERT OR UPDATE` trigger (`prevent_platform_role_escalation`) rejects any attempt by public signup or non-service-role actors to assign or mutate `platform_role`.
- Global SMTP credentials are stored encrypted via **AES-256-GCM** (`APP_ENCRYPTION_KEY`) in `platform_smtp_settings`, which denies **all** direct client reads/writes via RLS. Only `/api/admin/smtp*` server routes decrypt credentials in runtime memory.

## Event Detail Navigation Performance

- Removed blocking `AnimatePresence mode="wait"` route transition in `DashboardShell`.
- Split heavy Event Detail tabs (`Photos`, `QR Access`, `Storage`, `EventFormDialog`) via `next/dynamic` so initial Overview navigation loads a fraction of the bundle.
- Added `loading.tsx` streaming skeleton and `error.tsx` retry boundary under `src/app/dashboard/events/[id]/`.
- Added database indexes across `studio_id`, `client_id`, `event_id`, `slug`, `status`, and `created_at`.
