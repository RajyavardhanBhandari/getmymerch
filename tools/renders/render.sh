#!/usr/bin/env bash
# Renders product pictures: ./render.sh mug cap tee   (see docs/product-images.md)
set -e
cd "$(dirname "$0")"
export RES="${RES:-1000}" SPP="${SPP:-40}"
PY="${PY:-python3}"
mkdir -p out
for name in "$@"; do
  case $name in
    tee|polo|sweat|hoodie) [ -f "$name.npz" ] || "$PY" sims.py "$name"; "$PY" make.py "$name" fb ;;
    flatlay|rail|desk) RES=1600 SPP=48 "$PY" scenes.py "$name" ;;
    *) "$PY" goods.py "$name" ;;
  esac
done
