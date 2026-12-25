# Roadmap

What to build after the first seven phases, and in what order. It compares the expansion brief of 25 December 2026 with what the code already does.

**The aim:** the place where engineers understand how real production systems work. Learn → visualise → implement → simulate → prepare for interviews. Not the site with the most articles.

## What already exists

| Asked for                 | Status                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Structured learning paths | Built as `/curriculum`: numbered modules, lessons, topics, progress. Modules still need creating in the admin |
| Progress tracking         | Articles, problems, questions and practice, kept in the browser and shown on `/my-learning`                   |
| Quizzes                   | Built into articles, and on their own at `/practice` with levels, timing, scores and review                   |
| Searchable question bank  | Built: levels, sources, technology filters, random question, practice mode. It needs more questions           |
| Article page              | Built: everything on the brief’s list. Previous and next need the article to be in a module                   |
| DSA problem format        | Built: brute force, optimised, dry run, complexity, and code in four languages. Publishing requires all of it |
| System design format      | Built: the ten-section outline and a check in the editor                                                      |
| Interactive architecture  | The explorer on `/system-design`, six explainers, and now the lab                                             |

**The largest gap is content, not features.** Most tracks have one or two published articles locally, and hosted content hasn't been written yet.

## Order of work

| #   | Work                                                                                                                                                                                                                  | Needs from you                   | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ------ |
| 1   | **System Design Lab** (`/lab`): build a design, load it, break it, four challenges, saved designs                                                                                                                     | Nothing                          | Built  |
| 2   | **Roadmaps and dashboard** (`/learn/…`, `/my-learning`): six career roadmaps over existing content, next steps, streak, saved and recent items                                                                        | Nothing. Kept in the browser     | Built  |
| 3   | **Code playground, JavaScript and TypeScript** (`/playground`): six examples, four checked exercises, an editor on DSA problems, and runnable code in articles. It runs in the reader's browser, never on our servers | Nothing                          | Built  |
| 4   | **Practice** (`/practice`): 120 questions on twelve topics, as quizzes with levels, timing and review, and as flashcards with bookmarks and spaced repetition                                                         | More questions, over time        | Built  |
| 5   | **Glossary** (`/glossary`): 69 searchable terms, each with an example. **Articles:** prerequisites, key takeaways, share, and feedback you can read in the admin                                                      | More terms, over time            | Built  |
| 6   | **Homepage:** roadmaps with the reader’s progress, case studies, code to run, popular articles, DSA and AWS, and the glossary. The newsletter waits for a provider                                                    | A newsletter provider, if wanted | Built  |
| 7   | **New categories**, one at a time as their first articles are ready                                                                                                                                                   | Articles                         | Next   |
| 8   | **Playground, Java and Go**                                                                                                                                                                                           | A decision on cost, below        |        |
| 9   | **Accounts**, to carry progress between devices                                                                                                                                                                       | A decision, below                |        |

The lab comes first because it's the clearest difference from other sites, and it needed no account, server or paid service.

## Decisions

- **Categories open when they have content.** The brief asks for eight more. Empty category pages look abandoned, and search engines treat them as thin. Each opens with at least three articles. Many of the topics already fit an existing track, so check there first: caching and message queues are in High-Level Design, and indexing and transactions are in Backend Engineering.
- **The glossary is one page.** A page for each term would be 69 pages of two sentences, which search engines treat as thin. Each term has its own address on the page instead, such as `/glossary#idempotency`.
- **Case studies are written, not generated in bulk.** Thirty shallow ones would hurt the site. Each needs the ten sections, and ideally a matching lab challenge.
- **Untrusted code never runs on our servers.** JavaScript and TypeScript run in the reader's own browser. Java and Go can't, so they need a hosted sandbox.

## Questions for later

- **Java and Go in the playground:** pay for a hosted code runner, or show these languages as read-only examples?
- **Accounts:** worth it once people return often enough to want progress on two devices. It brings sign-up, email, and privacy duties.
- **Newsletter:** which provider? Until there is one, the homepage has no sign-up form rather than one that goes nowhere.

## Ideas for the playground

- Type checking for TypeScript. It needs the full compiler, which is several megabytes
- More exercises: idempotency keys, a priority queue for jobs, cursor pagination
- Extra hidden checks for DSA problems, written by the author. Today they use the problem's own examples

## Ideas for practice

- More questions. Ten a topic is enough to start, but a regular reader will see them all in a week or two
- An admin screen for questions, once somebody who doesn't write code wants to add them
- Quizzes for DSA patterns, Docker, Kubernetes and observability

## Ideas for the glossary

- Show a term's definition where an article links to it, without leaving the page
- A page of its own for a term, only once there's enough to say that it isn't thin

## Ideas for the lab

- Link a challenge from its case study, such as `/lab#url-shortener`
- Challenges for a chat system, search autocomplete and video streaming
- Retries, so readers can see a retry storm start
- Traffic that changes over time, so a backlog can be watched draining
- A link that carries a design, for sharing
