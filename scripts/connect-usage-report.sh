#!/usr/bin/env bash
# Turns on counting for /admin/usage and connects the report to Hangar. Run it once, on a computer
# where gcloud and vercel are signed in:
#
#   bash scripts/connect-usage-report.sh system-designer-net ~/Code/GitHub/ai/hangar
#
# It creates a Google service account that can read and write this project's Firestore, stores its
# key and a new read key in Vercel (production only), and gives Hangar the read key. No key is
# printed or left in a file here. The site starts counting with its next deployment.
set -euo pipefail

project=${1:?Give the Firebase project id}
hangar=${2:?Give the Hangar folder}
site=https://www.systemdesigner.net
account="usage-report@$project.iam.gserviceaccount.com"
key_name=FUNNEL_KEY_SYSTEMDESIGNER

cd "$(dirname "$0")/.."
[ -f .vercel/project.json ] || { echo "Link this folder to Vercel first: vercel link"; exit 1; }
[ -f "$hangar/scripts/portfolio-dir.mjs" ] || { echo "No Hangar in $hangar"; exit 1; }
if grep -q "^$key_name=" "$hangar/.env.local" 2>/dev/null; then
  echo "Hangar already has $key_name. Remove that line first to connect again."
  exit 1
fi
existing=$(vercel env ls production 2>/dev/null)
if grep -qE 'USAGE_SERVICE_ACCOUNT|FUNNEL_READ_KEY' <<<"$existing"; then
  echo "Vercel already has a usage key. Remove USAGE_SERVICE_ACCOUNT and FUNNEL_READ_KEY there first."
  exit 1
fi

private=$(mktemp -d)
trap 'rm -rf "$private"' EXIT
chmod 700 "$private"

gcloud iam service-accounts describe "$account" --project "$project" >/dev/null 2>&1 ||
  gcloud iam service-accounts create usage-report --project "$project" --display-name "Usage report"
# A new account can take a few seconds to be known everywhere.
for try in 1 2 3 4 5; do
  gcloud projects add-iam-policy-binding "$project" --member "serviceAccount:$account" \
    --role roles/datastore.user --condition None --quiet >/dev/null && break
  [ "$try" = 5 ] && exit 1
  sleep 5
done
gcloud iam service-accounts keys create "$private/google.json" --iam-account "$account" --project "$project"
node -e 'process.stdout.write(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))))' \
  "$private/google.json" | vercel env add USAGE_SERVICE_ACCOUNT production --sensitive

read_key=$(openssl rand -hex 32)
printf %s "$read_key" | vercel env add FUNNEL_READ_KEY production --sensitive
printf '\n%s=%s\n' "$key_name" "$read_key" >>"$hangar/.env.local"

folder=$(cd "$hangar" && node scripts/portfolio-dir.mjs)
mkdir -p "$folder"
node - "$folder/product-people.json" "$site" "$key_name" <<'JS'
const fs = require('fs');
const [file, site, keyEnv] = process.argv.slice(2);
const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
list['systemdesigner.net'] = { name: 'System Designer', report: `${site}/api/admin/funnel`, keyEnv };
fs.writeFileSync(file, `${JSON.stringify(list, null, 2)}\n`);
JS

echo "Connected. Restart Hangar; counting starts with the next deployment of the site."
