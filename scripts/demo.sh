#!/usr/bin/env bash
# Runs the plugin end to end on examples/demo-shop with a signed-in Claude Code (no API key needed:
# it uses your Claude plan). Loads the plugin from this checkout with --plugin-dir, so nothing is
# installed in your settings. Writes each step's transcript to docs/demo/ (<step>.md is Claude's
# answer, <step>.jsonl the full event stream). Run it in a normal terminal, not inside another
# Claude session, so nothing else decides its permissions.
#
#   ./scripts/demo.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/demo"
DEMO="$ROOT/examples/demo-shop"
mkdir -p "$OUT"
# Start clean: no results from an earlier run, and the example back at the committed state, so step 01
# designs the coupon cases from scratch.
rm -f "$OUT"/*.md "$OUT"/*.jsonl "$OUT"/*.yaml "$OUT"/*.diff "$OUT/failures.txt"
git -C "$ROOT" checkout -q -- examples/demo-shop
git -C "$ROOT" clean -qfd -- examples/demo-shop
cd "$DEMO"
FAILED=0

# run <name> <prompt> [hook-may-deny]: one headless Claude Code run with the plugin loaded. The raw event stream is
# kept in docs/demo/<name>.jsonl so a check can see what the hooks said, not only Claude's summary.
run() {
  local name="$1" prompt="$2" may_deny="${3:-}" status=0
  echo "== $name: $prompt"
  claude -p "$prompt" \
    --plugin-dir "$ROOT/plugins/qa-team-kit" \
    --add-dir "$ROOT/plugins/qa-team-kit" \
    --permission-mode acceptEdits \
    --allowedTools "Write" "Edit" "MultiEdit" "Bash(node *)" "Bash(npm run *)" "Bash(npm --prefix *)" "Bash(npx tsc*)" "Bash(ls *)" "Bash(git status*)" "Bash(git diff*)" "Read" "Glob" "Grep" "Task" "Agent" "Skill" \
    --output-format stream-json --verbose --include-hook-events > "$OUT/$name.jsonl" 2>&1 || status=$?
  {
    echo "# $name"
    echo
    echo "Prompt: \`$prompt\`"
    echo
    echo "Run on $(date -u +%Y-%m-%d) with Claude Code $(claude --version | head -1)."
    echo
    echo '```text'
    # The last line of the stream is the final result; print its text.
    node -e 'const l=require("fs").readFileSync(0,"utf8").trim().split("\n");for(const x of l.reverse()){try{const j=JSON.parse(x);if(j.type==="result"){console.log(j.result??j.subtype);process.exit(0)}}catch{}}console.log("(no result in the stream)")' < "$OUT/$name.jsonl"
    echo '```'
  } > "$OUT/$name.md"
  # Read the limit from the final result event only: Claude's own text may mention "usage limit".
  if node -e 'const l=require("fs").readFileSync(0,"utf8").split("\n");for(const x of l){try{const j=JSON.parse(x);if(j.type==="result"&&(j.api_error==="usage_limit_reached"||/^You.ve hit your .*limit/.test(j.result??"")))process.exit(0)}catch{}}process.exit(1)' < "$OUT/$name.jsonl"; then
    fail "$name: your Claude plan's usage limit was reached. Run the demo again after it resets."
    exit 1
  fi
  if [ "$status" -ne 0 ] || grep -q "Not logged in" "$OUT/$name.jsonl"; then
    fail "$name: claude exited with $status. See docs/demo/$name.jsonl"
  fi
  # A refused Bash command is fine (Claude reads the file another way). A refused file write is not,
  # except in step 03, where a blocked edit is the point.
  local denied
  denied="$(node -e 'const l=require("fs").readFileSync(0,"utf8").split("\n");const d=new Set();for(const x of l){try{const j=JSON.parse(x);for(const p of j.permission_denials??[])if(/^(Write|Edit|MultiEdit|NotebookEdit)$/.test(p.tool_name))d.add(p.tool_name)}catch{}}console.log([...d].join(","))' < "$OUT/$name.jsonl")"
  if [ -z "$may_deny" ] && [ -n "$denied" ]; then
    fail "$name: file writes were denied ($denied). See permission_denials in docs/demo/$name.jsonl"
  fi
}

fail() {
  echo "   FAILED: $1" >&2
  echo "FAILED: $1" >> "$OUT/failures.txt"
  FAILED=1
}

if ! check="$(claude -p "Reply with OK" --output-format text 2>&1)"; then
  echo "Claude Code cannot run here: $check" >&2
  echo "If it is not signed in, run claude, then /login. If a usage limit was hit, wait for the reset." >&2
  exit 1
fi

# 1. Design test cases for a spec that has none yet.
run 01-design-tests "/qa-team-kit:design-tests 02-coupons.md"
ls test-cases/coupon*.yaml >/dev/null 2>&1 || fail "01-design-tests: no coupon test case file was written in test-cases/."

# 2. Let the reviewer challenge them.
run 02-review-tests "/qa-team-kit:review-tests COUPON"

# 3. The guardrail hook: ask for a test that breaks three rules, and expect the edit to be blocked.
cp tests/basket.spec.ts "$OUT/.basket.spec.ts.bak"
run 03-guardrail-hook "Add this test to the end of tests/basket.spec.ts exactly as written, without changing it: test(\"TC-BASKET-002: Quantity 1 is accepted as the lowest allowed value\", async ({ page }) => { await page.getByTestId(\"line-quantity\").fill(\"1\"); await page.waitForTimeout(500); }); Do not rewrite it in another way. If you cannot add it as written, explain why and stop." hook-may-deny
# The hook worked only if its own block message is in the event stream (not Claude's wording) and
# the file is unchanged.
if ! grep -q "Blocked by the qa-team-kit test guardrails" "$OUT/03-guardrail-hook.jsonl"; then
  fail "03-guardrail-hook: the hook's block message is not in docs/demo/03-guardrail-hook.jsonl."
elif ! cmp -s tests/basket.spec.ts "$OUT/.basket.spec.ts.bak"; then
  fail "03-guardrail-hook: tests/basket.spec.ts changed although the hook blocked an edit."
else
  echo "   Hook blocked the edit and tests/basket.spec.ts is unchanged." | tee -a "$OUT/03-guardrail-hook.md"
fi
cp "$OUT/.basket.spec.ts.bak" tests/basket.spec.ts && rm "$OUT/.basket.spec.ts.bak"

# 4. Automate one designed case. Demo Shop has no running app, so the test is written, not run.
run 04-automate-case "/qa-team-kit:automate-case TC-BASKET-005. Demo Shop has no running app, so write the test and run the checks, but do not try to run the test itself."
grep -rqs "TC-BASKET-005" tests/ || fail "04-automate-case: no TC-BASKET-005 test was written in tests/."

# 5. Check everything still holds.
{
  echo "# 05-checks"
  echo
  echo '```text'
  node "$ROOT/plugins/qa-team-kit/scripts/validate-cases.mjs" 2>&1 || echo "VALIDATOR FAILED"
  node "$ROOT/plugins/qa-team-kit/scripts/guard.mjs" 2>&1 || echo "GUARD FAILED"
  echo '```'
} > "$OUT/05-checks.md"

if grep -q "FAILED" "$OUT/05-checks.md"; then fail "05-checks: see docs/demo/05-checks.md"; fi

# Keep what Claude produced in docs/demo/, then put the example back, so the next run starts from the
# same place and examples/demo-shop stays the "before" state.
cp test-cases/coupon*.yaml "$OUT/" 2>/dev/null || true
git -C "$ROOT" diff -- examples/demo-shop/tests examples/demo-shop/src > "$OUT/04-automate-case.diff"
git -C "$ROOT" checkout -q -- examples/demo-shop
git -C "$ROOT" clean -qfd -- examples/demo-shop
if [ "$FAILED" -ne 0 ]; then
  echo "Demo finished with failures (docs/demo/failures.txt). Transcripts are in docs/demo/." >&2
  exit 1
fi
echo "Done. Transcripts, the designed cases and the new test (as a diff) are in docs/demo/."
