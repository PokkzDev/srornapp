#!/usr/bin/env bash
# Borra y vuelve a crear los datos ficticios de la demo. Solo toca la base "srorn" de srorn-demo-db.
set -euo pipefail
sql() { docker exec -i srorn-demo-db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$@"' _ "$@"; }
{ echo 'DROP DATABASE IF EXISTS srorn; CREATE DATABASE srorn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE srorn;'
  docker exec srorn-demo cat prisma/schema.sql; } | sql
docker exec -e SEED_MADRES=150 srorn-demo node prisma/seed.mjs | tail -n 3
