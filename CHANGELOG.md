# Mad Dash changelog

## Unreleased

### Added
- Open Advanced in Settings to check your game version, device type, connection details and active room items.
- Find What’s New in Settings to catch up on recent changes.
- Open Settings to adjust music, sound effects and motion separately. On iPhone, you can also turn off tap feedback.
- Share a room from the iPhone share sheet or copy the invite link to send it yourself.
- Check your game version and see which optional items are active in your room under Connection details.

### Changed
- Tap anywhere on a Race mode row to select it. The menu highlights your choice and shows how many races or laps to play.
- Tap the question mark on the main menu for How to Play and item details. Joining a room also shows less text.
- Laps has a wider finish line with larger racers on a plain background below the chequered strip.
- Tap racers in Turn order to check abilities, effects and items. The countdown appears only in the final three seconds.
- Roll sits beside your item when you have a single roll action. Item icons have more space around them.
- Item icons, gift tiles and tile examples now have a flat look without shadows.
- Single Race and Gauntlet tiles now run from 1 to 20. How to Play shows the chequered finish tile once.
- Tap gift tile in All Items to see what it looks like. Grounded and Honey have shorter descriptions.
- Honey replaces Banana. Land on a stack of puddles and they all count toward your next move.
- Slow replaces Dizzy. Mud and Honey can slow you down together, but you always move at least one tile.

### Fixed
- Penguin’s move choices show the same tile numbers as the board.
- Fixed an issue that stopped iPhone app players from joining browser rooms.

### Internal
- Reviewed 19 game screens at three viewport sizes and added comparison mockups in analysis/ui-clarity-review.html.
- The Honey and Slow rules landed in 7c484d1 and 8942e32. These web changes predate the combined iOS release.
- Capacitor work is recorded in d31fc94. Protocol and feature checks are recorded in ea6e086 and 87b795e.
- The multiplayer origin fix was deployed separately. The combined App Store release is pending.

### Removed
- Bear, Fox and Dragon are taking a break while we rework their abilities.

## 1.0.0

### Added
- Play Solo against bots or invite up to nine friends with a room code.
- Choose Single Race, Gauntlet or Laps and race on a board you design.

### Internal
- Shared test baseline based on 8c637c8 with Banana and Dizzy. The matching iPhone test was build 2. No App Store publication or historical Git tag is implied.
