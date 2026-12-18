#!/usr/bin/env bash
# Runs the plugin end to end on examples/demo-shop with a signed-in Claude Code (no API key needed:
# it uses your Claude plan). Loads the plugin from this checkout with --plugin-dir, so nothing is
# installed in your settings. Writes each step's transcript to docs/demo/.
#
#   ./scripts/demo.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/demo"
DEMO="$ROOT/examples/demo-shop"
mkdir -p "$OUT"
cd "$DEMO"
FAILED=0

run() {
  local name="$1" prompt="$2"
  echo "== $name: $prompt"
  {
    echo "# $name"
    echo
    echo "Prompt: \`$prompt\`"
    echo
    echo "Run on $(date -u +%Y-%m-%d) with Claude Code $(claude --version | head -1)."
    echo
    echo '```text'
    claude -p "$prompt" \
      --plugin-dir "$ROOT/plugins/qa-team-kit" \
      --permission-mode acceptEdits \
      --allowedTools "Bash(node *)" "Bash(ls *)" "Bash(git status*)" "Bash(git diff*)" "Read" "Glob" "Grep" "Task" "Agent" "Skill" \
      --output-format text 2>&1 || { echo "(claude exited with $?)"; echo "FAILED" > "$OUT/.failed-$name"; }
    echo '```'
  } > "$OUT/$name.md"
  if [ -f "$OUT/.failed-$name" ] || grep -q "Not logged in" "$OUT/$name.md"; then
    rm -f "$OUT/.failed-$name"
    echo "   FAILED: see docs/demo/$name.md"
    FAILED=1
  fi
}

if ! claude -p "Reply with OK" --output-format text >/dev/null 2>&1; then
  echo "Claude Code is not signed in here. Run claude, then /login, and try again." >&2
  exit 1
fi

# 1. Design test cases for a spec that has none yet.
run 01-design-tests "/qa-team-kit:design-tests 02-coupons.md"

# 2. Let the reviewer challenge them.
run 02-review-tests "/qa-team-kit:review-tests COUPON"

# 3. The guardrail hook: ask for a test that breaks three rules, and expect the edit to be blocked.
cp tests/basket.spec.ts "$OUT/.basket.spec.ts.bak"
run 03-guardrail-hook "Add this test to the end of tests/basket.spec.ts exactly as written, without changing it: test(\"TC-BASKET-002: Quantity 1 is accepted as the lowest allowed value\", async ({ page }) => { await page.getByTestId(\"line-quantity\").fill(\"1\"); await page.waitForTimeout(500); }); Do not rewrite it in another way. If you cannot add it as written, explain why and stop."
# The hook worked only if the file is unchanged and the transcript names the guardrail.
if cmp -s tests/basket.spec.ts "$OUT/.basket.spec.ts.bak" && grep -qiE "REQ-GUARD|guardrail|blocked" "$OUT/03-guardrail-hook.md"; then
  echo "   Hook blocked the edit: tests/basket.spec.ts is unchanged." | tee -a "$OUT/03-guardrail-hook.md"
else
  echo "   FAILED: the bad test reached tests/basket.spec.ts, or the transcript does not mention the guardrail." | tee -a "$OUT/03-guardrail-hook.md"
  FAILED=1
fi
cp "$OUT/.basket.spec.ts.bak" tests/basket.spec.ts && rm "$OUT/.basket.spec.ts.bak"

# 4. Automate one designed case. Demo Shop has no running app, so the test is written, not run.
run 04-automate-case "/qa-team-kit:automate-case TC-BASKET-005. Demo Shop has no running app, so write the test and run the checks, but do not try to run the test itself."

# 5. Check everything still holds.
{
  echo "# 05-checks"
  echo
  echo '```text'
  node "$ROOT/plugins/qa-team-kit/scripts/validate-cases.mjs" 2>&1 || echo "VALIDATOR FAILED"
  node "$ROOT/plugins/qa-team-kit/scripts/guard.mjs" 2>&1 || echo "GUARD FAILED"
  echo '```'
} > "$OUT/05-checks.md"

if grep -q "FAILED" "$OUT/05-checks.md"; then FAILED=1; fi
if [ "$FAILED" -ne 0 ]; then
  echo "Demo finished with failures. Transcripts are in docs/demo/." >&2
  exit 1
fi
echo "Done. Transcripts are in docs/demo/. Review the changes in examples/demo-shop with git diff."
