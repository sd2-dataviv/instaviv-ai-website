#!/bin/sh
# Runs once, when PostgreSQL creates the database of the server (docker-compose.prod.yml). The API gets
# a role that owns this one database and nothing else. The administrator loses the password that both
# start with, so it can only be used inside the container, as docs/RUNBOOK.md does.
set -eu
psql --set=ON_ERROR_STOP=1 --set=password="$POSTGRES_PASSWORD" \
    --username="$POSTGRES_USER" --dbname="$POSTGRES_DB" <<'SQL'
CREATE ROLE app LOGIN PASSWORD :'password';
-- Errors can quote a phone number, for example after a typing mistake. The API writes its own into the
-- log without such values, and whoever types a command sees the answer.
ALTER ROLE app SET log_min_messages = 'log';
ALTER DATABASE app OWNER TO app;
ALTER ROLE CURRENT_USER PASSWORD NULL;
SQL
