#!/bin/sh
# Builds the app and launches it the way a user would (through LaunchServices), so it runs
# sandboxed with its own permissions and not the terminal's.
set -e
cd "$(dirname "$0")/.."
xcodegen --quiet
xcodebuild -project Undertitle.xcodeproj -scheme Undertitle -configuration Debug -derivedDataPath build build \
  | grep -E "error|warning: [^M]|BUILD" || true
pkill -x Undertitle 2>/dev/null && sleep 0.5 || true
open build/Build/Products/Debug/Undertitle.app
echo "Undertitle is running. Log: /usr/bin/log stream --level debug --predicate 'subsystem == \"app.undertitle.Undertitle\"'"
