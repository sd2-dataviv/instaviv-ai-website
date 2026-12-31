#!/bin/sh
# Runs inside the Nginx container of the test stack: takes the real configuration, puts in the names
# and addresses of the test, makes certificates for this container only and starts Nginx.
set -eu

mkdir -p /etc/nginx/snippets /etc/nginx/sites-enabled
cp /original/snippets/*.conf /etc/nginx/snippets/
adapt() {
    sed -e 's/127\.0\.0\.1:3000/web:3000/' -e 's/127\.0\.0\.1:8000/api:8000/' \
        -e 's/enroll\.datavivtech\.in/public.test/' -e 's/TEAM_HOSTNAME/team.test/' \
        "$1" >"$2/$(basename "$1")"
}
for file in /original/conf.d/*.conf; do adapt "$file" /etc/nginx/conf.d; done
for file in /original/sites/*.conf; do adapt "$file" /etc/nginx/sites-enabled; done
# Ubuntu reads the sites last, and this image does not know them.
echo "include /etc/nginx/sites-enabled/*;" >/etc/nginx/conf.d/zz-sites.conf

for name in public.test team.test; do
    folder=/etc/letsencrypt/live/$name
    mkdir -p "$folder"
    openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=$name" \
        -keyout "$folder/privkey.pem" -out "$folder/fullchain.pem" 2>/dev/null
done
echo "ssl_protocols TLSv1.2 TLSv1.3;" >/etc/letsencrypt/options-ssl-nginx.conf

# The tests may say where a visitor comes from. Without that, everybody has the address of Docker.
cat >/etc/nginx/conf.d/test-addresses.conf <<'EOF'
set_real_ip_from 0.0.0.0/0;
real_ip_header X-Test-Address;
EOF

exec nginx -g 'daemon off;'
