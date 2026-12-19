#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
base="infrastructure/fcaj-cloud-save"
mkdir -p "$base/.build"
# Package only server code. Lambda Node.js 22 includes AWS SDK v3; no game assets go into Lambda.
pnpm dlx esbuild@0.25.12 "$base/lambda.ts" --bundle --platform=node --target=node22 \
  --format=cjs '--external:@aws-sdk/*' --outfile="$base/.build/index.js"
