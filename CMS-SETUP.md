# CMS Setup — Sveltia CMS (GitHub Backend)

The blog is managed via Sveltia CMS at `/admin/`. Content is stored as Markdown files in `content/posts/` and committed to GitHub.

## Prerequisites

1. Deploy the site with `npm run build` (outputs to `_site/`)
2. Ensure the site is accessible at `https://southafricasdr.com`

## Editor Access (GitHub Access Token)

Editors sign in with a personal GitHub access token. There is no "Sign In with GitHub" button: it needs a separate OAuth login service, which this site does not have, so `admin/config.yml` sets `auth_methods: [token]`.

The type of token depends on the GitHub account:

- **Signing in as `leadmakerAgency` (the repo owner):** create a **fine-grained token** (GitHub → Settings → Developer settings → Personal access tokens). Select only the `South-Africa-SDR` repository and set **Contents** to **Read and write**.
- **Signing in as another GitHub account:** first add the account as a collaborator with write access on `leadmakerAgency/South-Africa-SDR`. Then create a **classic token** with the `public_repo` scope. Fine-grained tokens do not work for collaborators on a repo owned by another personal account.

Set an expiry date on the token and treat it like a password: never share it or commit it to this repo. When it expires, create a new one and sign in again.

## Editor Workflow

1. Open `https://southafricasdr.com/admin/`
2. Click **Sign In Using Access Token** and paste your token
3. Create or edit blog posts, upload featured images
4. Save → CMS commits `.md` + media to GitHub
5. Hosting rebuilds automatically → post appears at `/blog/[slug]/`

## Publishing Posts

- Set `draft: false` and `date` ≤ today to publish
- In production, drafts and future-dated posts are hidden automatically
- To schedule a post, set `draft: false` and a future `date`. It goes live on that date, shortly after 00:05 UTC (see below)
- Local preview: `npm run dev` shows all posts including drafts

## Scheduled Posts (Daily Rebuild)

Future-dated posts are filtered out when the site is built, so the site must be rebuilt for them to appear. A Vercel cron job (`crons` in `vercel.json`) calls `/api/rebuild/` every day at 00:05 UTC, and `api/rebuild.js` triggers a new production build through a deploy hook.

One-time setup in the Vercel project `south-africa-sdr`:

1. **Settings → Git → Deploy Hooks:** create a hook named `daily-rebuild` for branch `main` and copy its URL
2. **Settings → Environment Variables:** add both for **Production** only, marked as sensitive
   - `DEPLOY_HOOK_URL`: the hook URL from step 1
   - `CRON_SECRET`: a random string of at least 16 letters and numbers
3. Redeploy production, because new variables only apply to new deployments
4. **Settings → Cron Jobs:** click **Run** next to `/api/rebuild/`, then check that a new production deployment starts

The path in `vercel.json` must keep its trailing slash: `trailingSlash` is on, and Vercel cron does not follow redirects.

## Build Commands

```bash
npm install          # first time only
npm run dev          # local dev server with live reload
npm run build        # production build → _site/
```

## Netlify Alternative

If deploying to Netlify, you can use **Netlify Identity + Git Gateway** instead of GitHub access tokens. Enable Identity in Netlify dashboard and add the Git Gateway plugin.
