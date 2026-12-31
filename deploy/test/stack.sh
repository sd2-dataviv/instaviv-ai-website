#!/usr/bin/env bash
# Runs the production images behind the real Nginx configuration on this computer, with a database of
# its own: https://public.test:8443 for visitors and https://team.test:8443 for the team. The tests
# resolve these names themselves.
#
#   bash deploy/test/stack.sh up      build and start, in the same steps as on the server
#   bash deploy/test/stack.sh nginx   start only Nginx again, after changes in deploy/nginx
#   bash deploy/test/stack.sh check   what does each part allow and refuse?
#   bash deploy/test/stack.sh backup  the nightly job with the real database, and a restore
#   bash deploy/test/stack.sh cli …   a command of the API, for example `cli list-members`
#   bash deploy/test/stack.sh logs    what the containers have written
#   bash deploy/test/stack.sh down    stop and delete everything that `up` has made
set -euo pipefail
cd "$(dirname "$0")/../.."

# With these, plain `docker compose` means the test stack, also inside the nightly job.
export COMPOSE_PROJECT_NAME=instaviv-ai-test
export COMPOSE_PATH_SEPARATOR=:
export COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml:deploy/test/docker-compose.yml
export RELEASE=test
export POSTGRES_PASSWORD=only-for-this-test
export TEAM_URL=https://team.test:8443
export NEXT_PUBLIC_SITE_URL=https://public.test:8443
# Made-up ids. The browser tests answer all requests to Google themselves.
export NEXT_PUBLIC_GA_ID=G-TEST000000
export NEXT_PUBLIC_GTM_ID=GTM-TEST000

# shellcheck source=stand-ins.sh
source deploy/test/stand-ins.sh

public=https://public.test:8443
team=https://team.test:8443
problems=0
# Every run comes from a new made-up internet connection, so nothing is left of earlier limits.
connection() { printf '2001:db8:%x:%x' "$RANDOM" "$RANDOM"; }
visitor="$(connection)::1"
ask() {
    curl --silent --show-error --insecure --max-time 20 --header "X-Test-Address: $visitor" \
        --resolve public.test:8443:127.0.0.1 --resolve team.test:8443:127.0.0.1 "$@"
}
# answers <status> <what is asked> <curl arguments…>
answers() {
    local expected="$1" what="$2" got
    shift 2
    got=$(ask --path-as-is --output /dev/null --write-out '%{http_code}' "$@")
    verdict "$what" "$got" "$expected"
}
# contains <text> <what is asked> <curl arguments…>, looks at headers and body
contains() {
    local text="$1" what="$2"
    shift 2
    has "$text" "$what" "$(ask --include "$@")"
}
# has <text> <what is asked> <answer>
has() {
    local got="$3"
    if grep -qiF -- "$1" <<<"$got"; then got="$1"; fi
    verdict "$2" "$(head -c 400 <<<"$got")" "$1"
}
# until_refused <curl arguments…> asks from one address after the other, all of the same new connection,
# until the limit refuses. Sets `refusal` to that answer and `passed` to the number of requests before.
until_refused() {
    local new
    new=$(connection)
    passed=0
    for i in $(seq 45); do
        refusal=$(visitor="$new::$i" ask --include "$@")
        if [[ "$refusal" == HTTP/*" 429"* ]]; then break; fi
        passed=$((passed + 1))
    done
}
# between <least> <most> <what is counted> <number>
between() {
    local got="$4"
    if [ "$got" -ge "$1" ] && [ "$got" -le "$2" ]; then got="$1 to $2"; fi
    verdict "$3" "$got" "$1 to $2"
}
# as <role> <sql> [database] signs in the way the API does: over the network, with the password
as() {
    docker compose exec -T --env PGPASSWORD="$POSTGRES_PASSWORD" db psql --host=db --dbname="${3:-app}" \
        --username="$1" --tuples-only --no-align --quiet --command="$2" 2>&1 || true
}
# administrator <sql> does so the way the runbook does: inside the container
administrator() {
    docker compose exec -T --env PGOPTIONS='-c log_min_messages=log' db sh -c \
        'psql --username="$POSTGRES_USER" --dbname=postgres --tuples-only --no-align --quiet --command="$0"' "$1"
}
verdict() {
    if [ "$2" = "$3" ]; then
        echo "ok      $1"
    else
        problems=$((problems + 1))
        echo "FAILED  $1: got '$2' instead of '$3'"
    fi
}

check() {
    local json=(--header 'Content-Type: application/json')
    local empty=(--request POST "${json[@]}" --data '{}')

    answers 200 "public: home page" $public/
    answers 200 "public: a course" $public/courses/ai-for-kids
    answers 200 "public: sitemap" $public/sitemap.xml
    answers 404 "public: unknown page" $public/nothing-here
    answers 200 "public: API and database work" $public/api/ready
    contains "strict-transport-security: max-age=31536000" "public: https only" $public/
    contains "content-security-policy: default-src 'self'" "public: content policy" $public/
    contains "301 Moved Permanently" "public: http leads to https" --header 'Host: public.test' http://127.0.0.1:8080/

    for path in /team /team/ /team/password /teams /%74eam //team /x/../team /team.rsc; do
        answers 404 "public: no team page at $path" "$public$path"
    done
    answers 422 "public: an enquiry reaches the API" "${empty[@]}" $public/api/v1/enquiries
    answers 403 "public: enquiries cannot be read" $public/api/v1/enquiries
    answers 403 "public: enquiries cannot be read with a filter" "$public/api/v1/enquiries?status=new"
    for path in enquiries/export enquiries/ sessions/current health openapi.json; do
        answers 404 "public: no GET /api/v1/$path" "$public/api/v1/$path"
    done
    for path in enquiries/search enquiries/%73earch sessions passwords; do
        answers 404 "public: no POST /api/v1/$path" "${empty[@]}" "$public/api/v1/$path"
    done
    answers 404 "public: no other part of the API" $public/api/health
    answers 413 "public: no huge enquiries" --request POST "${json[@]}" --data-binary @- \
        $public/api/v1/enquiries < <(printf '%040000d' 0)

    local script kept
    # Without the first slash: Git Bash on Windows would take it for a folder of this computer.
    script=$(ask $public/ | grep -oE '_next/static/chunks/[^"]+\.js' | head -1)
    contains "content-encoding: gzip" "public: scripts are compressed" --output /dev/null \
        --dump-header - --header 'Accept-Encoding: gzip' "$public/$script"
    kept=$(docker compose exec -T nginx sh -c 'grep -rlaF "$0" /var/cache/instaviv-ai | wc -l' "$script")
    verdict "public: Nginx keeps them" "$((kept > 0))" 1

    contains "location: /team" "team: the bare address leads to the page" $team/
    answers 200 "team: page" $team/team
    answers 200 "team: page for the password" $team/team/password
    contains "'strict-dynamic'" "team: strict content policy" $team/team
    contains "x-robots-tag: noindex" "team: not for search engines" $team/team
    contains "strict-transport-security: max-age=31536000" "team: https only" $team/team
    for path in /courses /hi /enroll /sitemap.xml /api/ready /api/health /api/docs /team/other; do
        answers 404 "team: nothing at $path" "$team$path"
    done
    answers 401 "team: no enquiries without signing in" $team/api/v1/enquiries
    answers 401 "team: no file without signing in" $team/api/v1/enquiries/export
    answers 401 "team: a made-up session is refused" --header 'Cookie: __Host-team_session=made-up' \
        $team/api/v1/enquiries
    for path in enquiries enquiries?x=1 /enquiries %65nquiries; do
        answers 403 "team: no sending of enquiries past the limit, /api/v1/$path" "${empty[@]}" \
            "$team/api/v1/$path"
    done

    local sign_in=("${json[@]}" --data '{"email":"nobody@example.com","password":"wrong password"}' "$team/api/v1/sessions")
    answers 403 "team: no sign-in from the public site" --header "Origin: $public" "${sign_in[@]}"
    answers 403 "team: no sign-in from nowhere" "${sign_in[@]}"
    answers 401 "team: wrong password" --header "Origin: $team" "${sign_in[@]}"

    # The website itself must not lead to the API either, not even for somebody who has broken into it.
    local inside
    inside=$(docker compose exec -T web sh -c 'wget -q -S -O /dev/null http://127.0.0.1:3000/api/v1/enquiries 2>&1' | grep -o 'HTTP/1.1 [0-9]*' | sort -u || true)
    verdict "website: does not pass requests on to the API" "$inside" "HTTP/1.1 404"
    for place in api:8000 db:5432; do
        inside=$(docker compose exec -T web wget -q -T 3 -O /dev/null "http://$place/" 2>&1 || true)
        has "bad address" "website: cannot reach $place" "$inside"
    done

    verdict "database: the API reads its tables" "$(as app 'SELECT count(*) >= 0 FROM enquiries')" t
    has "permission denied" "database: the API cannot run programs there" \
        "$(as app "COPY enquiries TO PROGRAM 'cat'")"
    has "password authentication failed" "database: no administrator from outside" \
        "$(as postgres 'SELECT 1')"
    verdict "database: damaged pages stop the backup" "$(administrator 'SHOW data_checksums')" on
    local typed="typed-by-hand-$RANDOM" written
    as app "UPDATE enquiries SET phone = '$typed' WHERE mistake" >/dev/null
    # Double quotes are for the names of columns, so the message itself repeats the number.
    as app "UPDATE enquiries SET phone = \"$typed\"" >/dev/null
    administrator "SELECT \"$typed\"" >/dev/null 2>&1 || true
    written=$(docker compose logs db)
    has "password authentication failed" "database: its log can be read" "$written"
    verdict "database: the log does not repeat a mistyped command" \
        "$(grep -c -- "$typed" <<<"$written" || true)" 0

    # A few more than the limits allow at once, because time passes while they are counted.
    local passed refusal
    until_refused --header "Origin: $team" "${sign_in[@]}"
    between 6 7 "team: sign-ins in a row" "$passed"
    has " 429" "team: then no more" "$refusal"
    until_refused --header "Origin: $team" "${empty[@]}" $team/api/v1/passwords
    between 6 7 "team: passwords chosen in a row" "$passed"
    has " 429" "team: then no more" "$refusal"
    # Many people share one connection: a class, a family, a whole mobile network.
    until_refused "${empty[@]}" $public/api/v1/enquiries
    between 31 34 "public: enquiries in a row" "$passed"
    has " 429" "public: then no more" "$refusal"
    has "retry-after: 60" "public: says when to try again" "$refusal"
    has '"code":"rate_limited"' "public: answers in the format of the API" "$refusal"
    answers 200 "public: pages have no limit" $public/
    answers 422 "public: other connections are not affected" "${empty[@]}" $public/api/v1/enquiries

    conclusion
}

# The real job with the real database and encryption. Only the other place, the monitor and the disk
# are stand-ins. The restore uses the commands of docs/RUNBOOK.md.
backup() {
    local work enquiry
    work=$(mktemp -d)
    enquiry='{"name":"Backup Test","email":"backup@example.com","phone":"+91 90000 12345",
        "course":"ai-for-kids","preferred_language":"hi","consent":true,"consent_version":"test","page":"/enroll"}'
    answers 201 "an enquiry is stored" --header 'Content-Type: application/json' --data "$enquiry" \
        --header "Idempotency-Key: 6f0c6a1e-6f0f-4f43-8f0e-2f9f8f1f0001" $public/api/v1/enquiries

    mkdir "$work/bin" "$work/copies"
    stand_ins "$work/bin"
    echo "a passphrase for this test" >"$work/passphrase"
    cat >"$work/settings" <<EOF
BACKUP_DIR='$work/backups'
BACKUP_PASSPHRASE_FILE='$work/passphrase'
BACKUP_COPY_TO='$work/copies'
REPORT_URL=https://monitor.test/ping
EOF
    CALLS="$work/calls" BROKEN=nothing PATH="$work/bin:$PATH" bash deploy/nightly.sh "$work/settings"
    verdict "the job reports success" "$(tail -1 "$work/calls")" "report https://monitor.test/ping"

    administrator 'DROP DATABASE IF EXISTS restore_test' 2>/dev/null
    administrator 'CREATE DATABASE restore_test OWNER app'
    gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$work/passphrase" \
        --decrypt "$work"/copies/enquiries-*.dump.gpg |
        docker compose exec -T db sh -c \
            'pg_restore --exit-on-error --single-transaction --username="$POSTGRES_USER" --dbname=restore_test'
    has "backup@example.com" "the copy holds the enquiry" "$(content restore_test)"
    verdict "the restored rows are the same" "$(content restore_test | md5sum)" "$(content app | md5sum)"
    verdict "the next migration can change them" \
        "$(as app 'CREATE TABLE later (id int); DROP TABLE later' restore_test)" ""
    administrator 'DROP DATABASE restore_test'
    conclusion
}
# All rows of a database as text, without the two lines that are different each time. PostgreSQL writes
# the same rules of a table in other words after a restore, so those cannot be compared.
content() {
    docker compose exec -T db sh -c 'pg_dump --data-only --username="$POSTGRES_USER" "$0"' "$1" |
        grep -vE '^\\(un)?restrict '
}

conclusion() {
    if [ "$problems" -gt 0 ]; then
        echo "$problems problems"
        exit 1
    fi
    echo "all checks passed"
}

case "${1:-}" in
    up)
        docker compose build
        docker compose run --rm -T migrate
        docker compose up --detach --wait
        ;;
    nginx) docker compose up --detach --wait --no-deps --force-recreate nginx ;;
    check) check ;;
    backup) backup ;;
    cli) docker compose exec -T api python -m app.cli "${@:2}" ;;
    logs) docker compose logs --no-color ;;
    down) docker compose --profile '*' down --volumes ;;
    *)
        echo "Usage: stack.sh up | nginx | check | backup | cli … | logs | down" >&2
        exit 2
        ;;
esac
