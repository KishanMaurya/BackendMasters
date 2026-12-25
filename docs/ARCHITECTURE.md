# BackendMasters — Architecture

**Domain:** backendmasters.in · **Tagline:** Learn. Build. Design. Scale.

## 1. System overview

```mermaid
flowchart LR
  reader([Reader / crawler]) --> vercel
  admin([Admin]) --> vercel
  subgraph vercel[Vercel]
    web[apps/web<br/>Next.js App Router<br/>SSG + ISR]
  end
  subgraph node[Node.js host]
    api[apps/api<br/>NestJS REST<br/>/api/v1]
  end
  subgraph supabase[Supabase]
    pg[(PostgreSQL + RLS)]
    auth[Auth]
    storage[Storage]
  end
  web -- server-side fetch --> api
  web -- admin sign-in, server side only --> auth
  api -- verify JWT via JWKS --> auth
  api --> pg
  api --> storage
  api -- on publish: revalidate webhook --> web
```

**The rule that shapes everything:** the web app talks to one backend, the NestJS API. The only Supabase call the web app makes is admin sign-in through Supabase Auth, on the server, in `lib/supabase/server.ts` (the proxy also refreshes the session).

## 2. Repository layout

```
backendmasters/
├── apps/
│   ├── web/                  Next.js (Vercel)
│   │   └── src/
│   │       ├── app/          Routes only: thin, compose features
│   │       ├── components/   ui/ (shadcn), illustrations/, layout/, motion/
│   │       ├── features/     articles/, dsa/, interview/, search/, admin/
│   │       └── lib/          api/ (the only HTTP client), supabase/ (auth only), env.ts
│   └── api/                  NestJS (separate Node host)
│       └── src/
│           ├── config/       Validated environment
│           ├── common/       Filters, interceptors, guards, decorators
│           ├── supabase/     Client factory (public / user-scoped / admin)
│           └── modules/      health/, articles/, categories/, tags/, dsa/, interview/, search/, media/
├── packages/
│   └── shared/               Types and contracts used by both apps
├── supabase/                 config.toml, migrations/, seed.sql
├── docs/                     This document, design system, implementation plan
└── TASKS.md                  Phase checklist
```

Each NestJS module follows `controller → service → repository`. Only repositories touch Supabase, so business logic stays testable without a database.

## 3. Key decisions

| #   | Decision                                                                                      | Why                                                                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **npm workspaces + Turborepo**                                                                | No global tool to install, matches your other projects, and Vercel supports it natively.                                                                                              |
| D2  | **TypeScript 6.0, not 7**                                                                     | `@nestjs/swagger` (`^5.5 \|\| ^6`), `typescript-eslint` (`<6.1`) and `@nestjs/cli` (`~6.0`) don't accept 7 yet. Revisit when they do.                                                 |
| D3  | **Public pages use Next.js Cache Components** (`use cache`, `cacheTag`, Partial Prerendering) | Next 16's form of SSG + ISR. Articles are prerendered and fast to index; unlisted slugs get rendered once, then cached.                                                               |
| D4  | **Publishing triggers on-demand revalidation**                                                | When visible content changes, the API calls a secret-protected `/api/revalidate` route that revalidates the cache tag, so changes appear in seconds without short cache lifetimes.    |
| D5  | **Supabase keys are scoped by purpose**                                                       | Public reads use the publishable key, so RLS applies. Admin writes forward the admin's JWT, so RLS applies again. The secret key is reserved for narrow server jobs (view counting).  |
| D6  | **The API verifies JWTs locally through JWKS**                                                | No network round trip to verify a token. `AdminGuard` then checks `is_admin()`.                                                                                                       |
| D7  | **Markdown renders on the server**                                                            | `react-markdown` runs in Server Components with Shiki, so no grammar or theme reaches the browser. Only the copy button, table of contents, progress bar and Mermaid are client code. |
| D8  | **Markdown is always sanitized**                                                              | `rehype-sanitize` runs even though only admins author content, because a compromised admin account shouldn't become stored XSS for every reader.                                      |
| D9  | **Search uses Postgres full-text**                                                            | A generated `tsvector` column with a GIN index, `websearch_to_tsquery` for queries, `pg_trgm` for suggestions. No extra search service to pay for or sync.                            |
| D10 | **Animation libraries load on demand**                                                        | CSS and SVG by default. See `DESIGN_SYSTEM.md` for the budget per library.                                                                                                            |
| D11 | **Validation by layer**                                                                       | `class-validator` DTOs at the API boundary (needed for Swagger), Zod for frontend forms and environment parsing.                                                                      |

## 4. Data access and security

| Caller            | Credential            | RLS applies?  | Used for                          |
| ----------------- | --------------------- | ------------- | --------------------------------- |
| Public API routes | Publishable key       | Yes           | Reading published content         |
| Admin API routes  | Admin's forwarded JWT | Yes           | Content management, image uploads |
| Server jobs       | Secret key            | No (bypasses) | View counts                       |
| Web server        | Publishable key       | Yes           | Admin sign-in only                |

Defence in depth for admin writes: `AdminGuard` rejects non-admins in the API, and RLS policies check `is_admin()` in the database. A bug in either one alone doesn't expose a write.

### Rate limits

Every reader's request reaches the API from the website's servers, so the API can't limit readers by the address it sees. Instead:

- **The website identifies the reader** from the address Vercel sets, and asks the API (`POST /internal/rate-limit`) before a search, a suggestion, a view, feedback or a sign-in. Sign-in is limited per address and per account, the account as a hash of the email.
- **The counters are in Supabase,** in the unlogged `rate_limit_windows` table, so every copy of the API shares them, as Lambda needs. Keys are hashed before they're stored, and a database error lets requests through. Without Supabase, as in some tests, they're kept in memory.
- **On Lambda, the caller's address comes from AWS,** through the Lambda Web Adapter's `x-amzn-request-context` header. A Function URL passes `X-Forwarded-For` on as the caller sent it, so it isn't trusted there.
- **The shared secret proves the website.** Its requests carry `REVALIDATE_SECRET` and skip the per-address limit (300 a minute) that applies to anyone calling the API directly. Without the secret, the internal route answers 404.
- **Checks fail open.** If the API can't answer, the request goes ahead, so a limiter fault never takes the site down.

The limits are in `apps/api/src/modules/rate-limit/rate-limit.policy.ts`.

### Admin sessions

The browser never holds a usable token in script. Sign-in runs in a Server Action, and the session lives in an `httpOnly` cookie limited to `/admin`, so public pages never receive it. Server Actions and admin pages read the cookie on the server and forward the access token to the API.

- **`proxy.ts` only refreshes the session.** It makes no access decisions. Redirecting there would turn a session that expired during a save into a lost edit.
- **Server Actions are public endpoints,** so each validates its input and relies on the API's check rather than on the page having loaded.
- **Curriculum saves are one transaction too.** `save_curriculum_module` writes a module and the order of its lessons together, with the same caller rights and stale-save check, and names any article that's already a lesson in another module.
- **Article saves are one transaction.** The `save_article` function writes the article and its tags together, runs as the caller so RLS applies, and refuses a save based on an out-of-date version.
- **Images go straight from the browser to storage.** The API hands out a one-time link for a random path, then checks the first bytes of what arrived and deletes anything that isn't the image type it claimed. The bucket refuses other types and files over 5 MB. SVG is refused because it can carry scripts.

Setup and day-to-day use are in `ADMIN.md`.

The secret key is never given a `NEXT_PUBLIC_` name and is never set on the Vercel project at all.

### Schema

```mermaid
erDiagram
  profiles ||--o{ articles : authors
  categories ||--o{ articles : contains
  articles ||--o{ article_tags : has
  tags ||--o{ article_tags : labels
  profiles ||--o{ bookmarks : saves
  articles ||--o{ bookmarks : saved_in
  articles ||--o{ article_views : receives
  articles ||--o{ article_feedback : receives
  categories ||--o{ interview_questions : groups
  categories ||--o{ dsa_problems : groups
  categories ||--o{ curriculum_modules : illustrates
  curriculum_modules ||--o{ curriculum_lessons : orders
  articles ||--o| curriculum_lessons : taught_as
```

Defined in `supabase/migrations`. Three rules are worth knowing before changing it:

- **Default privileges are revoked.** Supabase's blanket table grants are removed and each privilege is granted explicitly, so a new table needs its own grants and policies.
- **Roles can't be self-assigned.** `profiles.role` has no read or write grant for ordinary users, and is ignored in sign-up metadata. Only SQL with elevated rights can make someone an admin. `is_admin()` is the only way policies check it.
- **Scheduled content stays hidden.** Public reads need `status = 'published' and published_at <= now()`, so a future date works as scheduling.

`category_summaries` is a `security_invoker` view, so RLS still applies to whoever queries it.

All tables use UUID primary keys (`article_tags` uses its two foreign keys), `created_at` / `updated_at` with a shared trigger, and unique slugs. `dsa_problems` holds per-language solutions (JavaScript, TypeScript, Java, Go) as validated JSONB, since they're always read together with the problem.

## 5. API conventions

- Testing: Vitest (unit) and Vitest + Supertest (integration). Linting: oxlint in the API, ESLint in the web app, both as scaffolded.
- Base path `/api/v1`, Swagger UI at `/api/docs` (disabled in production unless `SWAGGER_ENABLED=true`).
- Success: `{ "data": ..., "meta": { "requestId": "...", "timestamp": "..." } }`, with pagination fields added to `meta`.
- Error: `{ "error": { "code": "...", "message": "...", "details": ... }, "meta": { ... } }`.
- Envelope types live in `packages/shared`, so the web client and the API can't drift apart.

## 6. How article pages behave

`/articles/[slug]` is a blocking route (`instant = false`), so a page published after the build still arrives as complete HTML on the first visit.

| Situation                    | Reader                                          | Googlebot                          |
| ---------------------------- | ----------------------------------------------- | ---------------------------------- |
| Article known at build       | Instant, full HTML                              | Same                               |
| Published after the build    | First request waits for the render, then cached | Same, with complete HTML and title |
| Missing or draft, first hit  | Not-found page, status 200, `noindex`           | Same                               |
| Missing or draft, after that | Not-found page, status 404, `noindex`           | Same                               |
| API down, article not cached | "Couldn't be loaded" page with retry            | Status 500, so it retries later    |

Measured on a production build. Status 404 needs the empty result to be in the cache already, and publishing clears that cache, so a crawler can see status 200 on a missing page. `noindex` keeps that page out of search results either way.

Other things to know:

- **Publish dates come from the database clock.** Publishing now leaves the date empty for a trigger to fill. RLS compares against the database's clock, so a date from the API's clock could hide a new article for as long as the two differ.
- **Scheduled articles are noticed by a check in the API,** once a minute, which then refreshes the site. If the site can't be reached, the same period is checked again next time.
- `generateStaticParams` must return at least one item, so a placeholder slug is used when the API is unreachable or nothing is published. That keeps such builds from failing.
- `use cache` results persist in `.next/cache` across builds. Delete that folder when testing against changed local data without going through the admin area.
- **Content changes appear on the next request.** The API calls `/api/revalidate`, which expires the `content` cache tag with no stale period. Every public query carries that tag. The route's tag is fixed, so its secret can't be used for anything else.

## 7. How the learning modules work

| Track                                                | Content                                                          | Where it lives                                                                  |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| DSA                                                  | Problems with examples, approaches, a dry run and four languages | `dsa_problems`, `/dsa`, `/dsa/[slug]`                                           |
| Interview                                            | Searchable questions with filters                                | `interview_questions`, `/interview-questions`, `/interview-questions/[slug]`    |
| LLD, HLD, system design, AWS, observability, backend | Articles grouped into topics                                     | `articles`, by tag                                                              |
| Curriculum                                           | Numbered modules of articles, taught in order                    | `curriculum_modules`, `curriculum_lessons`, `/curriculum`, `/curriculum/[slug]` |

**The curriculum** puts existing articles in order. A module is published or draft on its own; a lesson shows only once both its module and its article are published, which RLS enforces. A lesson's topics are its article's H2 headings, read by `lessonTopics` in the shared package, and link to the anchors `rehype-slug` gives them. An article is a lesson in at most one module, so its page can say "Lesson 2 of 3" and link to the next lesson, or the next module after the last one. A published module with no published lessons is listed as coming soon, with no page of its own.

- **Topics are tags.** A topic's tag slug is its name in `features/catalog/categories.ts` run through `topicAnchor`, and a migration creates those tags so they exist in production. A topic links to its articles as soon as one is published with that tag. Tag an article with the matching topic, or it won't appear under that topic.
- **Sections are Markdown.** Problems and questions store Markdown and render through the same sanitized pipeline as articles. Code goes through `codeFence`, so backticks in code can't break out of the block.
- **Publishing is checked.** A DSA problem needs its core sections and all four languages. A question needs a short answer. Changes clear the same `content` cache tag as articles.
- **The system design format is guidance.** The editor shows which of the ten sections have no heading yet for HLD and system design articles, and can insert the outline. It doesn't block publishing, because a short building-block article may not need all ten.
- **Search covers all three.** `search_content` runs as the caller, so RLS hides drafts, and ranks with `ts_rank`. Tags only exist on articles, so a tag filter limits results to articles. `search_suggestions` matches titles only.
- **Sample content is local only.** `supabase/seed.sql` holds it, and `supabase db push` doesn't run that file.

### The System Design Lab

`/lab` runs entirely in the browser, in `features/lab`. It needs no API, and designs are kept in `localStorage`.

- **`simulate.ts` is a steady-state model,** in plain functions with no React. Traffic flows down the connections, each component refuses what exceeds its capacity, then failures and waiting times are added up on the way back. Work behind a queue counts as backlog, not failure. Designs can't contain loops, which `connectionProblem` enforces and the model relies on.
- **`catalog.ts` holds the numbers.** They're round figures for teaching, and the page says so. Changing one can make a challenge impossible or trivial, so `challenges.spec.ts` checks that every challenge fails at the start, has a working solution, and can't be won by the shortcut it's meant to rule out.
- **Stored designs are checked** by `parseDesign` when they're read, so a damaged one is dropped rather than drawn.
- **Each challenge has a link,** such as `/lab#flash-sale`.

### Roadmaps and My learning

Both are code and `localStorage`, with no API or tables of their own.

- **Roadmaps are configuration,** in `features/roadmaps`. `steps.ts` lists every step once, so a step finished on one roadmap is finished on all. `roadmaps.ts` arranges steps into milestones. Renaming a step's key loses readers' ticks for it.
- **Links come from what's published.** A step names topics, and `getPublished` counts the articles, problems and questions behind them. A step with nothing published has no link, and gains one by itself when an article is tagged with its topic, in any track.
- **What readers do is in three keys:** `bm-progress` (articles, problems and questions completed), `bm-library` (saved, recent, roadmap steps, solved challenges and exercises, the roadmap followed) and `bm-lab` (designs). The playground adds `bm-playground` (code), and practice adds `bm-study` (scores, flashcards, bookmarks). `bm-feedback` lists the articles this browser has rated. Each has a version and a parser that drops anything malformed. `lib/browser-store.ts` shares them between components and tabs. They could later be merged into an account.
- **A streak counts days something was finished,** by the reader's own calendar. Opening a page doesn't count. It lasts until the end of the day after.
- **Solving a lab challenge ticks its step,** unless the design came from "Show one solution".
- **`/my-learning` is static.** The server sends what's published, and the browser works out the rest. It's `noindex`, because it's empty for everyone else.

### Code playground

Readers' code is untrusted, and it never reaches our servers. `features/playground` runs it in the reader's own browser, behind three walls:

1. **A sandboxed frame.** `sandbox="allow-scripts"` without `allow-same-origin` gives it an origin of its own, so it can't read this site's cookies, storage or pages.
2. **A content security policy inside the frame** that starts from `default-src 'none'`, so it can't use the network.
3. **A worker inside the frame.** An endless loop blocks the worker, not the page. Removing the frame kills it.

Each run gets a new frame and at most 5 seconds. Output is limited too, in `RUN_LIMITS`.

- **Messages from the frame are untrusted.** `parseEvent` checks the shape and size of each one, and output is only ever shown as text.
- **Nothing runs until the reader presses Run.** A link can choose an example, but can't carry code.
- **TypeScript is stripped, not checked.** Sucrase removes the types and keeps the line numbers, so errors point at the right line.
- **`workerProgram` is sent to the frame as source text,** so it can't use anything outside itself. The unit tests run it that way. After changing it, also press Run on a production build, because minifying changes the source.
- **DSA problems get an editor when their data allows it.** `practiceProgram` reads the function's signature from the stored JavaScript or TypeScript solution, and its checks from the examples. If it can't read either with confidence, the page has no editor.
- **Checks run in the browser,** so a reader can fake a pass. They'd only fool themselves: nothing else depends on it.

**Before adding a content security policy to the site:** a `srcdoc` frame also obeys the policy of the page around it. A site policy without `'unsafe-eval'` and `blob:` workers would stop the playground. Either allow them on pages with an editor, or serve the frame from an address of its own.

### Quizzes and flashcards

`features/practice` holds one set of questions and two ways to use it.

- **Questions are code,** one file for each topic in `questions/`, like the lab's challenges. A change is reviewed and tested like any other. Moving them to the database would mean a table, an API module and an admin screen, and only `bank.ts` would need to change on the website.
- **Each question has to make sense without its options,** because a flashcard doesn't show them. `bank.spec.ts` checks that, and that the right answer isn't usually the longest.
- **To add one,** put it in its topic's file under the right level. Its `id` is how a reader's progress is stored, so don't rename it afterwards.
- **A question missed in a quiz becomes a flashcard due today.** Each time a card is remembered it waits longer: 1, 3, 7, 14, 30, 60, then 120 days. Forgetting one starts it again. Studying ahead never moves a card further away.
- **The timer compares clocks, not ticks,** so a sleeping tab doesn't gain time. Timed mode is always optional.
- **Topic pages include every question and answer** in the HTML, closed, for search engines and readers without JavaScript. The timed test and the full deck load all the questions separately.
- **`bm-practice` is not this.** It's the older setting for practice mode on interview questions.

### Glossary

Terms are code, in `features/glossary/terms`, with one file for each group. `glossary.spec.ts` checks that related terms and links exist.

- **Don't rename a term's `slug`.** Articles link to it, as in `/glossary#idempotency`.
- **`article` names the article that explains a term in full.** The link appears once that article is published.
- **Entries are rendered on the server** and handed to the search as finished pieces, so the browser doesn't download the terms twice as code.
- **Site search** shows a matching term above its results. It looks at names and other names, not definitions.

### The homepage

- **What it shows is chosen in two files.** `features/home/picks.ts` names the roadmaps, terms and code example, and a test checks they exist. `arrange-articles.ts` places the articles, so none appears twice.
- **Popular articles** are ranked by views in the last 90 days, in the `popular_articles` view. Only the API's server key can read it. `GET /articles/popular` returns the articles in order, without the numbers.
- **A section with nothing to show is left out**, and if the API can't be reached, everything that doesn't need it still appears.
- **The code editor loads only when the reader presses Run.** Until then it's highlighted HTML.

### Article feedback

The page posts to `/api/article-feedback`, which checks it, applies the reader's limit and calls the API. As with views, only the API's server key can write the table, and only admins can read it.

- **There's no free text,** so nobody sends something personal, and there's nothing to moderate. The reasons are listed in `FEEDBACK_REASONS` and in the table's check. To add one, change both, and the summary view.
- **Nothing about the reader is stored,** so somebody who clears their browser can answer twice.
- **The reader is told if it wasn't saved,** unlike a view.

## 8. Testing the data layer

| Command            | Needs                                 | Proves                                                             |
| ------------------ | ------------------------------------- | ------------------------------------------------------------------ |
| `npm run db:test`  | Local Supabase                        | 53 pgTAP tests of who can read and write what                      |
| `npm run test:db`  | Local Supabase, seed, `apps/api/.env` | The real API against the real database, signed in as real accounts |
| `npm run test:e2e` | Nothing                               | HTTP behaviour with repositories faked                             |

The pgTAP suite was mutation-tested: exposing drafts, granting role updates and disabling RLS on a table each made it fail.

## 9. Architectural risks

| Risk                                                     | Impact                                                                                              | Mitigation                                                                                                                                         |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The API is down during a Vercel build**                | Failed deploy if prerendering depends on it                                                         | Tested: the build succeeds, pages say articles can't be loaded, and that result expires in about a minute so the site recovers without a redeploy. |
| **Cold starts on a low-cost API host**                   | Slow first ISR render                                                                               | On Lambda a new copy takes 1–2 s to start. Vercel's cache means readers rarely hit the API directly.                                               |
| **Latency between regions**                              | Every API call pays it                                                                              | Put the API and Supabase in the same region (Mumbai, `ap-south-1`, suits a `.in` audience).                                                        |
| **Animation scope vs Core Web Vitals**                   | The brief lists GSAP, Motion, Lottie and React Flow, and loading all of them would hurt LCP and INP | Per-library budget, lazy loading, reduced-motion fallbacks (see `DESIGN_SYSTEM.md`).                                                               |
| **Phase 2 builds pages before Phase 3 creates the data** | Temptation to hardcode mock articles                                                                | Phase 2 uses real category config and honest empty states behind a typed data interface. No fixture articles ship.                                 |
| **`/hld` and `/system-design` overlap**                  | Duplicate content, split SEO                                                                        | `/hld` covers building blocks (caching, sharding). `/system-design` covers end-to-end case studies. Articles link across.                          |
| **Platform launches empty**                              | SEO and design both need real content                                                               | Content is a workstream of its own. See the open questions in `IMPLEMENTATION_PLAN.md`.                                                            |
| **Page transitions in the App Router**                   | `AnimatePresence` exit animations are unreliable across route changes                               | Use the browser View Transitions API with graceful fallback. Test in Phase 2.                                                                      |
| **New major versions** (Nest 12, Next 16, TS 6)          | Examples online may be outdated                                                                     | Generated from the official scaffolds; exact versions committed through the lockfile.                                                              |

## 10. Deployment

- **Web:** Vercel project with root directory `apps/web`.
- **API:** AWS Lambda, from `infra/aws/template.yaml`, or a container on any Node host. Both use `apps/api/Dockerfile`; see `DEPLOYMENT.md`.
- **Database:** Supabase. Migrations in `supabase/migrations` are the source of truth, applied with `supabase db push`.
- **Domains:** `backendmasters.in` → web, `api.backendmasters.in` → API.

Steps are in `DEPLOYMENT.md`.
