# Chain Reaction Words

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rizalarkana77/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rizalarkana77/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word-chain game: type a word starting with the last letter of the previous word that also contains the round's target letter. Score = word length + rare-letter bonus (J/Q/X/Z). Five rounds, instant valid/invalid feedback with reasons, final score screen.

## Play

Open `game/index.html` in a browser (static, no network needed). How-to-play is shown on screen.

## Verify

```bash
node main.ts   # writes game/, screenshots/, dossier.json to $MAKEFUN_OUTPUT_DIR
```

## Rules summary

- Word must be in the dictionary (`game/src/words.js`, ~200 common words)
- Word must start with the previous word's last letter
- Word must contain the round target letter (A, E, O, I, R)
- No repeats; 5 rounds
