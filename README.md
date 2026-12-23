# Tetris-ify

**Stack the blocks. Remix the classic.**

Tetris-ify is an offline desktop Tetris game with polished modern controls and a soundtrack
that is performed live. Pick a song, pick a remix style, and each level-up *Tetris-ifies* the
tune into something new. Every move, rotation, and line clear plays in
the key of the chord that is sounding at that moment, so the game and the music behave like
one instrument.

No accounts, no network access, and no audio files: all music and sound effects are
synthesized in real time with the Web Audio API.

## Songs

Songs come on two **records**, and every song is arranged in A minor (or its relative C major) so any
song plays in any remix style.

**Russian Folk Songs** (loaded by default):

| Song | Original | Notes |
|---|---|---|
| Korobeiniki | ÐšÐ¾Ñ€Ð¾Ð±ÐµÐ¹Ð½Ð¸ÐºÐ¸ | 1861 folk song, the classic Tetris theme |
| Kalinka | ÐšÐ°Ð»Ð¸Ð½ÐºÐ° | Ivan Larionov, 1860: the fast chorus and the slow verse |
| Dark Eyes | ÐžÑ‡Ð¸ Ñ‡Ñ‘Ñ€Ð½Ñ‹Ðµ | Florian Hermann, 1884, in a 4/4 gypsy-jazz feel |
| Volga Boatmen | Ð­Ð¹, ÑƒÑ…Ð½ÐµÐ¼! | From Balakirev's 1866 collection |
| Troika | Ð’Ð¾Ñ‚ Ð¼Ñ‡Ð¸Ñ‚ÑÑ Ñ‚Ñ€Ð¾Ð¹ÐºÐ° Ð¿Ð¾Ñ‡Ñ‚Ð¾Ð²Ð°Ñ | Folk song, c. 1901 (ä¸‰å¥—è½¦ in Chinese), from the a-pesni.org score |
| Katyusha | ÐšÐ°Ñ‚ÑŽÑˆÐ° | Matvey Blanter, 1938 (å–€ç§‹èŽŽ in Chinese), from the CC0 [Wikimedia Commons score](https://commons.wikimedia.org/wiki/File:Katyusha_basic_sheet_music.png) |

**Chinese Melodies**:

| Song | Original | Notes |
|---|---|---|
| Promise in the Wind | é£Žä¸­çš„æ‰¿è¯º | Li Yijun; verse and chorus |
| Love Song of the West Sea | è¥¿æµ·æƒ…æ­Œ | Dao Lang, 2006; verse and chorus |
| Butterfly Lovers | æ¢ç¥ | The love theme of the 1959 violin concerto |
| Kangding Love Song | åº·å®šæƒ…æ­Œ | Sichuan folk song, from the zh.wikipedia score |

Load a record from the crate above the title-screen turntable or the Remix panel's **Record** list;
its songs then fill the song reel, the **Song** list and Shuffle. Pick the song on the title-screen jukebox or in the Remix panel's **Song** list. **Shuffle** comes
first and is the default: every level plays a different song from the loaded record, in a fresh random order each run, just
as **Auto remix** gives every level a new style. **On level-up** is either **New track every level**
or **Stay on this track**. A new song is one data entry in `audio.js` (with the record it belongs to) and automatically gets
every remix style and a chip after Shuffle, so the picker never grows a longer list of combinations.

## The remix chain

| Level | Remix | Style |
|---|---|---|
| Title | Tundra Bells | Ambient bells (title theme) |
| 1 | CafÃ© Arbat | Late-night jazz (vibraphone, Rhodes, upright bass, brushes) |
| 2 | Dacha Lo-Fi | Lo-fi hip-hop |
| 3 | Neon Moscow | Chillwave |
| 4 | Cartridge '89 | Soft chiptune |
| 5 | Tundra Bells | Ambient |
| 6 | Night Train | Liquid drum & bass |
| 7 | Moonlit Shanghai | C-pop ballad (erhu, guzheng, piano) |
| 8 | Seoul Starlight | K-pop synth-pop |
| 9 | Snow Globe | Christmas (celesta, sleigh bells, pizzicato strings) |

Every remix is voiced for long listening sessions: soft attacks, warm low-mids, rounded highs,
and brushed drums. Sound effects are soft, pitched tones with no clicks, so a held arrow key
doesn't tick. Run `node test/audition.js` to measure every remix and effect for sharpness,
presence and spectral tilt and write listenable WAVs to `audition\`; `--quick` skips the WAVs,
and `--song=kalinka` (or any song id) audits a different song.
The chain repeats after level 9,
and the tempo rises slightly with each level. The Remix panel
can shuffle songs, loop a single style, stay on one track, or turn music
off. Music and effects have separate volume controls, and the mix ducks briefly under big moments
such as hard drops and Tetrises.

## Install

Download `Tetris-ify-Setup-1.12.0.exe` (Windows ARM64) from
[Releases](https://github.com/fullstackjefsong/Tetris-ify/releases/latest), or build it yourself
into `dist\` with `npm run dist`. The installer adds Start-menu and desktop shortcuts.
It is not code-signed, so on first run Windows SmartScreen will show a warning: choose
**More info â†’ Run anyway**.

## Controls

| Key | Action |
|---|---|
| â† â†’ | Move (DAS/ARR auto-repeat) |
| â†“ | Soft drop |
| â†‘ / X | Rotate clockwise |
| Z | Rotate counter-clockwise |
| Space | Hard drop |
| C / Shift | Hold |
| P / Esc | Pause |
| M | Music on/off |
| N | Next remix |
| F11 | Fullscreen (desktop app) |

Gameplay includes SRS wall kicks, a seven-bag randomizer, hold, a five-piece preview, a ghost
piece, lock delay with move resets, T-spins, combos, and back-to-back bonuses.

**Settings â†’ Move sensitivity** sets how quickly a held â† â†’ starts sliding and how fast it slides:
**Gentle**, **Normal** (the default), **Quick**, or **Pro**. Normal waits 210 ms before auto-repeat,
so a quick tap moves exactly one cell.

Early levels last longer: levels 1â€“7 need 20, 20, 18, 16, 15, 14 and 12 lines, and from level 8
on every 10 lines is a new level.

The well fills the window's full height, centered in a wide stage between two narrow side bars.
Everything scales as the window resizes, and in wide windows a faint block skyline beside the
well pulses with the music.

## Title screen

The game opens on a SONG Labs title screen. The logo intro docks to the corner, the block
wordmark drops in, and tetrominoes drift behind a spectrum ribbon that moves with the music.
**Play** (or Enter) starts a run. Below it is a jukebox: two spinning record reels, **Song** on
the left and **Remix style** on the right, with **Shuffle** and **Auto remix** in focus by default.
Drag or flick a reel, scroll over it, click a record, or use â†‘ â†“ (â† â†’ switch reels). Whatever
lands in the window becomes the soundtrack. **Preview** (or J) drops the needle on the turntable
and plays that song in that style right on the title screen; keep spinning to hear other pairs.
Above the turntable is a record crate: click **Russian Folk Songs** or **Chinese Melodies** to load that record onto the song reel.
Both reels wrap around, so they have room for more songs and styles. The panel shows your best score and last run,
and **Settings** sets the language, visuals, effects level, move sensitivity and screen shake. Choose **Title** from the pause or
game-over menu to return to the title screen.

## Gameplay effects

- Hard drops leave speed streaks and a dust puff and give the board a small kick. Locked pieces flash.
- Line clears sweep a light across the cleared rows and throw particles, and the stack settles
  with a slight bounce. A Tetris adds a brief slow-motion moment and a bigger sweep.
- T-spins send out a ring. A combo counter heats up as the combo grows, and a **B2B** badge
  lights up during back-to-back streaks.
- **è§åº• / Back to the bottom**: after the stack has piled at least 8 rows high, a clear that
  reaches the floor row lights up the bottom of the well and calls it out.
- An **all clear (å…¨æ¸…)** empties the whole board: letterbox bars close in, light rays turn, and
  **ALL CLEAR** punches through with the bonus, while play holds still for a moment. It also throws
  confetti and awards a bonus of 800 / 1200 / 1800 / 2000 Ã— level for 1â€“4 lines.
- Each level-up shows a level card with the new remix, and the board palette changes.
- When the stack nears the top, the edges pulse red and the music goes muffled.
- Points float up from each clear, the score counts up smoothly, and the well's edge glow and
  ghost piece pulse with the beat.

**Settings â†’ Effects** can be set to Wild, Full, Subtle, or Off, and screen shake can be turned off
separately.

## Language

The interface is available in English (default) and Simplified Chinese (ç®€ä½“ä¸­æ–‡). Switch with the
**EN | ä¸­æ–‡** toggle in the title screen's top-right corner or **Settings â†’ Language**; the choice is saved.

## Visuals

**Settings â†’ Visuals** switches between **Psychedelic** (the default), **Soviet retro** and **Classic**. Psychedelic mode puts a
liquid light show behind the game: warped oil-film colors that take on the current remix's palette,
brighten on the beat, and flare on line clears. Blocks get an iridescent sheen, the skyline turns
rainbow, and a Tetris spins the board through the color wheel. The well stays dark so pieces are
always easy to read. With reduced motion turned on in Windows, it defaults to Classic.

**Soviet retro** sets the game on Red Square, painted like a period propaganda poster at dusk:
the Historical Museum, the Kremlin wall, Lenin's Mausoleum, the Senate flying the red flag,
Spasskaya Tower with its ruby star and a clock that keeps real time, and St. Basil's onion domes,
rim-lit in gold under a constructivist sunburst and sweeping searchlights, with a cobbled square
and a halftone print finish. Big clears fire a salute. The UI becomes a beige Ð­Ð»ÐµÐºÑ‚Ñ€Ð¾Ð½Ð¸ÐºÐ°
computer: red â˜… title strips, green-phosphor CRT panels and chunky keycap buttons, with a Ð¡Ð¡Ð¡Ð 
badge on the well. The well becomes the green-phosphor screen of the Ð­Ð»ÐµÐºÑ‚Ñ€Ð¾Ð½Ð¸ÐºÐ°-60
that Tetris was written on in 1984 (the ghost piece is drawn in its original `[]` characters), the
side flanks show a terminal readout, and the pieces turn to red, gold, cream and steel enamel.

## Development

```powershell
npm install
node node_modules\electron\install.js   # only if npm skipped Electron's download
npm start              # run the desktop app
npm run serve          # or play in a browser at http://127.0.0.1:8080/
npm run test:all       # logic + Chromium tests (incl. layout and audio audition checks)
npm run icon           # regenerate build\icon.png / icon.ico from the SVG
npm run dist           # build the Windows installer into dist\
```

| File | Purpose |
|---|---|
| `index.html` | Game logic, rendering, input, and layout |
| `i18n.js` | Interface text in English and Simplified Chinese |
| `psy.js` | Psychedelic WebGL backdrop (liquid light show) |
| `soviet.js` | Soviet retro backdrop (Red Square, poster style) |
| `fx.js` | Gameplay effects layer (particles, sweeps, shake, combo heat, beat glow) |
| `title.js` / `title.css` | Title screen |
| `assets/` | SONG Labs logo |
| `audio.js` | Music engine (song data, nine remixes, synth instruments, drums), sound effects, and the Remix panel |
| `main.js` | Electron shell (offline, sandboxed, single instance) |
| `build/` | Icon source and generated icons |

## Credits

Based on [adambaialiev/tetris](https://github.com/adambaialiev/tetris) (MIT).
Game, music arrangements, and the SONG Labs logo by SONG Labs.
The Russian Folk Songs record holds traditional and classic Russian songs.
The melodies on the Chinese Melodies record are used under rights obtained by SONG Labs for this game. All arrangements in this
project are original. Tetris is a trademark of The Tetris Company; this is an unaffiliated fan
project.
