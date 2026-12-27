#!/bin/sh
set -eu
cd "$(dirname "$0")"
pnpm install --frozen-lockfile --ignore-scripts --offline
pnpm test
A=$(mktemp); B=$(mktemp); trap 'rm -f "$A" "$B"' EXIT HUP INT TERM
node src/factorial.mjs > "$A"
node src/factorial.mjs > "$B"
cmp "$A" "$B"
cmp "$A" evidence/factorial.json
printf 'Byte-identical factorial data; saved evidence reproduced.\n'
