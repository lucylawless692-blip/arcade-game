# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lucylawless692-blip/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lucylawless692-blip/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**LUMENFALL** — an original neon arena-defence arcade game. You are the warden of the Lumen line: husks rain from the dark in escalating waves — drifting motes, weaving hexes, divers that plunge at you, and heavy carriers that burst into lumen shards. Shoot them down, catch the shards to raise your score multiplier up to ×8, and graze husks for risk pay. A husk that crosses the line breaks your multiplier; one that touches you costs a life, and you have three. One screen, score at the top, lives in the corner, wave number counting up, game over with your final score and an instant restart. Steer with arrows/WASD or the mouse, fire with Space or the mouse button. Everything is drawn and sounded in code — canvas vector art, particles and screen shake, and a fully synthesised WebAudio soundscape — so the game is a handful of static files with no assets and no network requests.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080 — open it in desktop Chrome
# or hand the entry in (writes game/, screenshots/ and dossier.json to the output dir):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
