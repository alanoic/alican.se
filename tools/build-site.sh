#!/usr/bin/env bash
# Collects the public files in _site and prints the page to a PDF, the CV that the site offers.
# Usage: tools/build-site.sh [path to Chrome or Chromium]
set -euo pipefail
cd "$(dirname "$0")/.."

chrome="${1:-google-chrome}"
pdf="_site/Alican-Bircan-CV.pdf"

rm -rf _site
mkdir _site
cp -r index.html favicon.ico site.webmanifest css fonts images js _site/

"$chrome" --headless --no-sandbox --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=5000 --print-to-pdf="$pdf" "file://$PWD/_site/index.html"

# A missing or broken PDF stops the deploy, so the live site keeps the last good one.
[ "$(head -c 5 "$pdf")" = "%PDF-" ] || { echo "The PDF was not created."; exit 1; }

pages=$(grep -acE '/Type ?/Page([^s]|$)' "$pdf" || true)
echo "Built $pdf with $pages page(s)."
if [ "$pages" -ne 1 ]; then
  echo "::warning::The CV is $pages pages long. Shorten the text or adjust the print styles in css/style.css."
fi
