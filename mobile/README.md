# Mad Dash for iPhone

The root web project still uses `npm ci`, `npm start` and `npm test`. No mobile dependencies are needed to serve the website. From the repository root on a Mac with Node 22+ and Xcode 26+, run

```sh
npm ci
npm ci --prefix mobile
npm run sync --prefix mobile
npm run open --prefix mobile
```

Select the App scheme, choose a team in Signing & Capabilities and select the connected iPhone. Confirm the provisional bundle ID `com.bevsoft.maddash` before registering it. Run sync again after game changes. It builds into ignored mobile/www and copies into the iOS project without updating the tracked web index. Run the normal root build separately for web releases.

## Release workflow

Run from the repository root. Install both sets of dependencies first as shown above. Use the same source revision for browser and iPhone releases.

| Command | Effect |
| --- | --- |
| `npm run build` | Regenerate the tracked web page. Review the diff before releasing. |
| `npm run release:check` | Run game and room tests, sync Capacitor, verify the bundled HTML matches the web build and check the local configuration. |
| `npm run ios:build` | On the Mac, compile an unsigned Release build for iOS. |
| `IOS_SIMULATOR="iPhone 17 Pro" npm run ios:test` | On the Mac, boot the selected simulator, install and launch Debug, then capture [the launch screenshot](output/launch.png). Use an unused simulator name or UDID. This relaunches Mad Dash on that simulator. |
| `npm run check:multiplayer` | Check production health, reject a lookalike origin, create one private browser room, join with the iOS origin and leave. Pass `-- http://localhost:4173` for a local server. |
| `DEVELOPMENT_TEAM=YOUR_TEAM_ID BUILD_NUMBER=42 npm run ios:archive` | On a configured Mac, run release checks and create a signed archive in `mobile/output`. Use an unused build number and the correct signing team. No upload is performed. |

Check the launch screenshot and play Solo before archiving. Verify the marketing version, signing and icon in Xcode. Open the archive in Organizer, validate it, then distribute through App Store Connect for TestFlight when ready. Confirm multiplayer using an installed app and a real browser. The command-line connection check simulates the origins.

For a server release, use the production deployment procedure in the root README. Run the multiplayer check after rollout and verify the previous installed client before requiring an update.

## Multiplayer rollout

The bundled game uses capacitor://maddash.bevsoft.com locally (no DNS needed), wss://race.bevsoft.com for play and HTTPS links for browser guests. Keep the local hostname stable because saved seats are origin-specific. Links open in the browser until Universal Links are configured. Use Join room with a code in the app. Schedule server restarts between games since rooms live in memory.

## Device checks

- Launch in airplane mode, play Solo against a bot and verify audio and safe areas.
- Create a room on iPhone. Open the invite in Safari or desktop, verify character availability and play together. Repeat with the browser hosting.
- Lock and unlock, switch networks, rejoin, finish a race and start another. Verify an older installed build still works before changing the server protocol.

## First submission

- Replace the template app icon with a 1024px original. Check the signed release build on a device.
- Include a working privacy policy in the game and on the listing. Audit identifiers, nicknames, logs, retention, SDKs and nickname moderation.
- Create the App Store Connect record, confirm the developer name, complete metadata, age rating, privacy, export compliance, pricing and regions. Supply a support URL and reviewer contact.
- Upload at least one actual gameplay screenshot in the required iPhone size. Check [current sizes](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) at submission.
- Archive and upload, select the processed build and submit for review. Keep the server live. Explain how to start Solo, add bots and join via a browser using the room code.

## Decisions for review

| Decision | Why | How to verify |
| --- | --- | --- |
| Give a light tap on manual racer selection and dice rolls | Feedback should follow a player's action. Auto-rolls, other players and bot moves stay silent. | On a physical iPhone, open the Settings gear and disable Haptic feedback. Relaunch and check the preference persists. |
| Offer Share alongside Copy invite link on iOS | Players can use Messages or another app without losing the familiar clipboard option. Cancelling sends nothing. | Check that the sheet includes the public room code and HTTPS link only. Browser guests should still be able to join. |
| Use the integer iOS build number for mandatory updates | Two builds can have the same marketing version. Keep build numbers increasing across versions. | Run the room tests. Older, malformed and missing iOS build numbers are rejected when the minimum is enabled. The threshold build and web clients can join. |
| Keep the minimum disabled by default | No released App Store version is available yet. Solo stays available without a server connection. | Leave MIN_IOS_BUILD unset or zero. Do not raise it until the target build is available in all supported storefronts. |
| Compare the embedded rules before distribution | Room entry alone misses changes to snapshots such as Banana versus Honey. | After syncing, run `BUILD_NUMBER=42 npm run check:live` using the candidate number. A mismatch flags even cosmetic differences in the rules source. Test an entire race with a real browser and app as well. |

### Enabling a minimum build later

The server reads `MIN_IOS_BUILD` and `IOS_APP_STORE_ID` at startup. The latter must be Apple's numeric product ID, not the bundle ID. Set both in the game container environment and deploy between races. Changing these settings requires a server rollout. Use a minimum of zero to roll the restriction back. This check handles compatibility, not authentication. Clients predating the update dialog will only see a generic connection error if blocked. Keep the minimum off until players have a working update path.

The app sends the build number at room entry and on rejoin. It does not require a version lookup to launch or start Solo. There is no optional update nag or background code download.

## Version labels

Run `npm run versions` from the root to compare local source, built web page, synced iOS bundle and the live HTTPS game. The Settings gear shows the rules version and identifier, plus the build number on iOS. Production predates these labels, so the report identifies its embedded code without modifying it.

- Latest shared 1.0.0 uses Banana and Dizzy from commit 8c637c8. The test app is iOS build 2.
- Development 1.1.0-dev uses Honey and Slow. The What’s New test app is iOS build 5. Use a matching private server for multiplayer.

The fingerprint covers the exact embedded race and series source. Changes to either file appear as unversioned until registered in game-version.js. It does not cover every UI or protocol change. Advance the shared label only after testing a complete browser-to-app race on matching rules. Increment the native build number separately even for UI-only releases.
