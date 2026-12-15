#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
web=${1:-../alfa-demo-stand-new}
if [ ! -f "$web/src/lib/mobileRedirect.ts" ]; then
  echo "Expected the web repository at $web" >&2
  exit 1
fi

npm run build
NEXT_PUBLIC_BASE_PATH='' NEXT_PUBLIC_MOBILE_URL=/mobile/ npm --prefix "$web" run build

# Keep mobile assets outside the web service worker's precache manifest.
mkdir "$web/out/mobile"
cp -R dist/. "$web/out/mobile/"
test -s "$web/out/mobile/index.html"
grep -Fq 'location.replace("/mobile/")' "$web/out/index.html" || {
  echo "Missing mobile redirect in the exported home page" >&2
  exit 1
}
echo "Site ready in $web/out/"
