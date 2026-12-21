# ChitraSetu — Security, Privacy & Threat Model Notes

> **Important Disclaimer**: This document outlines the security architecture implemented in code and remaining production review items. It is **not** a formal security audit or legal compliance certification.

## Threat Model Summary

| Threat | Mitigation Implemented | Remaining Production Action |
| --- | --- | --- |
| Cross-tenant studio data access | RLS on all 21 tenant/platform tables; server routes resolve `studio_id` from DB events, never client payload | Run `supabase test db` against live staging DB with real JWTs |
| Public privilege escalation to `SUPER_ADMIN` | DB trigger `prevent_platform_role_escalation` + server-only bootstrap script (`scripts/bootstrap-super-admin.mjs`) | Rotate bootstrap password after initial sign-in; enable MFA |
| SMTP credential leakage | AES-256-GCM encryption (`APP_ENCRYPTION_KEY`), RLS deny-all on `platform_smtp_settings`, masked API responses | Store `APP_ENCRYPTION_KEY` in managed secrets manager |
| Malicious file uploads / path traversal | MIME + size (80 MiB) Zod checks, sanitized filenames, UUID-validated prefixes, private bucket | Add server-side malware scanning & magic-byte sniffing |
| Public QR abuse / scraping | `qr_enabled` check, rotatable `qr_token`, rate-limited `/api/guest/[slug]*`, opaque HttpOnly guest cookies | Move rate limiter to Redis/Upstash + Cloudflare Turnstile |
| Biometric / selfie data exposure | Explicit unchecked consent, versioned timestamps, retention window (`guest_selfie_retention_hours`), delete/withdraw UI, `pgvector` disabled by default | Legal/DPDP Act 2023 compliance review before live recognition |

## Face Recognition Model Licensing & Governance

- Face recognition is **intentionally NOT enabled** in this repository until a commercially licensed model is evaluated and approved (both code license and pretrained model weight license).
- Do not send guest selfies to unapproved third-party APIs.
- Raw embeddings and similarity scores must never be returned to public browser clients; only coarse `confidence_band` suggestions (`high` | `medium` | `low`) with manual rejection/report controls.

## Backup, Restore & Retention

1. Enable **Point-in-Time Recovery (PITR)** and daily automated PostgreSQL backups in Supabase.
2. Periodically test restores to a disposable staging project.
3. Configure scheduled cleanup jobs to purge expired selfies, withdrawn guest consents, and soft-deleted events according to studio retention settings.
4. Keep `audit_logs` append-only and free of PII, passwords, OAuth tokens, raw selfies, and embeddings.
