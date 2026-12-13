#!/bin/sh
# Builds the release: Undertitle signed with Developer ID, notarized and stapled, inside a
# signed, notarized and stapled build/release/Undertitle-<version>.dmg. The version is
# MARKETING_VERSION in project.yml. The release workflow runs this; it also runs on a Mac.
#
# Needs a "Developer ID Application" certificate for TEAM_ID in the keychain, and notary
# credentials, either:
#   NOTARY_PROFILE    a keychain profile saved with `xcrun notarytool store-credentials`, or
#   NOTARY_KEY_PATH, NOTARY_KEY_ID, NOTARY_ISSUER_ID    an App Store Connect API key (.p8)
#
# For a dry run without the certificate: SIGN_IDENTITY=- SKIP_NOTARIZE=1 tools/release.sh
set -eu
cd "$(dirname "$0")/.."

SIGN_IDENTITY="${SIGN_IDENTITY:-Developer ID Application}"
if [ "$SIGN_IDENTITY" != "-" ]; then
  : "${TEAM_ID:?set TEAM_ID to the Apple Developer team ID}"
  # The certificate's hash, for codesign: the name alone can match more than one.
  IDENTITY_HASH=$(security find-identity -v -p codesigning \
    | grep "\"$SIGN_IDENTITY: .*($TEAM_ID)\"" | head -1 | awk '{print $2}')
  [ -n "$IDENTITY_HASH" ] || { echo "No \"$SIGN_IDENTITY\" certificate for $TEAM_ID in the keychain" >&2; exit 1; }
fi

VERSION=$(sed -n 's/^ *MARKETING_VERSION: "\(.*\)"$/\1/p' project.yml)
[ -n "$VERSION" ] || { echo "MARKETING_VERSION not found in project.yml" >&2; exit 1; }

OUT=build/release
APP="$OUT/Undertitle.app"
DMG="$OUT/Undertitle-$VERSION.dmg"
rm -rf "$OUT"
mkdir -p "$OUT"

notarize() {
  if [ -n "${NOTARY_PROFILE:-}" ]; then
    set -- "$1" --keychain-profile "$NOTARY_PROFILE"
  else
    set -- "$1" --key "${NOTARY_KEY_PATH:?}" --key-id "${NOTARY_KEY_ID:?}" --issuer "${NOTARY_ISSUER_ID:?}"
  fi
  xcrun notarytool submit "$@" --wait --output-format json > "$OUT/notary.json"
  status=$(plutil -extract status raw -o - "$OUT/notary.json")
  if [ "$status" != "Accepted" ]; then
    echo "Notarization of $1: $status" >&2
    id=$(plutil -extract id raw -o - "$OUT/notary.json")
    shift
    xcrun notarytool log "$id" "$@" >&2 || true
    exit 1
  fi
}

echo "Building Undertitle $VERSION"
xcodegen --quiet
xcodebuild -project Undertitle.xcodeproj -scheme Undertitle -configuration Release \
  -destination generic/platform=macOS -derivedDataPath build -archivePath "$OUT/Undertitle.xcarchive" archive \
  CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="$SIGN_IDENTITY" DEVELOPMENT_TEAM="${TEAM_ID:-}" \
  OTHER_CODE_SIGN_FLAGS=--timestamp \
  | grep -E "error|warning: [^M]|ARCHIVE" || true
[ -d "$OUT/Undertitle.xcarchive/Products/Applications/Undertitle.app" ] || { echo "Archive failed" >&2; exit 1; }
ditto "$OUT/Undertitle.xcarchive/Products/Applications/Undertitle.app" "$APP"
codesign --verify --strict --deep "$APP"

if [ "${SKIP_NOTARIZE:-0}" != 1 ]; then
  echo "Notarizing the app"
  ditto -c -k --keepParent "$APP" "$OUT/Undertitle.zip"
  notarize "$OUT/Undertitle.zip"
  xcrun stapler staple "$APP"
  rm "$OUT/Undertitle.zip"
fi

echo "Making $DMG"
mkdir "$OUT/dmg"
ditto "$APP" "$OUT/dmg/Undertitle.app"
ln -s /Applications "$OUT/dmg/Applications"
# hdiutil sometimes fails with "Resource busy" on CI runners; it passes on a retry.
for attempt in 1 2 3 4 5; do
  hdiutil create -volname Undertitle -srcfolder "$OUT/dmg" -format UDZO -ov "$DMG" > /dev/null && break
  [ "$attempt" = 5 ] && { echo "hdiutil failed $attempt times" >&2; exit 1; }
  echo "hdiutil failed, trying again" >&2
  sleep 5
done
rm -rf "$OUT/dmg"

if [ "$SIGN_IDENTITY" != "-" ]; then
  codesign --sign "$IDENTITY_HASH" --timestamp "$DMG"
fi

if [ "${SKIP_NOTARIZE:-0}" != 1 ]; then
  echo "Notarizing the disk image"
  notarize "$DMG"
  xcrun stapler staple "$DMG"
  spctl --assess --type execute "$APP"
  spctl --assess --type open --context context:primary-signature "$DMG"
fi

shasum -a 256 "$DMG" | awk '{print $1}' > "$DMG.sha256"
echo "Done: $DMG"
echo "sha256 $(cat "$DMG.sha256")"
