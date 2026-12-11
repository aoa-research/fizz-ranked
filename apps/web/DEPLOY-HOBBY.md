# Vercel Hobby + public level host

Hobby cannot add collaborators. Use a **public** GitHub repo and deploy from the **Vercel account that owns the Hobby project** (admin@aoa.capital).

## 1. GitHub (org owner)

1. Sign in as **admin@aoa.capital**.
2. Open `aoa-research/fizz-ranked` → **Settings** → **Danger zone** → **Change repository visibility** → **Public**.
3. On a machine with git configured as admin:

   ```bash
   git pull origin main
   git config user.name "AOA Research"
   git config user.email "admin@aoa.capital"
   git commit --allow-empty -m "chore: trigger Vercel production deploy"
   git push origin main
   ```

   Or re-author the level commit (only if you intend to rewrite `main`):

   ```bash
   git commit --amend --author="AOA Research <admin@aoa.capital>" --no-edit
   git push --force-with-lease origin main
   ```

## 2. Vercel (Hobby)

1. Sign in as **admin@aoa.capital**.
2. **Add New… → Project** → import **`aoa-research/fizz-ranked`** (public).
3. **Root Directory:** `apps/web`
4. Build/install: leave as `apps/web/vercel.json` (monorepo prepare script).
5. **Environment variables:** none required for `/level/*` only. Add `DATABASE_URL` / `CF_EMAIL_*` later for newsletter (Vercel dashboard only — never commit).

## 3. Verify

- `https://<your-domain>/level/asu-alpha`

Secrets stay in Vercel env; public repo only ships static level assets and app code.