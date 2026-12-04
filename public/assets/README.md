# NEON ESCAPE — procedural art

Every texture, sprite, particle and background in NEON ESCAPE is generated at
runtime with Phaser Graphics (`src/utils/textures.js`) and baked into GPU
textures during the preload step.

That means there are no external image files to ship or break: no missing
`player.png`, no broken links, and the whole game renders from vector code.

If you later want to replace this with hand-painted assets, drop the files in
these folders and load them in `PreloadScene` instead of generating them:

- `public/assets/images/player/`
- `public/assets/images/worlds/`
- `public/assets/images/hazards/`
- `public/assets/images/powerups/`
- `public/assets/images/ui/`
- `public/assets/audio/`
- `public/assets/fonts/`

Sound effects and music are also fully procedural via the Web Audio API.
