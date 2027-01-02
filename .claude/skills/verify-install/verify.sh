#!/usr/bin/env bash
# Downloads consent-banner.js through the real UI and runs it on a plain page.
set -euo pipefail
B=~/.claude/skills/gstack/browse/dist/browse
APP=http://localhost:5199 SITE=http://127.0.0.1:8971
DIR=$(mktemp -d)
PIDS=()
trap 'kill "${PIDS[@]}" 2>/dev/null || true; rm -rf "$DIR"' EXIT
[ -x "$B" ] || { echo "FAIL gstack browser not found at $B"; exit 1; }
for p in 5199 8971; do
  if lsof -ti "tcp:$p" -sTCP:LISTEN >/dev/null; then echo "FAIL port $p is in use"; exit 1; fi
done

node_modules/.bin/vite --port 5199 --strictPort >"$DIR/vite.log" 2>&1 & PIDS+=($!)
mkdir "$DIR/site"
python3 -m http.server 8971 --bind 127.0.0.1 --directory "$DIR/site" >/dev/null 2>&1 & PIDS+=($!)

js() { "$B" js "$1"; }
# wait_for <label> <js expression>: PASS once it is true, FAIL after about 10 s.
wait_for() {
  for _ in $(seq 40); do
    if js "($2) ? 'yes-ok' : 'not-yet'" 2>/dev/null | grep -q yes-ok; then echo "PASS $1"; return; fi
    sleep 0.25
  done
  echo "FAIL $1"; exit 1
}
for u in $APP $SITE; do curl -s --retry 20 --retry-delay 1 --retry-connrefused -o /dev/null "$u"; done

# This port has its own storage, so clearing it cannot touch banners made on 5173.
"$B" goto $APP/ >/dev/null; js "localStorage.clear()" >/dev/null; "$B" reload >/dev/null
wait_for "app opens" "document.querySelector('form input')"
js "(()=>{const i=document.querySelector('form input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'www.example.com');i.dispatchEvent(new Event('input',{bubbles:true}))})()" >/dev/null
js "document.querySelector('button[type=submit]').click()" >/dev/null
wait_for "visitors step opens" "document.querySelector('iframe')"
js "[...document.querySelectorAll('button')].find(b=>b.textContent==='Create Banner').click()" >/dev/null
wait_for "banner created" "[...document.querySelectorAll('h1')].some(h=>h.textContent==='Edit the banner')"
js "(()=>{const o=URL.createObjectURL;URL.createObjectURL=b=>{b.text().then(t=>window.__file=btoa(t));return o.call(URL,b)};[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Install').click()})()" >/dev/null
wait_for "install screen opens" "[...document.querySelectorAll('button')].some(b=>/^Download consent/.test(b.textContent))"
js "[...document.querySelectorAll('button')].find(b=>/^Download consent/.test(b.textContent)).click()" >/dev/null
wait_for "file downloads" "window.__file"
js "window.__file" | python3 -c 'import sys,re,base64;sys.stdout.buffer.write(base64.b64decode(re.search(r"[A-Za-z0-9+/=]{1000,}",sys.stdin.read())[0]))' >"$DIR/site/consent-banner.js"
echo '<!doctype html><head><script src="/consent-banner.js"></script></head><body><h1>Plain site</h1></body>' >"$DIR/site/index.html"

BTN="[...document.querySelectorAll('*')].flatMap(e=>e.shadowRoot?[...e.shadowRoot.querySelectorAll('button')]:[]).filter(b=>b.getClientRects().length)"
GTAG="(window.dataLayer||[]).map(a=>Array.from(a)).filter(a=>a[0]==='consent')"
GRANTED="$GTAG.some(a=>a[2].analytics_storage==='granted'||a[2].ad_storage==='granted')"
fresh() {
  "$B" goto $SITE/ >/dev/null
  js "localStorage.clear();document.cookie.split('; ').forEach(c=>document.cookie=c.split('=')[0]+'=;path=/;max-age=0')" >/dev/null
  "$B" reload >/dev/null
}
click() { js "$BTN.find(b=>b.textContent.trim()==='$1').click()" >/dev/null; }

fresh
wait_for "banner shows on a plain page" "$BTN.some(b=>b.textContent.trim()==='Accept All')"
wait_for "consent is denied by default" "$GTAG[0][1]==='default'&&$GTAG[0][2].analytics_storage==='denied'&&$GTAG[0][2].ad_storage==='denied'&&!$GRANTED"
click "Reject All"
wait_for "Reject All hides the banner and grants nothing" "document.cookie.includes('cc_consent')&&!$BTN.some(b=>b.textContent.trim()==='Accept All')&&!$GRANTED"
fresh
wait_for "banner shows again for a new visitor" "$BTN.some(b=>b.textContent.trim()==='Accept All')"
click "Accept All"
wait_for "Accept All saves the choice and tells Google" "document.cookie.includes('cc_consent')&&$GTAG.some(a=>a[1]==='update'&&a[2].analytics_storage==='granted'&&a[2].ad_storage==='granted')"
"$B" reload >/dev/null
wait_for "banner stays hidden on the next visit" "$BTN.length>0&&!$BTN.some(b=>b.textContent.trim()==='Accept All')"
echo "All install checks passed"
