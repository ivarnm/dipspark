#!/usr/bin/env bash
# Blocks any agent tool call whose arguments reference a .env file.
input=$(cat)
if echo "$input" | grep -Eq '\.env([^a-zA-Z]|$)'; then
  echo '{"permissionDecision":"deny","permissionDecisionReason":"Access to .env files is blocked"}'
fi
