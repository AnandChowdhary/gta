#!/usr/bin/env bash
# Downloads raw map data into data/. Needs curl, python3 with duckdb.
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p data
osm() { local q="[out:json][timeout:60];("; for t in 'way["building"]' 'relation["building"]' 'way["highway"]' 'way["railway"]' 'way["leisure"]' 'way["landuse"]' 'way["natural"]' 'way["amenity"]' 'way["barrier"]' 'nwr["name"]' 'node["natural"="tree"]' 'node["highway"]'; do q+="$t($2);"; done; curl -fsS -A city-game-builder/0.1 --data-urlencode "data=$q);out tags geom qt;" https://overpass-api.de/api/interpreter -o "data/osm_$1.json"; }
osm south 28.5190,77.1930,28.5560,77.2620; osm cp 28.6225,77.2060,28.6420,77.2300
REL=$(curl -fsS "https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/" | grep -oE 'release/[0-9][^/<]+' | sort | tail -1)
python3 pipeline/overture.py "$REL" south 77.193 28.519 77.262 28.556; python3 pipeline/overture.py "$REL" cp 77.206 28.6225 77.230 28.642
