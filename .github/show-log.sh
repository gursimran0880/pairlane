#!/usr/bin/env bash
# Puts the end of a log on the public run page, since full logs need a GitHub sign-in.
text=$(sed 's/\x1b\[[0-9;]*m//g' "$1" | grep -v '^\s*$' | tail -n "${2:-45}" | tail -c 3800)
text=${text//'%'/'%25'}
text=${text//$'\r'/}
echo "::error title=$1::${text//$'\n'/'%0A'}"
