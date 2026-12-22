#!/usr/bin/env bash
# Runs inside the Piston image, in the package folder at its final path.
# Go 1.20 and later ship no compiled standard library: compiling fmt alone takes seconds, so ship the build cache.
set -euo pipefail
source ./environment
rm -rf go/test
GOCACHE=$PWD/gocache go build std
rm -f gocache/trim.txt gocache/README gocache/testexpire.txt
