#!/usr/bin/env bash
# Downloads raw map data into data/. Needs curl, python3 with duckdb.
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p data
osm() { local q="[out:json][timeout:60];("; for t in 'way["building"]' 'relation["building"]' 'way["highway"]' 'way["railway"]' 'way["leisure"]' 'way["landuse"]' 'way["natural"]' 'way["amenity"]' 'way["barrier"]' 'nwr["name"]' 'node["natural"="tree"]' 'node["highway"]'; do q+="$t($2);"; done; curl -fsS -A city-game-builder/0.1 --data-urlencode "data=$q);out tags geom qt;" https://overpass-api.de/api/interpreter -o "data/osm_$1.json"; }
curl -fsS -A city-game-builder/0.1 --data-urlencode 'data=[out:json][timeout:60];rel(3592419);out geom;' https://overpass-api.de/api/interpreter -o data/osm_rel.json # the colony boundary
osm gk2 28.5235,77.2320,28.5440,77.2530
REL=$(curl -fsS "https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/" | grep -oE 'release/[0-9][^/<]+' | sort | tail -1)
"${PY:-python3}" pipeline/overture.py "$REL" gk2 77.232 28.5235 77.253 28.544
