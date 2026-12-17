# CLAUDE.md – Sousedská půjčovna

Bachelor thesis project: a "Library of Things" for neighbours in one building.
The technical focus is **concurrency control** and **TTL locks** for reservations.

## Repository layout

| Path          | Content                                                              |
| ------------- | -------------------------------------------------------------------- |
| `frontend/`   | React + TypeScript + Vite + Tailwind CSS                             |
| `backend/`    | Node.js + TypeScript + Express + Prisma + PostgreSQL                 |
| `load-tests/` | Future load / concurrency tests                                      |
| `prototype/`  | Clickable HTML prototype – **reference only, never modify**          |
| `design/`     | Design materials – **reference only, never modify**                  |
| `docs/`       | Thesis documentation – **never modify unless explicitly asked**      |

### Frontend (`frontend/src`)
- `components/ui` – reusable, presentational building blocks (Button, Badge, Card, Alert…). No data fetching.
  Shared class-name helpers live in non-component modules (e.g. `buttonStyles.ts`) because of Fast Refresh.
- `components/layout` – page shell, sidebar, role-based navigation (`navigationEntries.ts`), demo user switcher and the
  route guard `AccessGuard` (newcomer, resident, local and global administrator screens, rules in `utils/access.ts`;
  the server enforces the same rules).
- `components/<domain>` – domain components composed from `ui`: `catalog/` (UC1), `reservation/` (UC2),
  `requests/` (UC3, UC6 decisions), `messages/` (UC4), `loans/` (UC5–UC9 loan life cycle; its dialogs open through
  `LoanDialogHost`, kinds in `loanDialogs.ts`), `disputes/` (UC10 arbitration), `offers/` (UC11–UC12 own offers,
  offer form, owner blocks; form state mapping in `offerFormValues.ts`), `building/` (UC13 categories, house rules,
  moderation), `registration/` (UC14 two-step registration and its state), `profile/` (UC15 profile, candidacy
  conditions, nomination), `community/` (UC15–UC16 verification queue, invite code, residents, candidacies – the
  candidacy list is shared with the global administrator), `platform/` (global administrator: buildings overview,
  audit log, category templates, account blocks). Add a new folder per domain instead of putting domain logic into `ui`.
- `pages` – one component per route; composes components and hooks. Routes are defined in `router.tsx`; screens of
  the administrators are loaded lazily (`lazy` routes), third-party code goes to a separate `vendor` chunk.
- `hooks` – custom React hooks (state, data fetching via services). Context objects + `useXxx` accessors
  (`useSession`, `useToast`) live here; their providers live in `providers/`. `useActionRunner` is the shared
  "send a change → toast → reload (also after 409)" step of every screen that changes data. `refreshSession` (from
  `useSession`) reloads the signed-in account after its status or role changed (registration, approval, new role).
- `providers` – React context providers (`SessionProvider`, `ToastProvider`).
- `services` – all data access, one module per area (`catalogService`, `reservationService`,
  `loanRequestService`, `loanService`, `messageService`, `reviewService`, `disputeService`, `offerService`,
  `buildingService`, `registrationService`, `profileService`, `communityService`, `platformService`,
  `sessionService`; `imageService` downscales photos).
  Each function documents its future REST endpoint.
  - `apiClient.ts` is the only place calling `fetch`; `apiError.ts` defines `ApiError` with a machine-readable code.
  - `services/mock/` – temporary browser-side simulation of the backend. `mockServer.ts` is a facade over one
    module per API area in `mock/server/` (`*Api.ts`), which share `serverState.ts` and `requestCycle.ts` (every
    request runs as one serialised "transaction"; before it, `scheduledTransitions.ts` applies the clock-driven
    changes: overdue loans, publishing a lone review after the rating window, escalating an undecided dispute), `access.ts` (guards, optimistic versioning via `assertVersion`/`touchRecord` for loans, disputes, items,
    house rules, membership requests, candidacies and invite codes), `availability.ts`, `conversationLog.ts`,
    `disputes.ts` (routing to an independent arbiter), `reviews.ts`, `offers.ts` (catalog visibility of drafts and
    hidden offers, house limits), `community.ts` (buildings, administrators and their capacity, candidacies, blocked
    e-mails) and `auditLog.ts` (immutable log of dispute and administrative decisions). It enforces the same rules
    and error codes as the real API.
    `mockData.ts` seeds data relative to today, `mockPersistence.ts` stores it in localStorage (versioned key) so two tabs can act as
    two competing users. Each API module has a `*.test.ts` (Vitest, via `serverTestHarness.ts` with a frozen clock).
    Components and hooks must never import from `services/mock/` directly – only through the service modules, so
    switching to the real API touches services only.
- `types` – shared TypeScript types (domain models, API error codes, feedback).
- `utils` – pure helper functions (dates, Czech formatting and plurals), rules shared by UI and server
  (`*Policy.ts`, `access.ts`) and the single source of user-facing messages: `errorMessages.ts` (API error code →
  Czech text, with per-screen overrides), `reservationMessages.ts`, `loanMessages.ts`, `disputeMessages.ts`,
  `offerMessages.ts`, `buildingMessages.ts`, `communityMessages.ts`, `platformMessages.ts` (incl. audit log texts),
  `chatMessages.ts`, `userLabels.ts`.
  Deadlines and limits of UC6–UC17 live in `extensionPolicy.ts`, `ratingPolicy.ts`, `disputePolicy.ts`,
  `offerPolicy.ts` (validation shared by the offer form and the server), `houseRulesPolicy.ts`,
  `registrationPolicy.ts` (registration fields, e-mail, invite code, flats), `adminPolicy.ts` (1–3 administrators,
  candidacy conditions, when the global administrator decides) and `platformPolicy.ts` (account blocks).
  `rangeSelection.ts` is the date-range picking shared by the reservation and the owner-block calendars.

### Backend (`backend/src`)
- `config` – environment validation (`env.ts`, zod) and the shared Prisma client (`database.ts`).
- `routes` → `controllers` → `services` – strict layering:
  - routes only map URLs to controllers,
  - controllers handle HTTP (parse/validate input, send response), no business logic,
  - services contain business logic and database access (Prisma).
- `middlewares` – Express middlewares (errors, auth, validation).
- `types`, `utils` – shared types and pure helpers.
- `prisma/schema.prisma` – database schema; Prisma client is generated into `src/generated/` (git-ignored).

## Strict rules

1. **Language**
   - All code, identifiers, file names, folder names, comments and commit messages are in **English**.
   - All user-facing UI texts (labels, buttons, messages, validation errors shown to users) are in **Czech**.
2. **TypeScript**
   - `strict` mode is mandatory; never weaken `tsconfig` options.
   - **`any` is forbidden** – including `as any`, implicit any and `// @ts-ignore`. Use `unknown` + narrowing, generics or proper types.
   - Avoid non-null assertions (`!`); handle `undefined` explicitly.
   - Validate external input (HTTP bodies, env variables) with zod.
3. **Separation of concerns**
   - One component per file; file name = component name (`PascalCase.tsx`). Hooks `useXxx.ts`, other files `camelCase.ts`.
   - UI components are presentational; data fetching belongs in hooks/services.
   - No business logic in controllers or React components.
4. **No duplicate code**
   - Before writing a new component, hook, service or helper, check whether one already exists and reuse/extend it.
   - Shared logic goes to `utils`/`services`/`hooks`; shared UI to `components/ui`.
5. **Styling** – Tailwind CSS utility classes only; design tokens live in `frontend/src/index.css` (`@theme`), derived from `prototype/`.
6. **Concurrency** – any operation that changes item availability must be safe under concurrent requests
   (DB transactions, optimistic versioning or TTL locks). Never rely on read-then-write without protection.
   The TTL of a reservation lock is **15 minutes**, defined once in `frontend/src/utils/reservationPolicy.ts`
   (`LOCK_TTL_MINUTES`) – never hard-code the duration in UI texts or logic. The server is the authority:
   the client only counts down to the `expiresAt` it receives. A lock is released on cancel, on picking a new
   range, on leaving the page, on sign-out, or by expiry (e.g. when the user simply closes the tab).
7. **Quality gate** – after every change, `npm run build` must pass in both `frontend/` and `backend/` with no errors.
   In `frontend/` the build runs `tsc`, ESLint (`strictTypeChecked`, zero warnings allowed), the Vitest suite and Vite.
   Every new rule of the mock server gets a test, including the concurrent case (two users or two tabs).
8. **Tooling versions** – TypeScript is pinned to `~6.0` in both projects, because `typescript-eslint`
   does not support TypeScript 7 yet. Do not upgrade until it does.

## Commands

```bash
docker compose up -d                         # start PostgreSQL
cd backend && npm run dev                    # API on http://localhost:3000/api
cd backend && npm run prisma:migrate         # create/apply migrations
cd frontend && npm run dev                   # UI on http://localhost:5173 (proxies /api)
npm run build                                # in frontend/ or backend/
cd frontend && npm run lint                  # ESLint only
cd frontend && npm test                      # Vitest (mock server rules and pure helpers)
```

The frontend currently runs on mock data (no backend needed). Use the demo user switcher in the top bar, one account
per role: Tomáš Bílek = new neighbour, Jana Nováková = borrower, Petr Dvořák = owner, Martin Král = local
administrator, Klára Benešová = global administrator. „Obnovit data“ restores the seed data. The invite code of
Korunní 48 is shown to Martin in „Sousedé a správci“; Lenka and Pavel wait in his verification queue, and the global
administrator decides the candidacies of Slezská 7 (no administrator) and Vinohradská 12 (administrator inactive).

## Pracovní deník (trvalé pravidlo)

Po dokončení každého úkolu automaticky připiš nový záznam na konec `docs/denik-prace.md` (výslovné svolení k úpravě
`docs/` pro tento soubor). Pokud soubor nebo složka `docs/` neexistuje, vytvoř je s hlavičkou „Základní údaje“
(Autor: Oleksandr Mistiuk, Projekt/Repozitář: https://github.com/Oleksandr-Mistiuk/sousedska-pujcovna,
Období: Prosinec 2026) a sekcí „Přehled činností“. Záznamy se píší česky a každý obsahuje:

- datum a čas zápisu (odpracovaný čas jako placeholder `[doplnit čas]`),
- krátký název úkolu,
- větev a commit (bez commitu uveď `necommitnuto`),
- provedené akce a seznam změněných/vytvořených souborů,
- výsledky ověření (build, lint, testy, ruční kontrola – jen to, co se reálně spustilo),
- problémy, omezení a navrhovaný další krok,
- přesnou citaci zadaného promptu v samostatném code blocku pod označením „Použitý prompt“ (pro vložení do Toggle
  bloku v Notionu).

**Bezpečnost:** do deníku nikdy nezapisuj hesla, tokeny, API klíče, cookies ani žádné hodnoty ze souborů `.env`.
