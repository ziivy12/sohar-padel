#!/bin/sh
# usage: sh bump.sh  -> new version stamp in version.txt + both pages + sw cache name
cd "$(dirname "$0")"
V=$(date +%Y%m%d%H%M%S)
echo "$V" > version.txt
sed -i "s/<meta name=\"app-version\" content=\"[^\"]*\">/<meta name=\"app-version\" content=\"$V\">/" index.html admin/index.html
sed -i "s/const CACHE = 'spa-[^']*';/const CACHE = 'spa-$V';/" sw.js
echo "$V"
