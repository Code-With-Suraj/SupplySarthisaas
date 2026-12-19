# Deployment & Operations Guide — SupplySarthi 2.0

## 1. Environment Variables
Copy `.env.example` to `.env` for frontend Vite variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_RAZORPAY_KEY_ID`, `VITE_APP_URL`, `VITE_APP_NAME`).
Configure protected backend secrets in Supabase Edge Functions (`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `EMAIL_API_KEY`, `WHATSAPP_API_KEY`).

## 2. Supabase Database & Edge Functions
```bash
npx supabase link --project-ref <your-dev-project-ref>
npx supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
npx supabase functions deploy create-payment-order
npx supabase functions deploy verify-payment
npx supabase functions deploy razorpay-webhook
npx supabase functions deploy reconcile-payment
```

## 3. Vercel Frontend Deployment
`vercel.json` is pre-configured for Vite SPA routing and `sw.js` no-cache headers:
```bash
npm run build
npx vercel --prod
```

## 4. Database Backup & Restore
```bash
# Backup
pg_dump "$DATABASE_URL" --format=custom --file=supplysarthi_backup.dump
# Restore
pg_restore --dbname="$DATABASE_URL" --clean --if-exists supplysarthi_backup.dump
```

