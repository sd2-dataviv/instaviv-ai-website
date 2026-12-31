#!/usr/bin/env bash
# Tests deploy/nightly.sh with stand-ins for docker, rclone, curl, df and flock. The encryption is
# real, except where it has to go wrong.
#
#   bash deploy/test/nightly.test.sh
#
# The conditions are in single quotes, because `expect` evaluates them.
# shellcheck disable=SC2016,SC2034
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
nightly="$here/../nightly.sh"
work=$(mktemp -d)
problems=0

# shellcheck source=stand-ins.sh
source "$here/stand-ins.sh"
mkdir "$work/bin"
stand_ins "$work/bin"
stand_in "$work/bin" docker <<'EOF'
#!/usr/bin/env bash
echo "docker $*" >>"$CALLS"
case "$*" in
    *pg_dump*) [ "$BROKEN" != dump ] && echo "all enquiries" ;;
    *pg_restore*) cat >/dev/null && [ "$BROKEN" != check ] ;;
    *purge-enquiries*) [ "$BROKEN" != purge ] ;;
    info*) echo / ;;
esac
EOF
# Goes wrong in the worst way: it encrypts nothing at all, and does so without an error.
stand_in "$work/bin" gpg <<EOF
#!/usr/bin/env bash
if [[ "\$BROKEN \$*" == "encryption "*--symmetric* ]]; then set -- "\${@:1:\$#-1}" /dev/null; fi
exec "$(command -v gpg)" "\$@"
EOF

# Runs the job in a fresh folder with one backup that is too old and one that is not.
run() {
    export BROKEN="$1"
    place="$work/$1"
    export CALLS="$place/calls"
    mkdir -p "$place/backups" "$place/copies"
    echo "a passphrase for this test" >"$place/passphrase"
    for folder in backups copies; do
        touch -d "15 days ago" "$place/$folder/enquiries-old.dump.gpg"
        touch -d "12 days ago" "$place/$folder/enquiries-recent.dump.gpg"
    done
    cat >"$place/settings" <<EOF
BACKUP_DIR='$place/backups'
BACKUP_PASSPHRASE_FILE='$place/passphrase'
BACKUP_COPY_TO='$place/copies'
REPORT_URL=https://monitor.test/ping
EOF
    : >"$CALLS"
    result=0
    PATH="$work/bin:$PATH" bash "$nightly" "$place/settings" >"$place/output" 2>&1 || result=$?
}
expect() {
    if ! eval "$2"; then
        problems=$((problems + 1))
        echo "FAILED ($BROKEN): $1"
        sed 's/^/    /' "$place/output"
    fi
}
reported() { grep -q "^report https://monitor.test/ping$" "$CALLS"; }
purged() { grep -q "purge-enquiries" "$CALLS"; }
old_ones_left() { [ -e "$place/backups/enquiries-old.dump.gpg" ] && [ -e "$place/copies/enquiries-old.dump.gpg" ]; }
new_backup() { find "$place/$1" -name "enquiries-2*.dump.gpg"; }
opened() { gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$place/passphrase" --decrypt "$1"; }

run nothing
expect "the job succeeds" '[ "$result" -eq 0 ]'
expect "the copy can be opened with the passphrase" '[ "$(opened "$(new_backup copies)")" = "all enquiries" ]'
expect "the backup is not readable without it" '! grep -q "all enquiries" "$(new_backup backups)"'
expect "old backups are deleted in both places" '! [ -e "$place/backups/enquiries-old.dump.gpg" ] && ! [ -e "$place/copies/enquiries-old.dump.gpg" ]'
expect "recent backups stay" '[ -e "$place/backups/enquiries-recent.dump.gpg" ] && [ -e "$place/copies/enquiries-recent.dump.gpg" ]'
today=$(basename "$(new_backup backups)")
expect "only its owner can read a backup" '[ "$(uname)" != Linux ] || [ "$(stat --format=%a "$place/backups/$today")" = 600 ]'
expect "the copy of today is compared with the original" 'grep -qxF "rclone check --one-way --include $today $place/backups $place/copies" "$CALLS"'
expect "only old copies are deleted" 'grep -qxF "rclone delete --min-age 14d --include enquiries-*.dump.gpg $place/copies" "$CALLS"'
expect "enquiries past the period are deleted" purged
expect "success is reported, as the very last step" '[ "$(tail -1 "$CALLS")" = "report https://monitor.test/ping" ]'
expect "nothing unencrypted is left" '! [ -e "$place/backups/.unencrypted.dump" ]'

for broken in dump check encryption copy copy-check; do
    run "$broken"
    expect "the job fails" '[ "$result" -ne 0 ]'
    expect "nothing is reported" '! reported'
    expect "no old backup is deleted" old_ones_left
    expect "no enquiry is deleted" '! purged'
    expect "nothing unencrypted is left" '! [ -e "$place/backups/.unencrypted.dump" ]'
    expect "the output names the step" 'grep -q "nightly: FAILED while" "$place/output"'
done
for broken in purge disk docker-disk report; do
    run "$broken"
    expect "the job fails" '[ "$result" -ne 0 ]'
    expect "nothing is reported" '! reported'
done

mkdir -p "$work/lock/backups"
echo "the dump of the other run" >"$work/lock/backups/.unencrypted.dump"
run lock
expect "a second run at the same time fails" '[ "$result" -ne 0 ] && ! reported'
expect "it says why" 'grep -q "nightly: FAILED, because another run" "$place/output"'
expect "it leaves the files of the other run alone" '[ -e "$place/backups/.unencrypted.dump" ]'

if [ "$problems" -gt 0 ]; then
    echo "$problems problems. The files of the runs are in $work"
    exit 1
fi
echo "nightly.sh: all checks passed. The files of the runs are in $work"
