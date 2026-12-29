# Mad Dash releases

Default new features to development only. Keep production unchanged until the user explicitly approves a release. Work on develop. Stage new inputs for the Griffin snapshot watcher. Never include unrelated working edits in a release.

New items in race.js automatically require client support and default to development only. Keep the protocol.js baseline fixed. For other features, guard the UI, actions and game behavior with featureEnabled('feature-name'). On the server import featureEnabled from ./protocol and enforce the same gate. Never trust client flags to authorize server behavior. Add per-room capability checks for optional multiplayer changes and bump the wire revision for incompatible messages.

Use features.json to opt in to production explicitly. A flag cannot make incompatible rules interoperable. Run npm test and verify the dev website and app before promotion. Only run npm run promote when the user requests a production rollout.
