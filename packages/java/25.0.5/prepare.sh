#!/usr/bin/env bash
# Runs inside the Piston image, in the package folder at its final path.
# app.jsa is a class data sharing archive: java maps the compiler's classes from it instead of loading them on every run.
set -euo pipefail
rm -f lib/src.zip
echo "привет мир" | bin/java -XX:+UseSerialGC -XX:ArchiveClassesAtExit=app.jsa Warmup.java
rm Warmup.java
test -s app.jsa
