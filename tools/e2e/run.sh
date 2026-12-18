#!/bin/bash
# End-to-end test: the real widget, driven with mouse and key events. After
# each step the rows on screen and the saved todo.md must both be right.
# It runs in a virtual KWin with its own Wayland display, D-Bus session, home,
# config and data folders: nothing appears on your screen and your own tasks
# and settings are never touched. E2EDriver.qml holds the steps, todo.md the
# tasks they start from.
#
#   bash tools/e2e/run.sh              # this working tree
#   bash tools/e2e/run.sh /some/dir    # another copy of the widget
#
# Exits with 1 when a check fails or the widget did not get to the end.
# Needs plasmawindowed, kwin_wayland, kpackagetool6 and the QtTest QML module.
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$(cd "${1:-$HERE/../..}" && pwd)" || exit 1
WORK="$(mktemp -d)"
H="$WORK/home"

# Every process of the test has HOME=$WORK/home. Services started by its D-Bus
# can outlive it, so all of them are ended afterwards.
sweep() {
    for sig in TERM KILL; do
        found=0
        for dir in /proc/[0-9]*; do
            [ -r "$dir/environ" ] || continue
            if tr '\0' '\n' 2>/dev/null < "$dir/environ" | grep -qx "HOME=$H"; then
                kill -s "$sig" "${dir#/proc/}" 2>/dev/null && found=1
            fi
        done
        [ "$found" = 1 ] || break
        sleep 1
    done
}
trap 'sweep; rm -rf "$WORK"' EXIT
trap 'exit 1' INT TERM

mkdir -p "$H/Documents/todotask" "$H/.config" "$H/.local/share" "$H/.local/state" "$H/.cache" "$WORK/pkg"
sed "s/@TODAY@/$(date +%F)/g" "$HERE/todo.md" > "$H/Documents/todotask/todo.md"
echo "XDG_DOCUMENTS_DIR=\"$H/Documents\"" > "$H/.config/user-dirs.dirs"
cp -r "$SRC/metadata.json" "$SRC/contents" "$WORK/pkg/"
sed "s#@FILE@#$H/Documents/todotask/todo.md#" "$HERE/E2EDriver.qml" > "$WORK/pkg/contents/ui/E2EDriver.qml"
sed -i '$ d' "$WORK/pkg/contents/ui/main.qml"
printf '\n    E2EDriver { widget: root }\n}\n' >> "$WORK/pkg/contents/ui/main.qml"

cat > "$WORK/session.sh" <<EOF
#!/bin/bash
plasmawindowed com.adweb.todotask > "$WORK/app.log" 2>&1 &
for i in \$(seq 90); do
    sleep 1
    grep -q 'E2E DONE' "$WORK/app.log" && break
done
EOF
chmod +x "$WORK/session.sh"
touch "$WORK/app.log"

(
    export HOME="$H" XDG_CONFIG_DIRS=/etc/xdg XDG_CONFIG_HOME="$H/.config" XDG_DATA_HOME="$H/.local/share" \
        XDG_CACHE_HOME="$H/.cache" XDG_STATE_HOME="$H/.local/state" LANG=C.UTF-8 LANGUAGE=en \
        QML_XHR_ALLOW_FILE_READ=1 QT_FORCE_STDERR_LOGGING=1
    kpackagetool6 -t Plasma/Applet -i "$WORK/pkg" > /dev/null 2>&1
    timeout 110 dbus-run-session -- kwin_wayland --virtual --no-lockscreen --no-global-shortcuts \
        --socket "todotask-e2e-$$" --width 1440 --height 1100 \
        --exit-with-session "$WORK/session.sh" > "$WORK/kwin.log" 2>&1
)

grep -o 'E2E .*' "$WORK/app.log" | sed 's/^E2E //'
if ! grep -q 'E2E DONE' "$WORK/app.log"; then
    echo "The test did not finish. Last lines of the logs:" >&2
    tail -n 20 "$WORK/app.log" "$WORK/kwin.log" >&2
    exit 1
fi
grep -q 'E2E DONE .*failed=0$' "$WORK/app.log"
