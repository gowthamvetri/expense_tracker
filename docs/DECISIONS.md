# Architecture Decisions

1. **Monorepo layout:** Independent `api/` (NestJS + Mongoose) and `web/` (Next.js App Router) applications with `docker-compose.yml` for local MongoDB replica set.
2. **Frontend `src/` layer-first structure:** `web/src/` follows the Next.js Frontend Architecture Rules (`app/`, `components/ui/`, `components/<feature>/`, `contexts/<feature>/`, `hooks/<feature>/`, `services/<feature>/`, `types/<feature>/`, `lib/`, `utils/`) combined with Zod schemas in `schemas/<feature>/` and query keys in `hooks/<feature>/`.
3. **Money in minor units:** All monetary amounts are stored and transmitted as integer paise (`amountMinor`), never floats.
4. **Calendar dates for expenses:** `expenseDate` is stored as UTC midnight for `YYYY-MM-DD` and serialized as `YYYY-MM-DD`.
5. **Same-site API proxy:** `web` rewrites `/api/v1/*` to `API_URL/api/v1/*` so `httpOnly` refresh cookies remain first-party.
6. **Transactional invite redemption:** `POST /families/join` runs `invitations` `findOneAndUpdate` + membership upsert inside a MongoDB replica-set transaction.
7. **Streaming exports:** `GET /families/:familyId/reports/export` uses `@SkipEnvelope()` to stream CSV/XLSX directly.
