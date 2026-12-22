#!/usr/bin/env bash
#
# Verifies that the package of a project can be installed without any access to the npm registry,
# i.e. that every production dependency is bundled in the tarball (`"bundleDependencies": true`).
#
# Usage: .github/scripts/verify-offline-install.sh <project folder | tarball.tgz>
#
# - A project folder is packed first (`npm pack`), which needs its production dependencies to be installed.
# - The tarball is installed in an empty folder with `--offline` and an empty npm cache, so any package that has to
#   be downloaded makes the installation fail with ENOTCACHED.
# - Install scripts are not run, in line with the dependency management rules of this repository.

# TODO: Extract script commonality and re-use from WebUI
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <project folder | tarball.tgz>" >&2
  exit 2
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

if [ -d "$1" ]; then
  (cd "$1" && npm pack --pack-destination "$work" --silent > /dev/null)
  tarball="$(ls "$work"/*.tgz)"
else
  tarball="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
fi

mkdir "$work/consumer"
cd "$work/consumer"
echo '{"name":"verify-offline-install","version":"1.0.0"}' > package.json
npm install "$tarball" --offline --cache "$work/cache" --ignore-scripts --no-audit --no-fund

echo "OK: $(basename "$tarball") installs without fetching anything from the npm registry"
