#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v xcodebuild >/dev/null; then
  echo "Run this step on the Mac with Xcode installed." >&2
  exit 1
fi
out="$PWD/mobile/output"
mkdir -p "$out"
args=(-project mobile/ios/App/App.xcodeproj -scheme App -derivedDataPath "$out/DerivedData")
case "${1:-}" in
  build)
    xcodebuild "${args[@]}" -configuration Release -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build
    ;;
  simulator)
    device="${IOS_SIMULATOR:-iPhone 17 Pro}"
    xcrun simctl bootstatus "$device" -b
    xcodebuild "${args[@]}" -configuration Debug -destination 'generic/platform=iOS Simulator' build
    app="$out/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
    xcrun simctl install "$device" "$app"
    id=$(node -p "require('./mobile/capacitor.config.json').appId")
    xcrun simctl launch --terminate-running-process "$device" "$id"
    sleep 3
    xcrun simctl io "$device" screenshot "$out/launch.png"
    echo "Inspect $out/launch.png and test a Solo race in the simulator."
    ;;
  archive)
    : "${DEVELOPMENT_TEAM:?Set DEVELOPMENT_TEAM to your Apple team ID}"
    : "${BUILD_NUMBER:?Set BUILD_NUMBER to a new App Store build number}"
    [[ "$BUILD_NUMBER" =~ ^[1-9][0-9]*$ ]] || { echo "Use a positive integer build number" >&2; exit 2; }
    archive="$out/MadDash-$BUILD_NUMBER.xcarchive"
    if [[ -e "$archive" ]]; then echo "Archive already exists" >&2; exit 1; fi
    xcodebuild "${args[@]}" -configuration Release -destination 'generic/platform=iOS' \
      -archivePath "$archive" DEVELOPMENT_TEAM="$DEVELOPMENT_TEAM" CURRENT_PROJECT_VERSION="$BUILD_NUMBER" archive
    echo "Review in Xcode Organizer before distributing: $archive"
    ;;
  *) exit 2 ;;
esac
