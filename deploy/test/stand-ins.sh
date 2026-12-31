# shellcheck shell=bash
# Read by nightly.test.sh and stack.sh. Small programs that take the place of those that the nightly
# job uses on the server. They note in the file $CALLS how they were called. $BROKEN names the step
# that goes wrong.

# stand_in <folder> <name>, with the program on standard input
stand_in() {
    cat >"$1/$2"
    chmod +x "$1/$2"
}

# stand_ins <folder>: the other place is a folder too, the monitor listens, the disks have room, and
# there is no other run.
stand_ins() {
    stand_in "$1" rclone <<'EOF'
#!/usr/bin/env bash
echo "rclone $*" >>"$CALLS"
case "$1" in
    copy) [ "$BROKEN" != copy ] && cp "$2" "$3" ;;
    check) [ "$BROKEN" != "copy-check" ] ;;
    delete) find "${@: -1}" -name '*.gpg' -mtime +13 -delete ;;
esac
EOF
    stand_in "$1" curl <<'EOF'
#!/usr/bin/env bash
[ "$BROKEN" != report ] && echo "report ${*: -1}" >>"$CALLS"
EOF
    stand_in "$1" df <<'EOF'
#!/usr/bin/env bash
case "$BROKEN ${*: -1}" in
    "disk "*/backups | "docker-disk /") printf 'Use%%\n 91%%\n' ;;
    *) printf 'Use%%\n 40%%\n' ;;
esac
EOF
    stand_in "$1" flock <<'EOF'
#!/usr/bin/env bash
[ "$BROKEN" != lock ]
EOF
}
