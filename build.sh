#!/usr/bin/env bash
# Builds one package: bash build.sh go/1.27.5 → dist/go-1.27.5.pkg.tar.gz
# Needs Docker (the package is prepared inside the Piston image production runs), curl and jq.
set -euo pipefail
cd "$(dirname "$0")"
pkg="$1"
src="packages/$pkg" out="work/$pkg" archive="work/${pkg//\//-}.src.tgz"
{ read -r url; read -r sha; } < "$src/source"

mkdir -p dist "$out"
curl -fsSL --retry 3 "$url" -o "$archive"
echo "$sha  $archive" | sha256sum -c -
# The JDK's archive has one top folder, which the package leaves out; Go's stays (go/bin in environment).
strip=0; [[ "$pkg" == java/* ]] && strip=1
tar xzf "$archive" -C "$out" --strip-components="$strip"

find "$src" -type f ! -name metadata.json ! -name source -exec cp {} "$out/" \;
docker run --rm --entrypoint bash -v "$PWD/$out:/piston/packages/$pkg" -w "/piston/packages/$pkg" "$(cat PISTON_IMAGE)" ./prepare.sh
sudo rm "$out/prepare.sh"
jq '. + {build_platform: "docker-debian"}' "$src/metadata.json" | sudo tee "$out/pkg-info.json" >/dev/null
sudo chmod +x "$out/run"
sudo tar czf "dist/${pkg//\//-}.pkg.tar.gz" --owner=0 --group=0 -C "$out" .
ls -lh "dist/${pkg//\//-}.pkg.tar.gz"
