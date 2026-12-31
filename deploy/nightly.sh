#!/usr/bin/env bash
# Runs every night: backs up the enquiries, copies the backup to another place, deletes what is too
# old and reports success. It stops at the first problem. So nothing is deleted while the backup is
# not safe, and the missing report raises the alarm. Setup, test and restore: docs/RUNBOOK.md.
#
#   nightly.sh [settings file]
set -euo pipefail
umask 077

# shellcheck source=nightly.env.example
source "${1:-/etc/instaviv-ai/nightly.env}"
: "${BACKUP_DIR:?}" "${BACKUP_PASSPHRASE_FILE:?}" "${BACKUP_COPY_TO:?}" "${REPORT_URL:?}"
keep_days=14
max_disk_percent=85

cd "$(dirname "$0")/.."
mkdir -p "$BACKUP_DIR"
backup="$BACKUP_DIR/enquiries-$(date +%Y-%m-%d-%H%M).dump.gpg"
plain="$BACKUP_DIR/.unencrypted.dump"
partial="$BACKUP_DIR/.incomplete.gpg"

# Two runs at the same time, by hand and by cron, would write into each other's files.
exec 9>"$BACKUP_DIR/.lock"
if ! flock --nonblock 9; then
    echo "nightly: FAILED, because another run has not ended yet. No report was sent."
    exit 1
fi

step="starting"
finish() {
    local result=$?
    rm -f "$plain" "$partial"
    if [ "$result" -ne 0 ]; then echo "nightly: FAILED while $step. No report was sent."; fi
}
trap finish EXIT
begin() {
    step="$1"
    echo "nightly: $step"
}
encrypted() {
    gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$BACKUP_PASSPHRASE_FILE" "$@"
}

begin "backing up"
docker compose exec -T db sh -c 'pg_dump --format=custom --username="$POSTGRES_USER" "$POSTGRES_DB"' >"$plain"

begin "checking the backup"
# Reads the whole file. A dump that was cut off fails here.
docker compose exec -T db sh -c 'pg_restore --file=/dev/null' <"$plain"
encrypted --yes --symmetric --cipher-algo AES256 --output "$partial" "$plain"
encrypted --decrypt "$partial" | cmp - "$plain"
mv "$partial" "$backup"

begin "copying the backup to the other place"
rclone copy "$backup" "$BACKUP_COPY_TO"
rclone check --one-way --include "$(basename "$backup")" "$BACKUP_DIR" "$BACKUP_COPY_TO"

begin "deleting backups older than $keep_days days"
find "$BACKUP_DIR" -maxdepth 1 -name 'enquiries-*.dump.gpg' -mtime "+$((keep_days - 1))" -delete
rclone delete --min-age "${keep_days}d" --include 'enquiries-*.dump.gpg' "$BACKUP_COPY_TO"

begin "deleting enquiries past the retention period"
docker compose run --rm -T --no-deps api python -m app.cli purge-enquiries

begin "checking the disk"
for place in "$BACKUP_DIR" "$(docker info --format '{{.DockerRootDir}}')"; do
    used=$(df --output=pcent "$place" | tr -dc '0-9')
    if [ "$used" -ge "$max_disk_percent" ]; then
        echo "nightly: the disk with $place is $used% full"
        exit 1
    fi
done

begin "reporting success"
curl --fail --silent --show-error --max-time 20 --retry 3 --output /dev/null "$REPORT_URL"
echo "nightly: done"
