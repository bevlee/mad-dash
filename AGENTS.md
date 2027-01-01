# Mad Dash releases

Default new features to development only. Keep production unchanged until the user explicitly approves a release. Work on develop. Stage new inputs for the Griffin snapshot watcher. Never include unrelated working edits in a release.

New items in race.js automatically require client support and default to development only. Keep the protocol.js baseline fixed. For other features, guard the UI, actions and game behavior with featureEnabled('feature-name'). On the server import featureEnabled from ./protocol and enforce the same gate. Never trust client flags to authorize server behavior. Add per-room capability checks for optional multiplayer changes and bump the wire revision for incompatible messages.

Use features.json to opt in to production explicitly. A flag cannot make incompatible rules interoperable. Run npm test and verify the dev website and app before promotion. Only run npm run promote when the user requests a production rollout.

## Changelog

For every completed Mad Dash change, update CHANGELOG.md under Unreleased before finishing, even when there is no commit. Use `npm run notes:add -- Fixed "Rejoining keeps your racer."` with Added, Changed, Fixed or Removed for player-visible changes. Describe the effect in plain language. Use Internal for tooling, infrastructure, docs and tests. Keep secrets out of all notes.

Review existing bullets first. Consolidate related edits into one note per change. Skip duplicate, generated-only, changelog-only and release preparation edits. After player-facing edits refresh the draft with `npm run notes:draft` if needed and rebuild with `npm run build`. Run `npm run notes:check`. Include the relevant notes and draft when committing. Replace any generic hook entry for the same change with the descriptive note.
