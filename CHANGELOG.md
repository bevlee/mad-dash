# Mad Dash changelog

## Unreleased

### Added
- Taken characters are locked. Change bots under Bots and remove guests under Players.
- Choose Leave game in Settings to return to the main menu after confirming.
- Find What’s New in Settings to catch up on recent changes.
- Open Settings to adjust music, sound effects and motion separately. On iPhone, you can also turn off tap feedback.
- Share a room from the iPhone share sheet or copy the invite link to send it yourself.
- Open Advanced in Settings to check your game version, device type, connection details and active room items.

### Changed
- Rejoin game shows your code.
- Menu and Settings labels line up and use one font.
- Ability previews show the roll bonus and final move, Penguin and Raccoon’s choices, and each tile of a leap or push.
- The Bots badge shows the count. Add multiple bots without reopening the list.
- Tap the move total or info icon for roll details. Action buttons have shorter labels, and lobby help sits beside Settings.
- See Turtle’s current bonus and other roll abilities on the Roll button. The roll result shows the bonus you earned.
- Scorpion’s Sting pushes everyone else on the same tile back 2 tiles at the end of the turn.
- Scroll through characters while the controls and ability preview stay visible, even on small phones. Buttons and links no longer show underlines.
- Pick a track and turn items on or off in one screen. Use Edit track to change tiles or Choose items to pick what appears in gift boxes.
- How to Play opens three sections, puts Tutorial beside Close and explains each move in fewer words.
- How to Play lists character abilities together and marks the first character as “Your character”.
- Find the Tutorial in How to Play. Each step now uses the same title.
- Tap the question mark on the main menu for How to Play and item details. Joining a room also shows less text.
- Tap characters in Turn order to check abilities, effects and items. The countdown appears only in the final three seconds.
- Roll sits beside your item when you have a single roll action. Item icons have more space around them.
- Item icons, gift tiles and tile examples now have a flat look without shadows.
- Single Race tiles now run from 1 to 20. How to Play shows the chequered finish tile once.
- Tap a gift tile to preview it. Grounded, Honey and Catch up have shorter descriptions.
- Honey replaces Banana. Each tile holds one puddle. Dropping more Honey there wastes the item.
- Slow replaces Dizzy. Mud and Honey each cost 2 tiles on your next turn. They don’t stack, and you always move at least 1 tile.

### Fixed
- Tapping controls on a phone no longer leaves a blue outline or selects button text. Keyboard navigation still shows focus.
- Character names stay on one line in the picker, lobby and bot editor. The desktop picker fits seven characters per row.
- Reduce motion starts off and remembers your choice in Mad Dash, even when your device uses a different setting.
- Done returns to the previous screen in Choose items and bot character selection. Saving a nickname keeps the character card open, and dismissing the Tutorial returns to How to Play.
- The track editor remembers when items are off and disables Item box. Tap Save to keep track changes.
- Skipping or finishing a Tutorial opened from How to Play takes you back to How to Play.
- How to Play lines up the icons and text and labels your move “On your turn”.
- Penguin’s move choices show the same tile numbers as the board.
- Roll details stay above the board on desktop and mobile.
- Double-tapping Roll no longer opens a character card when the standings move up.
- Fixed an issue that stopped iPhone app players from joining browser rooms.

### Internal
- Added interactive host lobby and character selection concepts in analysis/host-bots.html and analysis/race-setup.html.
- Reviewed 19 game screens at three viewport sizes and added comparison mockups in analysis/ui-clarity-review.html.
- The Honey and Slow rules landed in 7c484d1 and 8942e32. These web changes predate the combined iOS release.
- Capacitor work is recorded in d31fc94. Protocol and feature checks are recorded in ea6e086 and 87b795e.
- The multiplayer origin fix was deployed separately. The combined App Store release is pending.

### Removed
- Gauntlet and Laps are taking a break. All new games use Single Race.
- Bear, Fox and Dragon are taking a break while we rework their abilities.

## 1.0.0

### Added
- Play Solo against bots or invite up to nine friends with a room code.
- Choose Single Race, Gauntlet or Laps and race on a board you design.

### Internal
- Shared test baseline based on 8c637c8 with Banana and Dizzy. The matching iPhone test was build 2. No App Store publication or historical Git tag is implied.
