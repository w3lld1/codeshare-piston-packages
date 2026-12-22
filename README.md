# Piston packages

Newer language runtimes for [Piston](https://github.com/engineer-man/piston), whose own package index is no longer updated.

| Package | Version | From |
|---|---|---|
| go | 1.27.5 | [go.dev](https://go.dev/dl/) |
| java | 25.0.5 | [Eclipse Temurin](https://github.com/adoptium/temurin25-binaries/releases) |

Every release has an `index` file: point Piston at it with `PISTON_REPO_URL`.
The index also lists the upstream packages in `upstream.index`, since Piston reads one index only.

- **Go** comes with the compiled standard library: Go 1.20 and later do not ship it, and compiling it on each run takes seconds.
- **Java** comes with a class data sharing archive and runs with the serial collector, so a program starts faster.

## Adding a version

1. Copy a folder in `packages/<language>/<version>` and change `source` (URL and sha256), `metadata.json` and the scripts.
2. Change the name in `RELEASE`. A published release is never changed: Piston checks the sha256 from its index.
3. Merge to `main`: CI builds the packages, runs programs on them in Piston and publishes the release.

## Licences

The archives hold unmodified upstream builds with their licence files: Go under BSD-3-Clause, Temurin under GPLv2 with the Classpath Exception (its source is at [adoptium/jdk25u](https://github.com/adoptium/jdk25u)).
