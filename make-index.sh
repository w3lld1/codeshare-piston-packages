#!/usr/bin/env bash
# Prints the index Piston reads (language,version,sha256,url): the upstream packages, then those in dist/.
# Usage: bash make-index.sh <base URL of the files in dist/>
set -euo pipefail
cd "$(dirname "$0")"
cat upstream.index
for f in dist/*.pkg.tar.gz; do
  name="$(basename "$f" .pkg.tar.gz)"
  echo "${name%-*},${name##*-},$(sha256sum "$f" | cut -d' ' -f1),$1/$(basename "$f")"
done
