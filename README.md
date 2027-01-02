# Mad Dash

A multiplayer animal racing game for 2–10 players. Roll, chain abilities and use items on any turn. [Play online](https://race.bevsoft.com/).

Run `npm ci` and `npm start` with Node 22 or later. Open http://localhost:4173 on the host. The server builds the game on startup. Use `npm test` for race simulations and multiplayer tests.

After your first interaction, Cozy Puzzle Stage Select plays in the menu and lobby. The race switches to Sunny City. Open the **Settings** gear in the racer picker, lobby or race to change music, sound effects and reduced motion. Haptic feedback appears when the native plugin is available. Preferences stay on this device. System reduced motion takes priority. Solo pauses while Settings is open, but online turns continue. **Connection details** shows the protocol and the room’s active item flags. The separate **Game settings** controls still manage the race itself. Music pauses while the tab is hidden. The [sound credits](sounds/README.md) list the CC0 music and effects bundled into the offline build.

## Play together

Choose **Create room**, enter a nickname and choose a racer. **Single Race** is the default. The first racer to reach tile 19 wins. On the main screen or in the host lobby, choose **Gauntlet** for three races scored by total points or **Laps** for one two-lap race. Share the link or the four-letter code with up to nine friends. To enter a code, open **Join room** on the same server. The host can add or remove bots before starting with two to ten racers. Solo starts with one bot and allows up to nine, including from the built index.html file.

In **Laps**, the chequered line is tile 20 and leads directly to tile 1. The first crossing starts lap two. Reach 40 spaces of total progress to finish. Moving backwards can return you to the previous lap. The first finisher wins, and the race ends once half the racers have finished, rounded up. The rest rank by progress. Items and statuses carry across the line. Racers on different laps can share a tile, trigger Leap Frog or Sting, and slip on the same puddles.

## Turn order

The yellow **Now** portrait shows whose turn it is. The next racers appear in seat order, skipping finishers. Swipe the strip or use its arrows to look ahead. With the strip focused, use Left, Right, Home or End. Each new turn brings the next racer back into view. Using an item on another racer’s turn leaves the order unchanged.

## Players and returning to a race

Multiplayer requires a nickname of 1–24 characters. Players can share names. Each racer can be picked once per room, including bots. Changing racers or leaving the lobby frees the previous pick. Each seat has its own colour. Choose **Edit** in the lobby to change your name or racer. During a race, tap yourself in the standings to change your name.

The server assigns an ID separate from the nickname and seat colour. The browser remembers a private credential and a separate token for each room. Return using the room link or **Rejoin** on the start screen. Opening the seat in another tab transfers control there. Use the same browser profile and site address. Clearing browser data or switching devices loses access. Invite links only contain the room code.

## Room lifecycle

- The host can remove lobby players. During a race, the host can tap another player in the standings and choose **Give seat to bot**. The player can immediately choose **Rejoin race**. Explicitly leaving a race gives up the seat for the rest of that series.
- When a host leaves, the longest continuously connected active human takes over. Brief disconnects and background tabs get 10 seconds of grace. The new host keeps the role when the old host returns.
- A disconnected lobby seat is reserved for 45 seconds while others are present, including if the race starts. During play, normal turn timeouts continue. After 30 seconds away, a bot plays the seat until the player returns. A sleeping tab or dropped connection resyncs from the server.
- In Gauntlet, the next multiplayer round starts automatically after a 10-second countdown. The host can choose **Start now** to skip the wait for everyone. Each player gets one personal highlight from the series, in roster order. The reveal, summary and replay show the same selection. Highlights never change scores. The host can choose **Play again** to return everyone to the same lobby with the same room code and settings.
- Requests have a per-seat sequence number. Round IDs and individual item IDs prevent old inputs from using an identical replacement item.
- Room state stays in one server process. If everyone disconnects, the race pauses for up to 15 minutes. Restarting the server clears all rooms.

## Level editor

Open **Edit board** in Solo, Create room or the host lobby. Pick Classic or Snakes & Ladders, select a tile and choose its effect. To place a ladder, tap a destination in a higher row. For a snake, pick a lower row. Start and Finish can be destinations but never starting points for links. **Use board** applies the changes. The browser remembers one custom layout. Guests see the board name and all Gauntlet rounds use the same layout.

Frog leaps 1 tile forward when landing with another racer. A leap skips the printed landing effect. Boxes and puddles still apply. Leaps can chain without a fixed limit. Landing again on a tile already resolved in that move ends the chain to prevent loops.

A link activates at the end of a move. Racers skip intervening tiles and resolve the destination normally. A chain cannot activate the same landing effect twice. The editor allows unconventional layouts, including ones that may be difficult or impossible to finish.

Dragon’s **Double Trouble** doubles signed tile movement, boosts, Power up bonuses, and pushes. Catch up always grants five tiles, even for Dragon. Gravity always moves one tile. Die faces and fixed destinations stay unchanged. The minimum regular move is still one tile.

## Items

Items start enabled. Open **Game settings** to change bots, the board or the item pool. In **Create room** or the lobby, the host can switch **Items** on or open **Customise** to choose individual items. Guests see the selection in the lobby. Starting the race locks the settings for the whole game. Solo also has an optional Items switch. With Items off, box spaces act as regular tiles.

**Grounded** blocks pushes and pulls from other racers until your next turn starts. Activate it before the movement begins, including during the skill announcement. It does not cancel Slowed, your own movement or tile effects.

With items enabled, crossing a yellow box in either direction grants one eligible item if a slot is free. Carry one item at a time and tap it during any turn. Catch up is limited to the bottom three active racers. If it is the only item selected, racers outside those positions receive nothing.

Honey drops a puddle one tile behind you, or on Start if you’re still there. Puddles stack on the target tile, including Start. The next landing clears every puddle there. Each puddle costs 1 tile on the next turn.

## Movement timing

Multiplayer uses one server clock per race. The server sends the active step, its start time and its deadline. Ordinary hops take 720 ms, with another 550 ms on the final hop. Each step starts at the previous deadline. A host debug push replaces the current timer and the interrupted move resumes afterwards.

Tap Honey, Boost, Feather, Backstep or Catch up anytime. If you’re moving, the item activates when you finish the full move, before landing effects. This includes Gravity pulls and board links. If the server has already moved you past that tile, you keep the item and can tap again. When you’re stationary these items fire immediately, even while someone else moves.

Other items still activate immediately when eligible. Use Grounded before a pull begins. Items queued for the same landing resolve in server arrival order before the interrupted move continues.

Open `/?debug` for the Debug menu in solo play or as room host. The flag survives reconnects and is omitted from invitation links. It is a convenience switch, not a private credential.

Clients estimate the server clock using round-trip samples, seek into late animations and skip expired ones. Solo and multiplayer always play full animations, including on devices with reduced motion enabled. The race pauses when everyone disconnects. Solo games keep their local timing.

## Network

Use a trusted local network. The server listens on all interfaces by default. Set HOST to 127.0.0.1 for local-only testing, or PORT to change the port. When opened via localhost the invite uses the machine's .local hostname. If a device cannot resolve that name, open the game using a reachable LAN address and copy the link from there. Internet play requires hosting with HTTPS and WebSocket support.

## Planned shutdown

Send SIGTERM or SIGINT to the Node server. It closes waiting lobbies and refuses new games and rematches. Active series can finish all three rounds, including reconnects, for up to 12 minutes. If every player disconnects, their game holds shutdown for at most 30 seconds from the disconnect. The process exits early when no games remain. Finished results stay available in the open tab.

Allow 13 minutes for the process manager to stop Node (for systemd, use `TimeoutStopSec=13min`). A shorter timeout can interrupt play. A crash, forced stop or restart loses room state. After 2 seconds of connection trouble, players can keep waiting or return to the start screen without forfeiting their seat. After 15 seconds, an online browser reports that the server is unreachable. Retries continue until the player leaves or the server responds.

## Penguin · Steady

Before rolling, Penguin can choose a base move of 1, 2, 3 or 4 tiles. The buttons show the distance after Power up and Slowed. Choosing Steady skips the die and does not count toward roll highlights. Rolling or running out of time commits to a normal roll.

## Piglet · Dirt Scramble

Piglet gets +2 if no other active player is on the same tile or one tile away when the die is rolled.

## Turtle · Slow and Steady

Turtle rolls 1–4 and adds the number of previous turns taken this round. Rerolls, items and extra movement do not increase the bonus.

## Raccoon · Sneaky Flip

Roll first, then keep the roll or flip to the opposite face. The pairs are 1 and 6, 2 and 5, and 3 and 4. Power up and Slowed apply to either face. A manual roll starts a fresh 10-second decision in solo and online races. The timer defaults to the original roll.

## Live standings

Hover, focus or tap an effect icon for details. The gift icon indicates a held item. Opponents see the item type only when it's used. The Power up arrow indicates a movement bonus already in effect, independent of the held item.

## End-of-turn skills

Fox pushes other players back without advancing herself. Bear pulls other players one tile closer, then advances one tile per racer actually moved, up to three tiles. Grounded racers and racers already on Bear’s tile do not count.

## Slowed

Mud costs 2 tiles and stays on the board. Honey costs 1 tile per puddle, in addition to Mud. Two puddles on Mud cost 4 tiles. Bubble blocks the whole spill as one hit before Mud resolves separately. Sting sets a flat 3-tile penalty without reducing a larger penalty. Apply penalties after bonuses, with a minimum move of 1 tile. The penalty applies to Penguin’s Steady move and both of Raccoon’s choices. Cleanse clears the penalty. Boxes only give Cleanse to Slowed racers. Use it to remove Slowed before committing to a move. An unused Cleanse expires when the penalty is applied. A hit during an already committed roll applies next turn. Boosts, pushes, leaps, pulls and tile effects keep their full distance.

## Production deployment

[Play online](https://race.bevsoft.com/) or check [server health](https://race.bevsoft.com/healthz). The Kubernetes namespace is `tumble-track`. Traefik handles HTTPS and WebSockets, with the certificate managed by cert-manager.

Run `npm test`, `node build.js`, `kubectl kustomize k8s` and `skaffold diagnose` before releasing. From a clean tagged revision with Docker Hub access to bevdev1, use `skaffold run --kube-context "$CONTEXT"` with the intended cluster context. For a working tree snapshot, supply a unique image tag with `--tag "$TAG"`.

Keep one replica until rooms are shared across processes. Recreate deployments can interrupt new connections while the old pod drains. Deploy between games when possible. A restarted pod cannot restore old rooms.

## iPhone

See the [Capacitor setup and release checklist](mobile/README.md). The web build remains independent.

## Griffin development and promotion

Use develop in ~/.t3/projects/mad-dash. The enabled mad-dash-dev.timer runs scripts/deploy.sh every 30 seconds after the previous run completes. Editing a tracked game input is enough. Stage new files first. The snapshot excludes generated index.html, documentation and analysis. Only the single development namespace is updated automatically. Use systemctl --user status mad-dash-dev.service to inspect the most recent run or npm run deploy:dev to retry. Stop and start mad-dash-dev.timer to pause and resume automatic releases to development.

https://dev.race.bevsoft.com is publicly reachable and has its own rooms. Avoid private data in builds. The runtime uses a pinned image already deployed in this cluster for Node and tar. The web bundle, game server and locked ws module are delivered directly to the target namespace as immutable chunks. The source snapshot stays in ~/.cache/mad-dash on Griffin for retrieval by the Mac. /version.json exposes the deployed revision, environment, protocol and allowed item flags.

Set Honey and Reroll independently in features.json for each environment. Both default to enabled because both are already in the live game. The server intersects the host selection, server flags and player capabilities before a race starts. The effective room pool applies to all players. New items automatically default to development only, including Solo, the item picker and multiplayer. Keep the baseline fixed. For other changes use featureEnabled('feature-name') in the browser and app and import the same helper from ./protocol on the server. If a flag is absent it defaults on in development and off in production. Use explicit booleans in features.json to override the defaults. Test mixed rooms with a client omitting the capability. Flags control availability, not secrecy. Code in a promoted bundle can be inspected. Incompatible changes to race.js or series.js change the required protocol automatically. Increment the protocol prefix manually for incompatible changes to other packet formats. A client without the matching protocol cannot create, join or resume. Compatible clients can continue to play Solo offline.

Run npm run build, commit the intended changes on develop, and wait for development to pass. Use npm run promote:check to verify the runtime bytes, live dev game and Kubernetes dry run. Use npm run promote only for an approved release between games. This applies the tested runtime with production flags to tumble-track and advances local main after verification. It does not push Git refs, change App Store listings or distribute native apps. Keep the existing production site until updated native clients are ready. The first rollout will turn away all older unversioned clients. For emergency server rollback, inspect kubectl -n tumble-track rollout history deployment/tumble-track and select the known good revision with kubectl -n tumble-track rollout undo deployment/tumble-track --to-revision=NUMBER. Reconcile the client builds before promoting again.

### Hosted media

The Griffin release builds a self-contained game for offline play and iOS, then runs `node build.js --hosted` in the temporary release directory. This produces a lightweight index and content-addressed files under `media/`. The server substitutes the environment at startup so development and production promote the same archive.

CloudFront serves public portraits, fonts and sounds at `https://assets.bevsoft.com/assets/mad-dash/{development|production}/`. The dedicated Traefik route takes priority over PB's general asset route on these paths only. Keep room links, game HTML and sockets on the game host. When checking a release, request a portrait twice and check the CloudFront cache header, immutable cache policy and CORS response. The same path on the game host provides an audio fallback.

## Tracking releases

Use [the roadmap](ROADMAP.md) for plans and [the changelog](CHANGELOG.md) for completed work. The earlier 1.0.0 entry is a shared testing baseline. The web game can receive changes before the iPhone release. The [version manifest](version.json) records the rules fingerprints and the target Xcode version and build.

1. Run `npm run notes:history` to review commits since the last local version tag and tracked edits. Before the first tag the baseline is 8c637c8. This report stays local.
2. Use `npm run notes:add -- Fixed "Rejoining keeps your racer."` for each player-facing change. Categories are Added, Changed, Fixed, Removed and Internal. Internal bullets are excluded from the game and App Store copy. If editing the changelog directly, run `npm run notes:draft` to refresh the draft in releases/.
3. Review the draft and Settings → What’s New on development. Update version.json and both Xcode configurations together. Run `npm run build` and `npm run release:check`. The checks catch stale copy and version drift.
4. Once approved for release preparation, run `npm run notes:prepare` once. It archives the draft under its target version and clears Unreleased. Rebuild and review before committing. The What’s New button requires explicit production opt-in in features.json. Only development shows unreleased changes.
5. After an approved promotion, use `npm run notes:tag` on the clean promoted revision. This creates a local annotated Git tag without moving any existing tag. Git pushes and Apple submissions are separate actions. Set a new target before drafting the next release.

Mad Dash agents maintain Unreleased as they finish each change. On Griffin the local pre-commit hook adds an Internal file summary when a staged change lacks a new note. It leaves unstaged notes out of the commit. For a fresh clone with no existing hooks, run `git config --local core.hooksPath .githooks` to enable it. Stage the descriptive note with its change to avoid a fallback entry.
