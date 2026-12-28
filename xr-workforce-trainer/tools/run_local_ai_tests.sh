#!/usr/bin/env bash
# Runs the API test twice against a local wrangler dev:
#  1) mocked Gemini (vars in wrangler.local.jsonc) -> expects source=gemini, then a forced Gemini 500 -> fallback
#  2) no key (wrangler.local.nokey.jsonc) -> expects rule-based fallback and /api/ai-status disabled
set -u
cd "$(dirname "$0")"

stop_workers() {
  pkill -f "wrangler[.]local" 2>/dev/null
  pkill -f "workerd[ ]serve" 2>/dev/null
  pkill -f "mock_gemini[.]mjs" 2>/dev/null
  sleep 1
}
wait_worker() {
  for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:8787/api/health && return 0; sleep 0.5; done
  return 1
}

stop_workers
rm -rf .wrangler/state/v3/d1
node mock_gemini.mjs > /tmp/mock-gemini.log 2>&1 &
sleep 1

npx wrangler dev --config wrangler.local.jsonc --port 8787 --ip 127.0.0.1 > /tmp/wrangler-mock.log 2>&1 &
if ! wait_worker; then echo "worker (mock) did not start"; tail -20 /tmp/wrangler-mock.log; stop_workers; exit 1; fi
echo "===== RUN 1: Gemini mock ====="
AI_MODE=mock node test-api.mjs; R1=$?
pkill -f "wrangler[.]local" 2>/dev/null; pkill -f "workerd[ ]serve" 2>/dev/null; sleep 1
rm -rf .wrangler/state/v3/d1

npx wrangler dev --config wrangler.local.nokey.jsonc --port 8787 --ip 127.0.0.1 > /tmp/wrangler-nokey.log 2>&1 &
if ! wait_worker; then echo "worker (nokey) did not start"; tail -20 /tmp/wrangler-nokey.log; stop_workers; exit 1; fi
echo "===== RUN 2: no Gemini key ====="
AI_MODE=nokey node test-api.mjs; R2=$?
stop_workers
echo "RUN1_EXIT=$R1 RUN2_EXIT=$R2"
exit $((R1 + R2))
