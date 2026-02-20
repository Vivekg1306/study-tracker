# Deployment Guide

This guide walks you through deploying Study Tracker to production.

## Prerequisites

- GitHub account
- Vercel account (free tier)
- Supabase project (free tier)

## Step 1: Setup Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migration:
   - Go to SQL Editor
   - Copy contents from `db/migrations/001_initial_schema.sql`
   - Execute the SQL

3. Get your credentials from Settings → API:
   - Project URL (e.g., `https://abc123.supabase.co`)
   - Anon/Public key
   - Service role key (keep secret!)

## Step 2: Deploy Frontend to Vercel

### Option A: Via GitHub (Recommended)

1. Push your code to GitHub:
   ```bash
   git remote add origin https://github.com/yourusername/study-tracker.git
   git push -u origin main
   ```

2. Go to [vercel.com](https://vercel.com/new)

3. Import your repository

4. Configure project:
   - Framework Preset: `Vite`
   - Root Directory: `apps/web`
   - Build Command: `cd ../.. && pnpm install && cd apps/web && pnpm build`
   - Output Directory: `dist`
   - Install Command: `pnpm install`

5. Add Environment Variables:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

6. Deploy!

### Option B: Via Vercel CLI

```bash
pnpm install -g vercel
cd apps/web
vercel
```

Follow prompts and add environment variables when asked.

## Step 3: Deploy Backend

### Option A: Vercel Serverless Functions (Simple)

Your backend is already configured to deploy as serverless functions alongside the frontend. The `vercel.json` at the root handles routing.

1. Add backend environment variables in Vercel dashboard:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_KEY=your-service-role-key
   SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_JWT_SECRET=your-jwt-secret
   ```

2. Redeploy:
   ```bash
   git push origin main
   ```

### Option B: Render (For Always-On Backend)

If you need an always-on server or background workers:

1. Go to [render.com](https://render.com)

2. Create New → Web Service

3. Connect your GitHub repository

4. Configure:
   - Name: `study-tracker-api`
   - Root Directory: `apps/api`
   - Environment: `Node`
   - Build Command: `pnpm install && pnpm build`
   - Start Command: `pnpm start`

5. Add Environment Variables:
   ```
   PORT=3001
   NODE_ENV=production
   SUPABASE_URL=...
   SUPABASE_SERVICE_KEY=...
   SUPABASE_ANON_KEY=...
   SUPABASE_JWT_SECRET=...
   ```

6. Deploy

7. Update frontend API URL:
   - In Vercel, add: `VITE_API_URL=https://your-app.onrender.com`
   - Update `apps/web/src/lib/api.ts` to use `import.meta.env.VITE_API_URL` if set

## Step 4: Configure Custom Domain (Optional)

### In Vercel:
1. Go to Project Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed

### In Render:
1. Go to Settings → Custom Domains
2. Add domain and update DNS

## Step 5: Setup CI/CD

CI/CD is already configured via `.github/workflows/ci.yml`.

On every push to `main`:
- Linting runs
- Tests execute
- Build is verified
- Vercel auto-deploys (if connected)

## Step 6: Monitor & Maintain

### Vercel Dashboard
- View deployments
- Check logs
- Monitor analytics

### Supabase Dashboard
- Monitor database
- View auth users
- Check API usage

### Render Dashboard (if using)
- View logs
- Monitor resources
- Check uptime

## Environment Variables Summary

### Frontend (Vercel)
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Backend (Vercel or Render)
```
NODE_ENV=production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_JWT_SECRET=your-jwt-secret
```

## Troubleshooting

### Build fails on Vercel
- Ensure pnpm is being used (check install command)
- Verify all dependencies are in package.json
- Check build logs for specific errors

### API 500 errors
- Verify environment variables are set correctly
- Check Supabase connection
- Review server logs in Vercel or Render

### CORS issues
- Ensure backend CORS is configured for your frontend domain
- Check that API routes are properly proxied

### Database connection fails
- Verify Supabase credentials
- Check if project is paused (free tier auto-pauses)
- Ensure RLS policies are correctly set

## Rollback

### Vercel
1. Go to Deployments
2. Find previous working deployment
3. Click "Promote to Production"

### Render
1. Go to Events
2. Find previous successful deploy
3. Click "Redeploy"

## Scaling Considerations

### Free Tier Limits

**Vercel (Hobby)**
- 100 GB bandwidth/month
- Serverless function: 100 GB-hrs/month
- 6,000 build minutes/month

**Supabase (Free)**
- 500 MB database
- 1 GB file storage
- 2 GB bandwidth

**Render (Hobby)**
- 750 hours/month free
- Sleeps after 15 min inactivity

### When to Upgrade
- High traffic (>10k MAU)
- Need 24/7 uptime
- Database grows >500 MB
- Want priority support

## Security Checklist

- [ ] All secrets in environment variables (never in code)
- [ ] Supabase RLS policies enabled
- [ ] JWT validation working
- [ ] HTTPS enforced
- [ ] API rate limiting considered
- [ ] Regular backups configured

## Post-Deployment

1. Test all features in production
2. Run the seed script to create demo data:
   ```bash
   # Update .env with production Supabase credentials
   pnpm --filter api tsx scripts/seed.ts
   ```
3. Monitor error logs for first 24 hours
4. Share with users and collect feedback!

---

Need help? Open an issue on GitHub!


