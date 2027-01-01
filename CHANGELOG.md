# Mad Dash changelog

## Unreleased

### Added
- Race as Hedgehog, Bat, Kangaroo, Bee or Armadillo. Armadillo bounces forward instead of back.
- Taken characters are locked. Change bots under Bots and remove guests under Players.
- Choose Leave game in Settings to return to the main menu after confirming.
- Find What’s New in Settings to catch up on recent changes.
- Adjust music, effects and motion separately in Settings. Disable tap feedback on iPhone.
- Share a room on iPhone or copy its invite link.
- Advanced shows your version, device, connection and room items.

### Changed
- Kangaroo uses a random item on plain tiles, even with items off.
- Cat jumps 2 tiles when a rival lands 1 tile behind.
- Bee’s random Honey gives rivals a 50/50 chance of Slow or a 2-tile flight for Bee.
- Dog runs with visitors, Piglet jumps through Mud and Honey, Beaver surfs when others splash and Elephant pushes rivals forward.
- Abilities finish before rivals react. Seal slides before Donkey kicks back.
- Seal bumps, Donkey kicks back and Hedgehog slows passes.
- Menu and Settings labels line up and use one font.
- Rejoin game shows your code.
- Preview roll bonuses, moves, choices, leaps and pushes.
- The Bots badge shows the count. Add multiple bots without reopening the list.
- Tap the total or info icon for roll details. Buttons have shorter labels. Lobby help is beside Settings.
- Roll shows current bonuses, then the bonus you earned.
- Sting pushes rivals on Scorpion’s tile back 2 at turn end.
- Controls and ability previews stay visible as you scroll on small phones. Buttons and links lose their underlines.
- Choose tracks and items together. Track names have no icons. Edit tiles and gifts.
- How to Play has three sections, your ability first, shorter steps and Tutorial by Close. Mud help explains the 1-tile minimum.
- The menu question mark opens rules and item details. Joining shows less text.
- Tap characters in Turn order to check abilities, effects and items. The countdown appears only in the final three seconds.
- Roll sits beside your item when you have a single roll action. Item icons have more space around them.
- Item icons, gift tiles and tile examples now have a flat look without shadows.
- Single Race tiles now run from 1 to 20. How to Play shows the chequered finish tile once.
- Tap a gift tile to preview it. Grounded, Honey and Catch up have shorter descriptions.
- Look for Cat and Fox crossing the chequered finish line on the new Mad Dash app icon.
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
- Settings and What’s New show the correct game version.
- Roll details stay above the board on desktop and mobile.
- Double-tapping Roll no longer opens a character card when the standings move up.
- Fixed an issue that stopped iPhone app players from joining browser rooms.

### Internal
- Register the updated character rules so development builds pass the bundle check.
- Focused the roadmap on one chaotic race and archived side goals separately from character and team ideas.
- Separated connection status from race progress, shared hop animations between previews and races, and unified game settings layouts.
- Shared roll bonuses between the engine and controls. Simplified turn updates, ability timing and audio, and expanded strict type checks.
- Simplified race selection and room entry. Tests now check strict TypeScript and lint the game code.
- Added interactive host lobby and character selection concepts in analysis/host-bots.html and analysis/race-setup.html.
- Reviewed 19 game screens at three viewport sizes and added comparison mockups in analysis/ui-clarity-review.html.
- Added a design gallery with three portrait concepts for each of 200 potential characters.
- Agents now maintain the changelog after each change. A local Git hook records commits missing a note.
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
