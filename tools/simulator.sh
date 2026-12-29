#!/bin/sh
set -eu
: "${VEGA_CLI:=vega}"
: "${VVD_PATH:?Set VVD_PATH to a dedicated virtual device root}"
package=${1:?Provide the AArch64 package}
app=com.yichuanhuang.bilibilivega.main
test -s "$package"
node - "$package" <<'NODE'
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const file = process.argv[2];
if (!file.endsWith('-aarch64.vpkg')) throw Error('Expected the AArch64 build output');
const expected = fs.readFileSync(file + '.sha256', 'utf8').trim().split(/\s+/)[0];
const actual = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if (actual !== expected) throw Error('Simulator package SHA-256 mismatch');
NODE

# A custom guest can be connected even when the CLI reports running=false.
status=$("$VEGA_CLI" virtual-device status)
if ! node -e 'if (JSON.parse(process.argv[1]).running !== false) process.exit(1)' "$status" ||
   "$VEGA_CLI" device is-connected -d Simulator > /dev/null 2>&1; then
  echo 'Cannot start a new simulator safely. Check existing instances.' >&2
  exit 1
fi
"$VEGA_CLI" virtual-device start -p "$VVD_PATH" -t 55
trap '"$VEGA_CLI" virtual-device stop -p "$VVD_PATH"' EXIT
"$VEGA_CLI" device is-connected -d Simulator
status=$("$VEGA_CLI" device is-app-installed -d Simulator -a "$app")
case "$status" in
  false|*'not installed'*) "$VEGA_CLI" device install-app -d Simulator -p "$package" ;;
  true|*"is installed"*) echo "Launching the installed application without replacement" ;;
  *) echo 'Existing installation or unknown device state' >&2; exit 1 ;;
esac
"$VEGA_CLI" device launch-app -d Simulator -a "$app"
"$VEGA_CLI" device is-app-running -d Simulator -a "$app"
sleep 10
"$VEGA_CLI" device is-app-running -d Simulator -a "$app"
