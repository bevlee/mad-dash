# Mad Dash changelog

## Unreleased

### Added
- Find What’s New in Settings to catch up on recent changes.
- Open Settings to adjust music, sound effects and motion separately. On iPhone, you can also turn off tap feedback.
- Share a room from the iPhone share sheet or copy the invite link to send it yourself.
- Check your game version and see which optional items are active in your room under Connection details.

### Changed
- Honey replaces Banana. Land on a stack of puddles and they all count toward your next move.
- Slow replaces Dizzy. Mud and Honey can slow you down together, but you always move at least one tile.

### Fixed
- Fixed an issue that stopped iPhone app players from joining browser rooms.

### Internal
- The Honey and Slow rules landed in 7c484d1 and 8942e32. These web changes predate the combined iOS release.
- Capacitor work is recorded in d31fc94. Protocol and feature checks are recorded in ea6e086 and 87b795e.
- The multiplayer origin fix was deployed separately. The combined App Store release is pending.

### Removed
- Bear and Fox now race without special abilities. Gravity and Move Back no longer move other racers.

## 1.0.0

### Added
- Play Solo against bots or invite up to nine friends with a room code.
- Choose Single Race, Gauntlet or Laps and race on a board you design.

### Internal
- Shared test baseline based on 8c637c8 with Banana and Dizzy. The matching iPhone test was build 2. No App Store publication or historical Git tag is implied.
