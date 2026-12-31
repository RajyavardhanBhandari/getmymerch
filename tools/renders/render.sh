#!/usr/bin/env bash
# Renders product pictures: ./render.sh mug cap tee   (see docs/product-images.md)
set -e
cd "$(dirname "$0")"
export RES="${RES:-1000}" SPP="${SPP:-40}"
PY="${PY:-python3}"
mkdir -p out
for name in "$@"; do
  case $name in
    tee|polo|sweat|hoodie|oversized|longsleeve|kids) [ -f "$name.npz" ] || "$PY" sims.py "$name"; "$PY" make.py "$name" fb ;;
    ziphoodie) [ -f hoodie.npz ] || "$PY" sims.py hoodie; "$PY" make.py ziphoodie fb ;;
    flatlay|rail|desk) RES=1600 SPP=48 "$PY" scenes.py "$name" ;;
    mug|bottle|notebook|pen|keychain|badge|cap|tumbler|button|coaster|deskmat|tote) "$PY" goods.py "$name" ;;
    *) "$PY" goods2.py "$name" ;;
  esac
done
