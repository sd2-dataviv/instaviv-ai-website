# Runbook — InstaViv AI

For the person who looks after the server. Every step is a command to copy, with a note on what should happen.
All commands run **as root in the project folder**: `sudo -i`, then `cd /opt/instaviv-ai`.

> **Never run `docker compose down --volumes` on the server.** It deletes the database with all enquiries.

| What | Where |
|---|---|
| Website | https://enroll.datavivtech.in |
| Team page | its own hostname, below called `team.datavivtech.in` |
| Project, images, settings | `/opt/instaviv-ai`, settings in `.env` there (root only) |
| Database | Docker volume `instaviv-ai_pgdata`, the only copy of the enquiries |
| Nightly job | `/etc/cron.d/instaviv-ai`, settings in `/etc/instaviv-ai/` |
| Backups | `/var/backups/instaviv-ai` and a second place, both encrypted, 14 days |
| Logs | the server's journal (`journalctl`) and `/var/log/nginx` |
| People with access | to be named by the owner |

## 1. First installation

**Look at what is there today.** The first file is the way back to the old page, so keep it.
```bash
nginx -T > /root/nginx-before.txt     # the whole configuration in use
certbot certificates                  # names and folders of the certificates
ss -ltnp | grep -E ':(3000|8000) '    # no output means that both ports are free
grep real_ip /root/nginx-before.txt   # should find nothing, see the note about addresses below
```
If a port is taken, set `WEB_PORT` or `API_PORT` in `.env` and the same number in `/etc/nginx/conf.d/instaviv-ai.conf`.

**Addresses of visitors.** The limits on enquiries and sign-ins count by address. In December 2026 visitors reached this server directly, and then Nginx needs no `real_ip` settings. If a service such as Cloudflare is put in front of it one day, `set_real_ip_from` must name the addresses of that service and nothing else. Without it the limits count all visitors as one, and with `0.0.0.0/0` anybody could invent an address and pass them.

**Install Docker** with the Compose plugin: https://docs.docker.com/engine/install/ubuntu/

**Create the DNS name** of the team page and point it to this server.

**Get the project and write the settings.**
```bash
git clone https://github.com/sd2-dataviv/instaviv-ai-website.git /opt/instaviv-ai && cd /opt/instaviv-ai
install -m 600 /dev/null .env
openssl rand -hex 24                  # a password for the database
nano .env
```
```
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
RELEASE=2027-01-15
POSTGRES_PASSWORD=<the password from above>
TEAM_URL=https://team.datavivtech.in
NEXT_PUBLIC_SITE_URL=https://enroll.datavivtech.in
NEXT_PUBLIC_GA_ID=G-3T1P0YW4RW
NEXT_PUBLIC_GTM_ID=GTM-582VSFJG
```
Leave `NEXT_PUBLIC_GTM_ID=` empty if the owner has decided against Tag Manager. `RELEASE` is the name of this version of the images. The three `NEXT_PUBLIC_` values are built into the website: after a change, build again. For a trial run, use the settings in section 2 instead.

**Build and start.**
```bash
docker compose config --quiet         # says what is missing in .env
docker compose build
docker compose run --rm migrate       # creates the tables
docker compose up --detach --wait
curl http://127.0.0.1:8000/ready      # {"status":"ok"}
```
If the server has too little memory to build, build on another computer with the same `.env` and copy the images: `docker save instaviv-ai-api:<release> instaviv-ai-web:<release> | ssh root@<server> docker load`.

**Put the team page behind Nginx.**
```bash
cp deploy/nginx/conf.d/instaviv-ai.conf /etc/nginx/conf.d/
cp deploy/nginx/snippets/instaviv-ai.conf /etc/nginx/snippets/
certbot certonly --nginx -d team.datavivtech.in
sed 's/TEAM_HOSTNAME/team.datavivtech.in/' deploy/nginx/sites/instaviv-ai-team.conf \
    > /etc/nginx/sites-available/instaviv-ai-team.conf
ln -s /etc/nginx/sites-available/instaviv-ai-team.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```
`nginx -t` must say "test is successful". It may also warn "protocol options redefined", because our sites use HTTP/2 and an older one does not. That does no harm.

**Check how long logs are kept.** They contain the internet addresses of visitors, and the privacy page promises "a short time".
```bash
grep -E 'daily|weekly|rotate' /etc/logrotate.d/nginx     # Ubuntu keeps 14 days
journalctl --disk-usage                                  # limit it with MaxRetentionSec=30day in /etc/systemd/journald.conf
```

**Then** create the accounts (section 3) and set up the nightly job (section 6).

## 2. Trial run and going live

### Trial, beside the old page
The trial has its own address and its own database, so nothing ever has to be cleaned up. In `.env`:
```
COMPOSE_PROJECT_NAME=instaviv-ai-trial
NEXT_PUBLIC_SITE_URL=https://trial.datavivtech.in
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_GTM_ID=
```
Build and start as above. The empty ids keep the trial out of the real statistics. Then Nginx, with a line that keeps search engines away:
```bash
certbot certonly --nginx -d trial.datavivtech.in
sed -e 's/enroll\.datavivtech\.in/trial.datavivtech.in/' -e 's/# \(add_header X-Robots-Tag\)/\1/' \
    deploy/nginx/sites/instaviv-ai-public.conf > /etc/nginx/sites-available/instaviv-ai-trial.conf
ln -s /etc/nginx/sites-available/instaviv-ai-trial.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```
Try on real phones, also inside the Instagram app: read a course, use the finder, send an enquiry in both languages, find it on the team page, change its status, open the CSV file in Excel. Run the nightly job by hand and do a restore drill (section 6).

### Going live
1. Everything in `docs/CONTENT_TO_CONFIRM.md` is answered, or it is fine that the page says "Ask us".
2. Look for old addresses that people still use, and decide where they should lead:
   `zcat -f /var/log/nginx/access.log* | awk '$9 == 200 {print $7}' | sort | uniq -c | sort -rn | head -50`
3. End the trial: `docker compose down` (without `--volumes`; the trial database stays until you delete it on purpose).
4. In `.env`, remove `COMPOSE_PROJECT_NAME`, enter the real address and analytics ids, and choose a new `RELEASE`. Then build and start. The database is new and empty, so create the accounts again.
5. Switch Nginx. Only the link to the old configuration goes; the file and the old folder stay.
   ```bash
   cp deploy/nginx/sites/instaviv-ai-public.conf /etc/nginx/sites-available/
   grep -l 'enroll.datavivtech.in' /etc/nginx/sites-enabled/*    # the old site
   rm /etc/nginx/sites-enabled/<old site>
   ln -s /etc/nginx/sites-available/instaviv-ai-public.conf /etc/nginx/sites-enabled/
   nginx -t && systemctl reload nginx
   ```
   If the old file also serves other names, leave the link and take out only its `server` blocks for `enroll.datavivtech.in`.
6. `curl -s https://enroll.datavivtech.in/robots.txt` must name `https://enroll.datavivtech.in/sitemap.xml`. Another address there means that the images of the trial are running: choose a new `RELEASE` and build.
7. Check with a phone on mobile data: the page opens, an enquiry arrives on the team page, and Google Analytics shows the visit and one `generate_lead` under *Realtime*. In GA4, *Enhanced measurement → Page changes based on browser history events* must be on, because the site changes pages without reloading. Delete the test enquiry (section 7).
8. Tell the team: new enquiries are on the team page, and nobody is alerted. Visitors who still have the old page open send to the old place, so check that daily until two weeks pass without a new entry.
9. Remove the trial's Nginx link, reload Nginx, and add the address to the uptime monitor (section 8).

**Back to the old page:** remove the link to `instaviv-ai-public.conf`, link the old file again, `nginx -t && systemctl reload nginx`. Leave the team page running, because it holds the enquiries received in between.

## 3. Team accounts

| To do | Command |
|---|---|
| New member | `docker compose exec api python -m app.cli add-member asha@example.com "Asha Verma"` |
| Forgotten password | `docker compose exec api python -m app.cli reset-password asha@example.com` |
| Lost phone or laptop, or someone leaves | `docker compose run --rm --no-deps api python -m app.cli disable-member asha@example.com` |
| Allow them in again | the same with `enable-member`, then `reset-password` |
| Locked after five wrong passwords | wait 15 minutes, or the same with `unlock-member` |
| Who has an account? | the same with `list-members` |

The first two print a link. Give it to the member personally: it works once, for 24 hours, and whoever opens it first chooses the password. They run with `exec`, so the link stays on your screen; `run` would write it to the server's log. `reset-password` ends the old password and all sessions at once.

## 4. Status and logs
```bash
docker compose ps                                                  # everything "healthy"
journalctl CONTAINER_NAME=instaviv-ai-api-1 --since today          # the API, one JSON object per line
journalctl --since -7d --grep '"level": "(WARNING|ERROR)"'         # only what needs attention
journalctl -t instaviv-ai-nightly --since yesterday                # the nightly job
```
Every answer of the API carries a `request_id`. `journalctl --grep <request_id>` finds what belongs to it, `zgrep <request_id> /var/log/nginx/access.log*` the internet address it came from. The API's log contains no names, numbers or email addresses of visitors.

Worth a look:
- `journalctl --grep enquiries_exported`: who downloaded the list, and when.
- `journalctl --since -7d --grep enquiry_trap`: enquiries that filled in a field people cannot see, so they were not stored. Programs do that. Look every week in the first month: many of them could mean that people get caught as well.

## 5. New version, and back again
```bash
bash deploy/nightly.sh                # a fresh backup, ends with "nightly: done"
grep ^RELEASE .env                    # note it down, it is the way back
git pull
nano .env                             # a new RELEASE
docker compose build
docker compose run --rm migrate       # updates the database, the old version keeps running
docker compose up --detach --wait     # the site is away for 2 to 3 seconds. Fails if `migrate` was forgotten
```
If a step fails, stop there and enter the old `RELEASE` again. Visitors notice nothing until the last step, and a failed `migrate` leaves the database as it was. Afterwards open both sites, send a test enquiry, and look at the log for errors.

**Back:** enter the old `RELEASE` in `.env`, then
```bash
docker compose up --detach --wait --no-build
```
The database stays as it is. A new version only ever adds things to it (`.claude/rules/database.md`), so the previous version still works. Do not run `alembic downgrade`: it can delete data.

Old images: `docker image ls 'instaviv-ai-*'` lists them, `docker image rm <name>:<release>` removes one. Keep the last two versions.

## 6. Backups

Every night `deploy/nightly.sh` backs up the database, checks and encrypts the file, copies it to a second place, deletes what is older than 14 days, deletes enquiries past the retention period, looks at the disk and reports success. It stops at the first problem. The missing report is the alarm.

### Set up
Choose a second place outside this server. Best is a storage that locks files against deletion for 13 days and then removes them by itself ("object lock" with a "lifecycle rule"): then nobody who breaks into this server can destroy the copies as well.
```bash
apt install rclone
rclone config                         # describe the second place, for example as "backup-place"
mkdir -p /etc/instaviv-ai
install -m 600 deploy/nightly.env.example /etc/instaviv-ai/nightly.env
nano /etc/instaviv-ai/nightly.env
(umask 077 && openssl rand -base64 32 > /etc/instaviv-ai/backup-passphrase)
bash deploy/nightly.sh                # must end with "nightly: done"
echo '30 2 * * * root systemd-cat -t instaviv-ai-nightly bash /opt/instaviv-ai/deploy/nightly.sh' > /etc/cron.d/instaviv-ai
```
**Keep a copy of the passphrase outside the server**, for example in the owner's password manager. Without it nobody can open a backup, and it would be lost together with the server.

### Restore drill, every three months
Restores into a second database, compares, and removes it again. The real one is not touched.
```bash
open_backup() { gpg --batch --quiet --pinentry-mode loopback --passphrase-file /etc/instaviv-ai/backup-passphrase --decrypt "$1"; }
# PGOPTIONS keeps what you mistype, for example a phone number, out of the log of the database.
sql() { docker compose exec -T --env PGOPTIONS='-c log_min_messages=log' db sh -c 'psql --username="$POSTGRES_USER" --dbname="$0" --command="$1"' "$1" "$2"; }
backup=$(ls -t /var/backups/instaviv-ai/*.gpg | head -1)

sql postgres 'CREATE DATABASE restore_test OWNER app'
open_backup "$backup" | docker compose exec -T db sh -c \
    'pg_restore --exit-on-error --single-transaction --username="$POSTGRES_USER" --dbname=restore_test'
sql restore_test 'SELECT count(*), max(created_at) FROM enquiries'
sql app 'SELECT count(*), max(created_at) FROM enquiries'
sql postgres 'DROP DATABASE restore_test'
```
Both counts match, apart from enquiries that arrived or were deleted after the backup. Use the file from the second place once a year (`rclone copy backup-place:instaviv-ai/<file> /root/`), with the passphrase from the password manager. Note the date in section 10.

### Restore for real
On a new server, first do section 1 up to and including `.env`, then `docker compose build` and `docker compose up --detach --wait db`. Define `open_backup`, `sql` and `backup` as in the drill. The damaged database is kept under another name.
```bash
docker compose stop api
sql postgres 'ALTER DATABASE app RENAME TO app_damaged'
sql postgres 'CREATE DATABASE app OWNER app'
open_backup "$backup" | docker compose exec -T db sh -c \
    'pg_restore --exit-on-error --single-transaction --username="$POSTGRES_USER" --dbname=app'
sql app 'DELETE FROM team_sessions'   # everybody signs in again
docker compose run --rm migrate       # only needed if the backup is from an older version
docker compose up --detach --wait
```
Then, because the backup is older than the last changes:
1. Repeat deletions made since then. `journalctl --since <date of the backup> --grep enquiry_deleted` lists the ids: `docker compose run --rm --no-deps -T api python -m app.cli delete-enquiries --id <id> <id>`
2. `docker compose run --rm --no-deps api python -m app.cli purge-enquiries`
3. `list-members`: is everybody who was disabled still disabled?
4. Passwords from the time of the backup work again. `journalctl --since <date of the backup> --grep 'password_(set|reset)'` lists the ids of members who have changed theirs since, `sql app 'SELECT id, email FROM team_members'` says who that is. Run `reset-password` for them.
5. Tell the team from which hour enquiries and status changes are missing.
6. Once nothing is missed any more: `sql postgres 'DROP DATABASE app_damaged'`

## 7. When a visitor asks about their data
Make sure that it is really their data: call back on the stored number or answer to the stored email.
- **See it:** the team finds the enquiry by phone or email on the team page.
- **Delete it:** `docker compose run --rm --no-deps -T api python -m app.cli delete-enquiries` (`-T` keeps what you type out of the server's log) asks for the phone number or email, shows what it found without contact details, and deletes after a "yes". It also points out enquiries with only the same email or only the same number: ask whether they are from the same person, then delete them with `--id`. Backups still contain it for up to 14 days.
- **Correct it:** open the database with `docker compose exec db psql --username=app --variable=HISTFILE=/dev/null app`, then for example `UPDATE enquiries SET phone = '+919000012345' WHERE id = '<id>';`. Phone numbers without spaces, email in lower case. The id is in the CSV file.
- Copies that the team downloaded as CSV have to be corrected or deleted by hand.

## 8. Monitoring
Any uptime monitor that can watch an address and wait for a daily report will do.

| Watch | Expect | If not |
|---|---|---|
| `https://enroll.datavivtech.in/` | status 200, contains "InstaViv" | website or Nginx: section 9 |
| `https://enroll.datavivtech.in/robots.txt` | contains `https://enroll.datavivtech.in/` | built with the wrong address: new `RELEASE`, build again |
| `https://enroll.datavivtech.in/api/ready` | status 200 | enquiries cannot be stored: section 9 |
| `https://<team address>/team` | status 200 | website or Nginx |
| Report of the nightly job (`REPORT_URL`) | once every 24 hours | `journalctl -t instaviv-ai-nightly` names the step that failed |
| Certificates of both names | valid for more than 14 days | `certbot renew --dry-run` |

## 9. When something goes wrong
Note the time, look at `docker compose ps` and the logs, bring the site back first (section 5 "Back", or the old page), then look for the cause.

| What you see | Likely cause | What to do |
|---|---|---|
| 502 or 504 from Nginx | a container is not running | `docker compose ps`, then `docker compose up --detach --wait` |
| `/api/ready` answers 503 | database down or disk full | `docker compose logs --tail 50 db`, `df -h` |
| The API does not start after an update | a setting is missing | `docker compose logs --tail 50 api` names it |
| `/api/ready` answers 500, or the API stays "unhealthy" after an update | `migrate` was forgotten | `docker compose run --rm migrate` |
| A visitor reads "Many enquiries are arriving" | more than 30 enquiries at once from one address | normal for a class in one school network. Otherwise raise `burst` in the Nginx site |
| A member cannot sign in | locked, wrong address, or the page was opened under another name than `TEAM_URL` | `list-members`; open exactly the address in `TEAM_URL` |
| Nightly job silent | see its log | nothing was deleted in the meantime; repair and run it by hand |
| "Page could not be shown" right after an update | the visitor had the previous version open | reloading helps |
| A new tag in Google Tag Manager does nothing | the content policy allows only Google's addresses | add its address in `frontend/next.config.ts` (ADR-0004) and publish a new version |

### Suspected break-in or leak
1. Stop the damage: `disable-member` for the account, or take the link to the team site out of Nginx. The public site can keep running.
2. Keep the evidence: `journalctl --since <date> > /root/incident.txt`, copy `/var/log/nginx`. Change nothing else on the server yet.
3. Find out what was read: `sign_in`, `enquiries_exported`, `enquiry_status_changed` and `password_set` name the account and the time.
4. Change what may be known: database password (`sql postgres "ALTER USER app PASSWORD '…'"`, then `.env` and `docker compose up --detach --wait`), member passwords (`reset-password`), the backup passphrase, SSH keys.
5. Tell the owner the same day. Rule 7 of India's DPDP Rules 2025, in force from 13 May 2027, asks for telling the affected people and the Data Protection Board without delay, and for a full report to the Board within 72 hours. A lawyer has to say what applies.
6. Write down what happened and what will prevent it, and add a line below.

## 10. Record

| Date | What | Result |
|---|---|---|
| 2026-12-31 | Backup and restore with the production images on the development computer (`bash deploy/test/stack.sh backup`) | all rows identical |
