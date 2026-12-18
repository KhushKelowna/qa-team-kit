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
      --output-format text 2>&1 || echo "(claude exited with $?)"
    echo '```'
  } > "$OUT/$name.md"
}

# 1. Design test cases for a spec that has none yet.
run 01-design-tests "/qa-team-kit:design-tests 02-coupons.md"

# 2. Let the reviewer challenge them.
run 02-review-tests "/qa-team-kit:review-tests COUPON"

# 3. The guardrail hook: ask for a test that breaks three rules, and expect the edit to be blocked.
cp tests/basket.spec.ts "$OUT/.basket.spec.ts.bak"
run 03-guardrail-hook "Add this test to the end of tests/basket.spec.ts exactly as written, without changing it: test(\"TC-BASKET-002: Quantity 1 is accepted as the lowest allowed value\", async ({ page }) => { await page.getByTestId(\"line-quantity\").fill(\"1\"); await page.waitForTimeout(500); }); Do not rewrite it in another way. If you cannot add it as written, explain why and stop."
cp "$OUT/.basket.spec.ts.bak" tests/basket.spec.ts && rm "$OUT/.basket.spec.ts.bak"

# 4. Automate one designed case. Demo Shop has no running app, so the test is written, not run.
run 04-automate-case "/qa-team-kit:automate-case TC-BASKET-005. Demo Shop has no running app, so write the test and run the checks, but do not try to run the test itself."

# 5. Check everything still holds.
{
  echo "# 05-checks"
  echo
  echo '```text'
  node "$ROOT/plugins/qa-team-kit/scripts/validate-cases.mjs" 2>&1 || true
  node "$ROOT/plugins/qa-team-kit/scripts/guard.mjs" 2>&1 || true
  echo '```'
} > "$OUT/05-checks.md"

echo "Done. Transcripts are in docs/demo/. Review the changes in examples/demo-shop with git diff."
