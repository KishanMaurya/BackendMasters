# BackendMasters — Deployment

Nothing here has been run against real hosting yet. The Docker image and production settings were tested locally against local Supabase. `apps/web/vercel.json` and the steps below have not been tried on Vercel or a hosted Supabase project.

## What runs where

| Part                   | Host                                          | Address                                      |
| ---------------------- | --------------------------------------------- | -------------------------------------------- |
| Web                    | Vercel                                        | `backendmasters.in`                          |
| API                    | AWS Lambda, or any host that runs a container | The Function URL, or `api.backendmasters.in` |
| Database, auth, images | Supabase, in Mumbai (`ap-south-1`)            | Supabase's own                               |

Keep the API and Supabase in the same region, because every API call pays the distance between them.

## Order

Each step needs the one before it.

### 1. Supabase

Create the project, then follow "Setting up production" in `ADMIN.md`: turn off sign-ups, apply the migrations, and create your administrator.

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

```bash
npx supabase db push
```

### 2. API

Build the image from the repository root:

```bash
docker build -f apps/api/Dockerfile -t backendmasters-api .
```

Run it with these settings. It refuses to start in production if any is missing.

| Setting                    | Value                                      |
| -------------------------- | ------------------------------------------ |
| `SUPABASE_URL`             | Project URL                                |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key                            |
| `SUPABASE_SECRET_KEY`      | Secret key. This host only, never Vercel   |
| `CORS_ORIGINS`             | `https://backendmasters.in`                |
| `WEB_REVALIDATE_URL`       | `https://backendmasters.in/api/revalidate` |
| `REVALIDATE_SECRET`        | Generate with `openssl rand -hex 32`       |
| `TRUST_PROXY_HOPS`         | Optional. See below                        |

`NODE_ENV=production` is already set in the image, and it listens on port 4000 unless `PORT` says otherwise. The container's health check is `GET /api/v1/health`. Swagger is off in production unless `SWAGGER_ENABLED=true`.

Rate limits are counted in Supabase, so any number of copies can run and share one count.

`TRUST_PROXY_HOPS` tells the API how many proxies sit in front of it, so rate limits see each caller's real address. It defaults to 1 in production, which suits Render, Railway and Fly. Set it to 0 if requests reach the API directly. On AWS Lambda it isn't used: the address comes from AWS itself.

#### On AWS Lambda

The same image runs on Lambda. It includes the [Lambda Web Adapter](https://github.com/aws/aws-lambda-web-adapter), which turns each invocation into an HTTP request to the server and does nothing anywhere else. `infra/aws/template.yaml` creates:

- the function, on arm64 with 1 GB of memory, in the region you deploy to. Use Mumbai (`ap-south-1`), next to Supabase.
- a Function URL. Only the website's server calls the API, so it needs no custom domain.
- an EventBridge schedule that runs once a minute. It publishes scheduled articles and removes old rate-limit counts. A long-running server does this on a timer instead.
- a log group that keeps logs for 14 days.

You need the [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) and Docker. From the repository root:

```bash
sam build --template-file infra/aws/template.yaml
```

```bash
sam deploy --guided --region ap-south-1
```

The guided deploy asks for the settings in the table above, hiding the two secret ones, and offers to save the rest in `samconfig.toml`. It prints `FunctionUrl` at the end: set Vercel's `API_URL` to it followed by `api/v1`, with no double slash.

Things to know:

- **Set a budget alert first.** In AWS Billing, create a monthly budget of $1 so any charge emails you.
- **The first request after a quiet spell takes 1–2 seconds** while a new copy starts. Readers rarely see it, because the website caches API answers.
- **Images don't pass through Lambda.** The admin's browser uploads them straight to Supabase Storage, so the 6 MB Lambda request limit doesn't apply.
- **The template hasn't been deployed yet.** The image and the app's Lambda behaviour were tested locally, but not on AWS. Check the steps under "Check after deploying".

### 3. Web

Create a Vercel project with the root directory `apps/web`. `vercel.json` installs and builds from the repository root.

| Setting                                | Value                                  |
| -------------------------------------- | -------------------------------------- |
| `API_URL`                              | The API's address, ending in `/api/v1` |
| `NEXT_PUBLIC_SITE_URL`                 | `https://backendmasters.in`            |
| `NEXT_PUBLIC_SUPABASE_URL`             | Project URL                            |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key                        |
| `REVALIDATE_SECRET`                    | The same value as on the API. Required |

`REVALIDATE_SECRET` also proves the site's requests to the API come from the site. Without it, the site still works, but rate limits are off and the site's own calls count against the API's per-address limit for direct callers.

`NEXT_PUBLIC_SITE_URL` goes into canonical addresses, the sitemap and structured data. If it's wrong, search engines are told the wrong address, so check it first if anything looks off. Set the API's address before the first build, because the build prerenders published content. A build with the API down still succeeds, and pages catch up within about a minute of it returning.

### 4. Domains

Point `backendmasters.in` at Vercel. On a container host, also point `api.backendmasters.in` at the API; on Lambda, the Function URL is used as it is. Both need HTTPS: the sign-in cookie is only sent over a secure connection in production.

## Check after deploying

1. The API's `/api/v1/health` reports Supabase as `ok`.
2. Sign in at `/admin`, publish a test article, and confirm it appears on the site on the next load.
3. In the editor, you don't see "the live site could not be refreshed". If you do, `WEB_REVALIDATE_URL` or `REVALIDATE_SECRET` is wrong.
4. `/sitemap.xml` lists the article with the real domain.
5. Upload a cover image near 5 MB, and confirm it shows on the published page.
6. On Lambda: schedule a test article a few minutes ahead, and confirm it appears by itself within two minutes of that time.
7. Unpublish and delete the test articles.
8. Submit `https://backendmasters.in/sitemap.xml` in Google Search Console.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and on `master`, using no secrets:

- Formatting, lint, types, unit and integration tests, and a build.
- Access rules and the API against a real local Supabase, started inside the job.
