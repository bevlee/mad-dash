# Tumble Track

Run `npm ci` and `npm start` with Node 22 or later. Open http://localhost:4173 on the host. The server builds the game on startup. Use `npm test` for race simulations and multiplayer tests.

## Play together

Choose **Create room**, enter a nickname and choose a racer. Each game lasts three rounds. Share the link or the four-letter code with up to five friends. To enter a code, open **Join room** on the same server. The host can add or remove bots before starting with two to six racers. Solo starts with one bot and allows up to five, including from the built index.html file.

Tap an item during any turn to interrupt the current action. The item uses the positions on the board at that step. Unfinished movement resumes with the steps left to go.

Every seat has its own colour. Players may share nicknames and characters. Names accept up to 24 Unicode code points and are remembered in the browser. Refresh the same tab to recover a seat. The invite link contains only the room code. Anyone with the code can join before the race starts.

The server keeps scores, rolls, items and turn timers in memory. A disconnected lobby host passes control to another connected player. Disconnected lobby seats are held for 45 seconds while others are present. During a race, missed turns roll automatically. Between rounds, all connected players must advance. Empty rooms expire after 15 minutes. Restarting the server clears rooms.

## Network

Use a trusted local network. The server listens on all interfaces by default. Set HOST to 127.0.0.1 for local-only testing, or PORT to change the port. When opened via localhost the invite uses the machine's .local hostname. If a device cannot resolve that name, open the game using a reachable LAN address and copy the link from there. Internet play requires hosting with HTTPS and WebSocket support.
