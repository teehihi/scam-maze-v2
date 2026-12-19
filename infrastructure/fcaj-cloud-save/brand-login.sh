#!/bin/sh
# Run after the SAM deploy. Uses the selected AWS profile and region.
set -eu
if [ "$#" -ne 2 ]; then
  echo "Usage: $0 USER_POOL_ID APP_CLIENT_ID" >&2
  exit 2
fi
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
aws cognito-idp set-ui-customization --user-pool-id "$1" --client-id "$2" \
  --css "file://$dir/hosted-ui.css" --image-file "fileb://$dir/hosted-ui-logo.png" \
  --query 'UICustomization.{Updated:LastModifiedDate,Version:CSSVersion}' --output json
