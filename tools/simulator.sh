#!/bin/sh
set -eu
: "${VEGA_CLI:=vega}"
: "${VVD_PATH:?Set VVD_PATH to a dedicated virtual device root}"
package=${1:?Provide the AArch64 package}
app=com.yichuanhuang.bilibilivega.main
test -s "$package"
"$VEGA_CLI" virtual-device start -p "$VVD_PATH" -t 55
trap '"$VEGA_CLI" virtual-device stop' EXIT
"$VEGA_CLI" device list
"$VEGA_CLI" device is-connected -d Simulator
status=$("$VEGA_CLI" device is-app-installed -d Simulator -a "$app")
case "$status" in
  false|*'not installed'*) ;;
  *) echo 'Existing installation or unknown device state' >&2; exit 1 ;;
esac
"$VEGA_CLI" device install-app -d Simulator -p "$package"
"$VEGA_CLI" device launch-app -d Simulator -a "$app"
"$VEGA_CLI" device is-app-running -d Simulator -a "$app"
