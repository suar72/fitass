#!/bin/sh
# Builds public/moves/player.js. Needs esbuild and three in node_modules
cd "$(dirname "$0")/../.." || exit 1
head -1 public/moves/player.js > /tmp/player.head
node_modules/.bin/esbuild tools/player/player.ts --bundle --minify --format=iife --target=es2019 > /tmp/player.body && cat /tmp/player.head /tmp/player.body > public/moves/player.js
