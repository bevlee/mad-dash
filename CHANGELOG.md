# Mad Dash changelog

## Unreleased

### Added
- Hedgehog, Bat, Kangaroo and Armadillo join the race with distinct expressions. Armadillo bounces forward.
- Taken characters are locked. Change bots under Bots and remove guests under Players.
- Choose Leave game in Settings to return to the main menu after confirming.
- Find What’s New in Settings to catch up on recent changes.
- Adjust music, effects and motion separately in Settings. Disable tap feedback on iPhone.
- Share a room on iPhone or copy its invite link.

### Changed
- Good Boy drops the extra “When joined” label.
- Cat, Dog, Elephant, Hedgehog and Bat now show how their abilities work in animated previews.
- Settings shows just the version number below Done.
- Kangaroo uses a random item on regular tiles, even with items off.
- Scaredy Cat now explains the jump directly, without a separate “When startled” label.
- Dog runs with visitors and Elephant pushes players ahead.
- Abilities finish before other players react. Seal slides before Donkey kicks back.
- Seal’s preview explains the once-per-turn limit. Donkey’s explains when a roll or a push triggers a kick. Hedgehog slows players who pass.
- Menu and Settings labels line up and use one font.
- Rejoin game shows your code.
- Watch abilities in action and see all three flip pairs.
- The Bots badge shows the count. Add multiple bots without reopening the list.
- Tap the total or info icon for roll details. Buttons have shorter labels. Lobby help is beside Settings.
- Roll shows current bonuses, then the bonus you earned.
- Sting shows Scorpion land, then push other players back 2 tiles.
- Controls and ability previews stay visible as you scroll on small phones. Buttons and links lose their underlines.
- Track names have no icons. Help explains gift tiles and optional items.
- How to Play puts your ability first and Tutorial by Close.
- The menu question mark opens rules and item details. Joining shows less text.
- Tap characters in Turn order to check abilities, effects and items. The countdown appears only in the final three seconds.
- Roll sits beside your item when you have a single roll action. Item icons have more space around them.
- Tile headers show gifts above players.
- Single Race tiles now run from 1 to 20. How to Play shows the chequered finish tile once.
- Tap a gift tile to preview it. Grounded and Catch up have shorter descriptions.
- Catch up is available only in races with at least 3 players, including bots.
- Look for Cat and Fox crossing the chequered finish line on the new Mad Dash app icon.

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
- Piglet, Bee and Beaver have left the roster. Mud tiles become regular tiles, and Honey and Cleanse no longer appear in races.
- Gauntlet and Laps are taking a break. All new games use Single Race.
- Bear, Fox and Dragon are taking a break while we rework their abilities.

## 1.0.0

### Added
- Play Solo against bots or invite up to nine friends with a room code.
- Choose Single Race, Gauntlet or Laps and race on a board you design.

### Internal
- Shared test baseline based on 8c637c8 with Banana and Dizzy. The matching iPhone test was build 2. No App Store publication or historical Git tag is implied.
