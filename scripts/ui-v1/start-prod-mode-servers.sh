#!/bin/zsh
export PATH=/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
cd ~/Developer/supermarket-web
lsof -ti tcp:54321 | xargs kill 2>/dev/null; pkill -f "next start -p 34"; sleep 2; rm -rf .next/cache/fetch-cache
STUB_SCENARIO=${STUB_SCENARIO:-live-28dec} STUB_PORT=54321 nohup node /tmp/stub/full-server.mjs > /tmp/stub-full.log 2>&1 < /dev/null &
COMMON=(APP_ENV=production NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=stub SUPABASE_SERVICE_ROLE_KEY=stub SUPABASE_READ_ONLY=true RESEND_API_KEY=re_stub MAGIC_LINK_SECRET=local-test-magic-link-secret-0123456789 CRON_SECRET=stub-secret NEXT_TELEMETRY_DISABLED=1 UI_V1_INTERNAL_SUBSCRIBERS=3f1c2b9a-1111-4222-8333-944455556666)
env $COMMON UI_V1_MODE=off NEXT_PUBLIC_SITE_URL=http://localhost:3401 nohup npx next start -p 3401 > /tmp/ui-3401.log 2>&1 < /dev/null &
env $COMMON UI_V1_MODE=internal NEXT_PUBLIC_SITE_URL=http://localhost:3402 nohup npx next start -p 3402 > /tmp/ui-3402.log 2>&1 < /dev/null &
env $COMMON UI_V1_MODE=on NEXT_PUBLIC_SITE_URL=http://localhost:3403 nohup npx next start -p 3403 > /tmp/ui-3403.log 2>&1 < /dev/null &
sleep 8; echo PRODMODE_UP
