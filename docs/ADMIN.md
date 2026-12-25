# BackendMasters — Admin Guide

The admin area is at `/admin`. It isn't linked from the public site, and search engines are told not to index it.

## Local accounts

`npm run db:reset` creates two accounts. They exist only in local databases, because `supabase db push` doesn't run the seed.

| Email                        | Password                | Role   |
| ---------------------------- | ----------------------- | ------ |
| `admin@backendmasters.test`  | `local-admin-password`  | Admin  |
| `reader@backendmasters.test` | `local-reader-password` | Reader |

## Setting up production

Do these once, on the hosted Supabase project.

1. **Turn off sign-ups.** Dashboard > Authentication > Sign In / Providers > turn off "Allow new users to sign up". `supabase/config.toml` only controls the local stack. A public sign-up could only ever create a reader, but there is no reason to allow it.
2. **Apply the migrations:** `npx supabase db push`. This also creates the image bucket and its policies.
3. **Create your account.** Dashboard > Authentication > Users > Add user, with a strong password.
4. **Make it an administrator,** in the dashboard's SQL editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

5. **Set the environment variables** listed in both `.env.example` files. `REVALIDATE_SECRET` must match in the web app and the API. Generate it with `openssl rand -hex 32`. The API refuses to start in production without it.

The secret key belongs on the API host only. Never add it to the web app.

## Publishing

| Action      | Effect                                                                       |
| ----------- | ---------------------------------------------------------------------------- |
| Save draft  | Nothing changes for readers                                                  |
| Publish now | Live on the next request. Needs a description and content                    |
| Schedule    | Hidden until its date, then live within about a minute                       |
| Save        | On a published article, the live page updates on the next request            |
| Unpublish   | Back to draft, hidden on the next request. Republishing keeps the first date |
| Delete      | Permanent, after a confirmation                                              |

If the editor warns that the site could not be refreshed, the change is saved, and the site catches up within an hour.

## Learning modules

- **DSA problems** (`/admin/dsa`): publishing needs a statement, an example, the optimized approach, both complexities and all four languages. The error lists whatever is missing.
- **Interview questions** (`/admin/interview`): publishing needs a short answer. Technology, topic and interview category become filter options as soon as a published question uses them, so keep their spelling consistent.
  - **Level** is Junior, Mid or Senior: who the question is for. Readers filter by it, and "Random question" and "Another mid question" pick within it.
  - **Sources** are up to 10 links, each a title and a full `http(s)` address, shown under the answer. A row left blank is ignored.
  - Readers can turn on **practice mode** on any question. It hides the answer until they've written their own draft, which stays in their browser. The answer is always in the page for search engines.
- **Curriculum** (`/admin/curriculum`): numbered modules of articles, taught in order. Readers see them at `/curriculum`.
  - **Number** sets the order and shows as "Module 01". Each module needs its own.
  - **Track** picks the illustration on the module's card and page.
  - **Lessons** are articles. Add them, then put them in order with the arrow buttons. An article can be in one module only; the picker shows where the others already are. A lesson's topics are its article's H2 headings, so write those as the steps of the lesson.
  - Draft articles can be added in advance. Readers only see them once they're published.
  - A published module with no published lessons is shown as "Coming soon", so you can publish the whole syllabus before it's written.
  - Deleting a module keeps its articles.
- **Topic pages:** to list an article under a topic such as "Rate limiting", give it the tag with that name.
- **What to know first, and what to remember:** two notes for the start and the end of an article. Leave out the first when there's nothing to know. Link terms to the glossary where they're explained.

  ```markdown
  > [!PREREQUISITES]
  >
  > - What a [message queue](/glossary#message-queue) is.

  > [!TAKEAWAYS]
  >
  > - Delete a message only after the work has succeeded.
  ```

- **The homepage** shows featured articles first, then the three newest others. Up to four more appear under “Popular with readers”, by views in the last 90 days, once at least two qualify.
- **Feedback** (`/admin/feedback`): how many readers said each article helped, how many said it didn't, and why. The reasons are a fixed list, and nothing says who answered. Start with the articles at the top.
- **Interactive explainers in an article:** add a code block with the language `explainer` and one of these names on its own line: `load-balancer`, `caching`, `sharding`, `kafka`, `tracing`, `sliding-window`.
- **Runnable code in an article:** use the language `js-run` or `ts-run` instead of `js` or `ts`. The block looks the same, with a **Run this code** button under it. Finish with a `console.log`, or there's nothing to see. It can't use imports, the network or the page, and stops after 5 seconds.
- **An editor on a DSA problem** appears by itself. It needs a JavaScript or TypeScript solution, and examples written like `nums = [2, 7], target = 9`, with names that match the function's parameters.
- **Quizzes in an article:** a code block with the language `quiz`. Put it before the part of the article that explains the answer, so readers guess first.

  ````markdown
  ```quiz
  Some requests take 5 ms and others take 2 seconds. Which algorithm stops the slow ones piling up?
  - Round robin
  - [x] Least connections
  - Consistent hashing
  > Least connections sends each new request to the server with the fewest in flight.
  ```
  ````

  The question comes first, then 2 to 6 options starting with `- `, exactly one marked `- [x]`, then the explanation on lines starting with `>`. Plain text only. A broken quiz shows what to fix in the preview, and publishing, or saving an article that's already live, is refused until it's fixed. The explanation is always in the page for search engines.

## Known limits

- **Changing a published slug breaks links to it.** The editor warns about this, but there are no redirects yet.
- **Replaced or removed images stay in storage.** Nothing is deleted automatically, so unused files will build up slowly.
- **View counts are approximate.** An article page counts one view per browser per day, once it's actually on screen. Obvious bots are ignored, and nothing about the reader is stored. Your own visits to the live site count too; previews of drafts don't. Problems and questions aren't counted.
- **Category descriptions** are edited here, but the category pages use their own text from `features/catalog/categories.ts`. Names appear on article cards and pages.
- **DSA problems and questions publish immediately.** Only articles can be scheduled, and the preview button is only on the article editor. Check a problem or question with View live after publishing.
- **No multi-factor sign-in yet.** Consider turning it on before launch, since this account can change everything on the site.
- **Sign-in is limited** to 5 attempts per account and 10 per network address in 15 minutes. If you're locked out, wait 15 minutes. Supabase has its own limit on top, shared by everyone because every attempt comes from the web server.
- **Reader progress stays in their browser.** Readers can mark articles, problems and questions complete, and see how far through each track they are. Nothing is sent to the server, so it doesn't follow them to another device, and you can't see it.
