// Drives the real page in Chromium: checks it renders, plays a scripted game,
// verifies the HUD reacts, and captures desktop + phone screenshots.
const { chromium } = require('playwright');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const desktopShot = path.join(os.tmpdir(), 'tetris-ify-shot-desktop.png');
const phoneShot = path.join(os.tmpdir(), 'tetris-ify-shot-phone.png');

let pass = 0, fail = 0;
const ok = (n, c, extra = '') => {
  if (c) { pass++; console.log('  \x1b[32m✓\x1b[0m ' + n); }
  else { fail++; console.log('  \x1b[31m✗\x1b[0m ' + n + (extra ? '  → ' + extra : '')); }
};
const section = t => console.log('\n\x1b[1m' + t + '\x1b[0m');

// how much of the canvas is not the empty-board background
const inkOf = (page, sel) => page.evaluate(sel => {
  const c = document.querySelector(sel);
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let lit = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 60 || d[i + 1] > 60 || d[i + 2] > 60) lit++;
  }
  return lit / (d.length / 4);
}, sel);

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

  /* ---------------------------- desktop ---------------------------- */
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(URL);
  await page.waitForTimeout(500);

  section('Title screen');
  ok('no javascript errors on load', errors.length === 0, errors.join(' | '));
  ok('the title screen is shown on launch', await page.locator('#title').isVisible() &&
    await page.evaluate(() => !document.getElementById('title').classList.contains('hide')));
  ok('the SONG Labs logo loads', await page.evaluate(() => {
    const i = document.getElementById('tLogo'); return i.complete && i.naturalWidth >= 256; }));
  ok('the intro starts with the logo centered', await page.evaluate(() =>
    document.getElementById('title').classList.contains('intro')));
  await page.waitForTimeout(2900);
  ok('the intro settles into the menu by itself', await page.evaluate(() =>
    document.getElementById('title').classList.contains('ready')));
  ok('the block wordmark is drawn', (await inkOf(page, '#tWord')) > 0.15, 'ink=' + (await inkOf(page, '#tWord')));
  const logoBox = await page.locator('#tLogo').boundingBox();
  ok('the logo docks to the top-left corner', logoBox.x < 80 && logoBox.y < 80 && logoBox.width < 120,
    JSON.stringify(logoBox));
  ok('the song reel holds Shuffle + 6 songs, with Shuffle in focus by default', await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#tSongReel .t-item')].map(b => b.dataset.id);
    return ids.length === 7 && ids[0] === 'shuffle' && document.querySelector('#tSongReel .t-item.on').dataset.id === 'shuffle' &&
      window.TetrisifyAudio.state().songSel === 'shuffle' && document.getElementById('songSelect').options[0].value === 'shuffle';
  }));
  ok('the style reel holds Auto + 9 remixes, with Auto in focus by default', await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#tStyleReel .t-item')].map(b => b.dataset.id);
    return ids.length === 10 && ['cpop', 'kpop', 'xmas', 'jazz'].every(i => ids.includes(i)) &&
      document.querySelector('#tStyleReel .t-item.on').dataset.id === 'chain';
  }));
  await page.waitForTimeout(1300);
  ok('the typewriter subtitle finishes', (await page.textContent('#tSub')) === 'Stack the blocks. Remix the classic.');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(700);
  ok('↓ spins the song reel to the next record and saves it', await page.evaluate(() =>
    window.TetrisifyAudio.state().songSel === 'korobeiniki' && localStorage.getItem('tetrisify-song') === 'korobeiniki' &&
    document.querySelector('#tSongReel .t-item.on').dataset.id === 'korobeiniki' && window.TetrisifyTitle.reels[0] === 'korobeiniki'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(700);
  ok('→ switches to the style reel and ↓ spins it', await page.evaluate(() =>
    document.getElementById('tStyleReel').classList.contains('active') &&
    window.TetrisifyAudio.state().source === window.TetrisifyTitle.reels[1] && window.TetrisifyTitle.reels[1] !== 'chain'));
  await page.click('#tSongReel .t-item[data-id="kalinka"]', { force: true });
  await page.waitForTimeout(900);
  ok('clicking a record spins it into focus and selects it', await page.evaluate(() =>
    window.TetrisifyAudio.state().songSel === 'kalinka' && document.getElementById('songSelect').value === 'kalinka'));
  await page.mouse.move(5, 5);
  await page.evaluate(() => { document.getElementById('tStyleReel').focus(); });
  await page.click('#tJukeBtn');
  await page.waitForTimeout(300);
  ok('the jukebox previews the chosen song + style on the title screen', await page.evaluate(() => {
    const s = window.TetrisifyAudio.state(), j = window.TetrisifyTitle.jukebox;
    return j.on && s.song === 'kalinka' && s.style === j.style && document.getElementById('title').classList.contains('juke-on') &&
      document.getElementById('tJukeBtn').getAttribute('aria-pressed') === 'true';
  }));
  await page.click('#tJukeBtn');
  await page.waitForTimeout(300);
  ok('stopping the jukebox returns to the title theme', await page.evaluate(() =>
    !window.TetrisifyTitle.jukebox.on && window.TetrisifyAudio.state().style === 'tundra' &&
    !document.getElementById('title').classList.contains('juke-on')));
  await page.evaluate(() => { document.getElementById('tSongReel').focus(); });
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(900);
  ok('spinning back to Shuffle saves it', await page.evaluate(() => localStorage.getItem('tetrisify-song')) === 'shuffle');
  ok('Russian Folk Songs is the record loaded by default', await page.evaluate(() =>
    window.TetrisifyAudio.state().record === 'russian' && document.querySelector('#tCrate .t-sleeve.on').dataset.record === 'russian' &&
    document.getElementById('recordSelect').value === 'russian'));
  await page.click('#tCrate [data-record="chinese"]');
  await page.waitForTimeout(500);
  ok('loading Chinese Melodies restocks the song reel with Shuffle + its 4 songs', await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#tSongReel .t-item')].map(b => b.dataset.id);
    return ids.join() === 'shuffle,fengzhong,xihai,butterfly,kangding,meiyici' && window.TetrisifyAudio.state().record === 'chinese' &&
      localStorage.getItem('tetrisify-record') === 'chinese' && window.TetrisifyAudio.state().songSel === 'shuffle' &&
      document.querySelector('#tSongReel .t-item.on').dataset.id === 'shuffle' &&
      [...document.getElementById('songSelect').options].map(o => o.value).join() === 'shuffle,fengzhong,xihai,butterfly,kangding,meiyici' &&
      document.getElementById('tVRec').textContent === 'Chinese Melodies';
  }));
  await page.click('#tSongReel .t-item[data-id="butterfly"]', { force: true });
  await page.waitForTimeout(900);
  await page.click('#tJukeBtn');
  await page.waitForTimeout(300);
  ok('the jukebox plays a song from the loaded record', await page.evaluate(() =>
    window.TetrisifyAudio.state().song === 'butterfly' && window.TetrisifyAudio.state().songSel === 'butterfly'));
  await page.click('#tJukeBtn');
  const recSwap = await page.evaluate(() => {
    const A = window.TetrisifyAudio;
    A.setSong('kalinka'); const foreign = A.state().songSel;   // not on this record: ignored
    const sel = document.getElementById('recordSelect'); sel.value = 'russian'; sel.dispatchEvent(new Event('change'));
    return { foreign, rec: A.state().record, song: A.state().songSel, reel: document.querySelectorAll('#tSongReel .t-item').length };
  });
  ok('songs off the loaded record are ignored, and the sidebar Record picker swaps the reel back',
    recSwap.foreign === 'butterfly' && recSwap.rec === 'russian' && recSwap.song === 'shuffle' && recSwap.reel === 7, JSON.stringify(recSwap));
  await page.click('#tSettingsBtn');
  await page.click('[data-fx="subtle"]');
  ok('the effects setting is saved', await page.evaluate(() => localStorage.getItem('tetrisify-fx')) === 'subtle');
  await page.click('[data-fx="wild"]');
  ok('Wild effects are offered, saved and switch the page into wild mode', await page.evaluate(() =>
    localStorage.getItem('tetrisify-fx') === 'wild' && document.documentElement.classList.contains('wild') &&
    getComputedStyle(document.getElementById('wild')).display === 'block' && document.querySelectorAll('[data-fx]').length === 4));
  await page.click('[data-fx="full"]');
  ok('leaving Wild turns its layer off', await page.evaluate(() =>
    !document.documentElement.classList.contains('wild') && getComputedStyle(document.getElementById('wild')).display === 'none'));
  await page.click('[data-sens="gentle"]');
  ok('move sensitivity is offered in settings and saved', await page.evaluate(() =>
    localStorage.getItem('tetrisify-sens') === 'gentle' && document.querySelector('[data-sens="gentle"]').classList.contains('on') &&
    window.TetrisifyGame.sensitivity === 'gentle' && document.querySelectorAll('[data-sens]').length === 4));
  await page.click('[data-sens="normal"]');
  await page.click('#tShake'); await page.click('#tShake');
  ok('the shake toggle round-trips', await page.evaluate(() => localStorage.getItem('tetrisify-shake')) === '1');
  ok('psychedelic visuals are on by default with a live WebGL backdrop', await page.evaluate(() =>
    document.documentElement.classList.contains('psy') && window.TetrisifyPsy.supported &&
    getComputedStyle(document.getElementById('psy')).display === 'block'));
  await page.click('[data-vis="classic"]');
  ok('classic visuals turn the backdrop off and are saved', await page.evaluate(() =>
    !document.documentElement.classList.contains('psy') && localStorage.getItem('tetrisify-visuals') === 'classic' &&
    getComputedStyle(document.getElementById('psy')).display === 'none'));
  await page.click('[data-vis="soviet"]');
  ok('Soviet retro draws Red Square, re-enamels the pieces and is saved', await page.evaluate(() => {
    const h = document.documentElement.classList, G = window.TetrisifyGame;
    return h.contains('soviet') && !h.contains('psy') && localStorage.getItem('tetrisify-visuals') === 'soviet' &&
      getComputedStyle(document.getElementById('ussr')).display === 'block' &&
      getComputedStyle(document.getElementById('psy')).display === 'none' && G.colors.I[0] === '#e0312b';
  }));
  await page.click('[data-vis="psy"]');
  ok('switching back to psychedelic restores the normal palette', await page.evaluate(() =>
    !document.documentElement.classList.contains('soviet') && window.TetrisifyGame.colors.I[0] === '#22d3ee' &&
    document.querySelectorAll('[data-vis]').length === 3));
  ok('the UI defaults to English', await page.evaluate(() =>
    document.documentElement.lang === 'en' && document.querySelector('#tPlay span').textContent === 'PLAY'));
  await page.click('.t-lang [data-lang="zh"]');
  const zh = await page.evaluate(() => ({
    lang: document.documentElement.lang, saved: localStorage.getItem('tetrisify-lang'),
    sub: document.getElementById('tSub').textContent, play: document.querySelector('#tPlay span').textContent,
    card: document.querySelector('#tStyleReel .t-item[data-id="xmas"] b').textContent,
    auto: document.querySelector('#tStyleReel .t-item[data-id="chain"] b').textContent,
    seg: document.querySelector('#tSettings [data-lang="zh"]').classList.contains('on'),
    opt: [...document.querySelectorAll('#trackSelect option')].map(o => o.textContent).join('|'),
    song: document.querySelector('#tSongReel .t-item[data-id="volga"] b').textContent,
    songOpt: [...document.querySelectorAll('#songSelect option')].map(o => o.textContent).join('|'),
    lvl: [...document.querySelectorAll('#levelTrackBehavior option')].map(o => o.textContent).join('|'),
    crate: [...document.querySelectorAll('#tCrate .t-sleeve')].map(b => b.lastChild.textContent).join('|'),
    recOpt: [...document.querySelectorAll('#recordSelect option')].map(o => o.textContent).join('|'),
    sound: document.getElementById('btnSound').textContent, hold: document.querySelector('#holdCard h2').textContent
  }));
  ok('the title-screen toggle switches to Simplified Chinese and saves it',
    zh.lang === 'zh-CN' && zh.saved === 'zh' && zh.seg && zh.play === '开始' && zh.sub === '堆叠方块，重混经典。',
    JSON.stringify(zh));
  ok('remix names, the soundtrack list and the game HUD are translated',
    zh.card === '雪花水晶球' && zh.auto === '自动混音' && zh.opt.includes('月下上海') && zh.sound === '声音' && zh.hold === '暂存',
    JSON.stringify(zh));
  ok('song names are translated on the title chips and in the sidebar list',
    zh.song === '伏尔加船夫曲' && zh.songOpt.includes('黑眼睛') && zh.songOpt.includes('三套车') && zh.songOpt.includes('喀秋莎') &&
    zh.lvl === '每关换曲|保持当前曲目' && zh.songOpt.startsWith('随机'), JSON.stringify(zh));
  ok('record names are translated in the crate and the sidebar',
    zh.crate === '俄罗斯民歌|中国旋律' && zh.recOpt === '俄罗斯民歌|中国旋律', JSON.stringify(zh));
  await page.click('#tSettings [data-lang="en"]');
  ok('the Settings language switch returns to English', await page.evaluate(() =>
    document.documentElement.lang === 'en' && localStorage.getItem('tetrisify-lang') === 'en' &&
    document.getElementById('tSub').textContent === 'Stack the blocks. Remix the classic.' &&
    document.querySelector('#tStyleReel .t-item[data-id="xmas"] b').textContent === 'Snow Globe'));
  ok('board canvas has real pixels', await page.evaluate(() =>
    document.getElementById('board').width > 200));
  ok('next preview is drawn', (await inkOf(page, '#next')) > 0.02,
    'ink=' + (await inkOf(page, '#next')));
  ok('no errors on the title screen', errors.length === 0, errors.join(' | '));

  section('Starting a game');
  await page.click('#tPlay');
  await page.waitForTimeout(600);
  ok('the title hides on play', await page.evaluate(() =>
    document.getElementById('title').classList.contains('hide')));
  ok('the game starts straight away', !(await page.evaluate(() =>
    document.getElementById('overlay').classList.contains('show'))));
  const inkStart = await inkOf(page, '#board');
  ok('a piece is visible on the board', inkStart > 0.005, 'ink=' + inkStart);

  section('Controls respond');
  const isOver = () => page.evaluate(() =>
    document.getElementById('overlay').classList.contains('show'));

  // spread pieces left-to-right so the stack grows evenly instead of towering
  const playPiece = async (col) => {
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowLeft');   // hug the wall
    for (let k = 0; k < col; k++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.waitForTimeout(45);
  };
  for (let i = 0; i < 10; i++) await playPiece(i % 9);

  const inkAfter = await inkOf(page, '#board');
  ok('hard drops build up a stack', inkAfter > inkStart * 2,
    `${inkStart.toFixed(4)} → ${inkAfter.toFixed(4)}`);

  const score1 = await page.textContent('#score');
  ok('score increases while playing', parseInt(score1.replace(/,/g, '')) > 0, 'score=' + score1);
  ok('the game is still running after 10 pieces', !(await isOver()));

  await page.keyboard.press('c');
  await page.waitForTimeout(120);
  ok('hold slot fills after pressing C', (await inkOf(page, '#hold')) > 0.02);

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  ok('rotate and move cause no errors', errors.length === 0, errors.join(' | '));

  section('Wild effects');
  await page.evaluate(() => window.TetrisifyGame.setFx('wild'));
  await page.keyboard.press('Space');
  await page.waitForTimeout(60);
  const wildKick = await page.evaluate(() => {
    const t = document.querySelector('.board-wrap').style.transform, m = t.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\) rotate\(([-\d.]+)deg\)/);
    return { t, moved: !!m && Math.hypot(+m[1], +m[2]) > 1, tilted: !!m && +m[3] !== 0, split: /drop-shadow/.test(document.getElementById('board').style.filter) };
  });
  ok('a Wild hard drop lurches and tilts the whole well with a colour split', wildKick.moved && wildKick.tilted && wildKick.split, JSON.stringify(wildKick));
  ok('Wild blocks cast glowing drop shadows across every theme', await page.evaluate(() => {
    const G = window.TetrisifyGame, out = [];
    for (const v of ['psy', 'soviet', 'classic']){ G.setVisuals(v); out.push(document.documentElement.classList.contains('wild')); }
    G.setVisuals('psy'); return out.every(Boolean);
  }));
  section('Long game stays stable');
  for (let i = 0; i < 45 && !(await isOver()); i++) await playPiece(i % 9);
  ok('still no runtime errors after a long game', errors.length === 0, errors.join(' | '));
  await page.evaluate(() => window.TetrisifyGame.setFx('full'));
  await page.waitForTimeout(50);
  ok('leaving Wild resets the well transform', await page.evaluate(() => !document.querySelector('.board-wrap').style.transform));

  section('Game over');
  // tower up in one column until it tops out
  for (let i = 0; i < 40 && !(await isOver()); i++) {
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await page.waitForTimeout(40);
  }
  ok('the game ends when the stack reaches the top', await isOver());
  ok('the game-over screen shows the final score', await page.evaluate(() =>
    document.getElementById('ovTitle').textContent === 'GAME OVER' &&
    document.getElementById('ovScore').textContent.includes('Score')));
  ok('an open game-over screen re-renders when the language changes', await page.evaluate(() => {
    window.TetrisifyI18n.set('zh');
    const zh = document.getElementById('ovTitle').textContent === '游戏结束' &&
      document.getElementById('ovScore').textContent.includes('得分') &&
      document.getElementById('ovBtn').textContent === '再来一局';
    window.TetrisifyI18n.set('en');
    return zh && document.getElementById('ovTitle').textContent === 'GAME OVER';
  }));

  const finalScore = await page.textContent('#score');
  await page.keyboard.press('Space');          // mashing space must NOT skip the screen
  await page.waitForTimeout(120);
  ok('a key pressed straight after game over does not restart',
    (await page.textContent('#score')) === finalScore && (await isOver()),
    'score went ' + finalScore + ' → ' + (await page.textContent('#score')));

  await page.waitForTimeout(900);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  ok('a key pressed after a moment does restart', !(await isOver()));
  ok('the score resets on restart', (await page.textContent('#score')) === '0');
  ok('the last run is remembered for the title screen', await page.evaluate(() =>
    JSON.parse(localStorage.getItem('tetrisify-last') || 'null')?.score > 0));

  section('Best score is remembered');
  ok('best score was recorded', parseInt((await page.textContent('#best')).replace(/,/g, '')) > 0,
    'best=' + await page.textContent('#best'));

  section('Pause');
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  ok('P pauses the game', await page.evaluate(() =>
    document.getElementById('ovTitle').textContent === 'PAUSED'));
  const contrast = () => page.evaluate(() => ['ovBtn', 'ovBtn2', 'ovBtn3'].map(id => {
    const e = document.getElementById(id); if (!e || !e.offsetParent) return 99;
    const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
      return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    let bg = getComputedStyle(e).backgroundColor;
    const img = getComputedStyle(e).backgroundImage;
    if (/rgba\(.*, 0\)$/.test(bg) || bg === 'transparent') bg = img.includes('gradient') ? img.match(/rgba?\([^)]*\)/)[0] : 'rgb(10,6,6)';   // ghost buttons sit on the dark overlay
    const a = lum(getComputedStyle(e).color), b = lum(bg);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }));
  const cPsy = await contrast();
  await page.evaluate(() => window.TetrisifyGame.setVisuals('soviet'));
  const cSov = await contrast();
  await page.evaluate(() => window.TetrisifyGame.setVisuals('psy'));
  ok('every pause button is readable in every theme (contrast ≥ 4.5)', [...cPsy, ...cSov].every(c => c >= 4.5),
    JSON.stringify({ cPsy, cSov }));
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  ok('P resumes the game', await page.evaluate(() =>
    !document.getElementById('overlay').classList.contains('show')));

  section('Back to the title');
  await page.keyboard.press('p');
  await page.waitForTimeout(150);
  ok('the pause screen offers "Title screen"', await page.locator('#ovBtn3').isVisible());
  await page.click('#ovBtn3');
  await page.waitForTimeout(400);
  ok('it returns to the title menu', await page.evaluate(() => {
    const t = document.getElementById('title'); return !t.classList.contains('hide') && t.classList.contains('ready'); }));
  ok('the title shows the last run', /Last run/.test(await page.textContent('#tLast')));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  ok('Enter on the title starts a new game', await page.evaluate(() =>
    document.getElementById('title').classList.contains('hide') &&
    !document.getElementById('overlay').classList.contains('show')));
  ok('the new game starts from zero', (await page.textContent('#score')) === '0');

  if (process.env.SKIP_AUDIO) console.log('\n  (audio engine section skipped: SKIP_AUDIO)');
  else {
  section('Audio engine');
  const aud = await page.evaluate(() => {
    const A = window.TetrisifyAudio;
    return A ? { s: A.state(), opts: document.querySelectorAll('#trackSelect option').length } : null;
  });
  ok('the audio engine is loaded', !!aud);
  ok('the remix dropdown is populated', aud && aud.opts >= 7, JSON.stringify(aud));
  const before = await page.evaluate(() => window.TetrisifyAudio.state());
  await page.evaluate(() => window.TetrisifyAudio.levelUp(2));
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => window.TetrisifyAudio.state());
  ok('a level-up switches to a new remix', JSON.stringify(before) !== JSON.stringify(after),
    JSON.stringify(before) + ' → ' + JSON.stringify(after));
  ok('the now-playing label updates', (await page.textContent('#musicTrack')).trim().length > 0);

  const songData = await page.evaluate(() => window.TetrisifyAudio.allSongs.map(s => ({ id: s.id,
    ok: ['A', 'B'].every(k => s.sec[k].steps === 128 && s.sec[k].chords.length === 8 &&
      s.sec[k].chords.every(c => c.length >= 1 && c.length <= 2 && c.every(x => x && x.root != null)) &&
      Object.keys(s.sec[k].ev).length > 8) })));
  ok('every song has two 8-bar sections with chords for every bar', songData.length === 11 && songData.every(s => s.ok),
    JSON.stringify(songData));
  const mix = await page.evaluate(async () => {
    const A = window.TetrisifyAudio, sel = document.getElementById('levelTrackBehavior');
    const pickMode = m => { sel.value = m; sel.dispatchEvent(new Event('change')); };
    const opts = [...sel.options].map(o => o.value).join(',');
    A.setSource('chain'); A.setSong('shuffle'); pickMode('every');
    A.gameStart();
    const seen = [], styles = [];
    for (let l = 1; l <= 5; l++){ A.levelUp(l); seen.push(A.state().song); styles.push(A.state().style); }
    const saved = localStorage.getItem('tetrisify-song');
    pickMode('off'); A.levelUp(6);
    const stayed = A.state().song === seen[4];
    A.setSong('kalinka'); pickMode('every'); A.levelUp(7); const fixed = A.state().song;
    A.setSong('shuffle'); const kept = A.state().song;
    return { opts, seen, styles, saved, stayed, fixed, kept, songOpts: [...document.querySelectorAll('#songSelect option')].map(o => o.value) };
  });
  ok('On level-up offers New track every level and Stay on this track', mix.opts === 'every,off', mix.opts);
  ok('Shuffle plays a different song every level, with Auto remix cycling styles in order',
    new Set(mix.seen).size === 5 && mix.styles.every((s, i) => !i || s !== mix.styles[i - 1]) &&
    mix.saved === 'shuffle', JSON.stringify(mix));
  ok('Stay on this track holds the shuffled song', mix.stayed, JSON.stringify(mix));
  ok('a picked song stays put across levels', mix.fixed === 'kalinka', JSON.stringify(mix));
  ok('turning Shuffle on mid-run keeps the playing song', mix.kept === 'kalinka', JSON.stringify(mix));
  ok('the song list is Shuffle then the 6 songs', mix.songOpts.length === 7 && mix.songOpts[0] === 'shuffle', JSON.stringify(mix));
  await page.evaluate(() => window.TetrisifyAudio.setSong('korobeiniki'));
  ok('the now-playing line names the song', (await page.textContent('#musicGenre')).startsWith('Korobeiniki ·'),
    await page.textContent('#musicGenre'));
  const songLevels = await page.evaluate(async () => {
    const A = window.TetrisifyAudio, out = {};
    for (const s of ['kalinka', 'darkeyes', 'volga', 'troika', 'katyusha', 'fengzhong', 'xihai', 'butterfly', 'kangding', 'meiyici'])
      for (const id of ['jazz', 'lofi', 'hyper']) out[`${s}/${id}`] = await A.renderOffline(id, 6, { song: s });
    return out;
  });
  for (const [k, v] of Object.entries(songLevels))
    ok(`"${k}" is audible and does not clip`, v.peak > 0.01 && v.peak < 1, JSON.stringify(v));

  const levels = await page.evaluate(async () => {
    const A = window.TetrisifyAudio, out = {};
    for (const id of ['jazz', 'lofi', 'neon', 'chip', 'tundra', 'hyper', 'cpop', 'kpop', 'xmas']) out[id] = await A.renderOffline(id, 6);
    for (const k of ['move', 'rot', 'lock', 'drop', 'hold', 'clear', 'tetris', 'tspin', 'level', 'start', 'intro', 'perfect', 'over', 'pause', 'ui'])
      out[k] = await A.renderOffline(k, 2.5);
    return out;
  });
  console.log('    ' + Object.entries(levels).map(([k, v]) =>
    `${k}:${v.peak.toFixed(2)}/${(20 * Math.log10(v.rms + 1e-9)).toFixed(1)}dB`).join('  '));
  for (const [k, v] of Object.entries(levels)) {
    ok(`"${k}" is audible and does not clip`, v.peak > 0.01 && v.peak < 1, JSON.stringify(v));
  }
  const styleDb = ['jazz', 'lofi', 'neon', 'chip', 'tundra', 'hyper', 'cpop', 'kpop', 'xmas'].map(id => 20 * Math.log10(levels[id].rms));
  ok('remixes are loudness-matched within 3 dB', Math.max(...styleDb) - Math.min(...styleDb) < 3,
    styleDb.map(d => d.toFixed(1)).join(', '));
  const audit = await require('./audition').run({ quick: true });
  ok('every remix and effect passes the warm/gentle listening limits (sharpness, presence, tilt, clicks, buzz)',
    audit.problems.length === 0, audit.problems.join(' | '));
  ok('no errors from the audio engine', errors.length === 0, errors.join(' | '));

  }

  section('Layout');
  const box = await page.locator('.game').boundingBox();
  ok('everything fits the window height', box.height <= 900, 'height=' + Math.round(box.height));
  ok('nothing overflows horizontally', await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth + 1));
  const sizes = [];
  for (const [w, h] of [[1920, 1080], [900, 640], [1280, 900], [2560, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(160);
    sizes.push(await page.evaluate(() => {
      const b = document.getElementById('board').getBoundingClientRect();
      const st = document.querySelector('.board-wrap').getBoundingClientRect();
      const sides = [...document.querySelectorAll('.side')].map(s => s.getBoundingClientRect());
      return { w: innerWidth, h: innerHeight, bw: b.width, bh: b.height, bcx: b.left + b.width / 2,
               stL: st.left, stR: st.right, stW: st.width, stH: st.height, stCx: st.left + st.width / 2,
               leftEdge: sides[0].right, rightEdge: sides[1].left,
               sideMax: Math.max(...sides.map(s => s.width)), sideBottom: Math.max(...sides.map(s => s.bottom)),
               sw: document.documentElement.scrollWidth };
    }));
  }
  ok('the board fills the window height at every size', sizes.every(s => s.bh >= s.h - 60),
    sizes.map(s => `${s.w}x${s.h}:${Math.round(s.bh)}`).join(' '));
  ok('the center stage spans the whole gap between the side bars', sizes.every(s =>
    s.stL - s.leftEdge < 40 && s.rightEdge - s.stR < 40 && s.stH >= s.h - 20),
    sizes.map(s => `${s.w}:${Math.round(s.leftEdge)}|${Math.round(s.stL)}-${Math.round(s.stR)}|${Math.round(s.rightEdge)}`).join(' '));
  ok('the center column is wider than either side bar', sizes.every(s => s.stW > s.sideMax && s.bw > s.sideMax * .9),
    sizes.map(s => `${Math.round(s.stW)}>${Math.round(s.sideMax)}`).join(' '));
  ok('the well sits in the middle of the stage', sizes.every(s => Math.abs(s.bcx - s.stCx) < 2));
  ok('side bars scale with the window and stay on screen', sizes[0].sideMax > sizes[1].sideMax &&
    sizes.every(s => s.sideBottom <= s.h && s.sw <= s.w + 1), JSON.stringify(sizes));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(600);
  ok('the stage flanks are drawn on a wide screen', (await inkOf(page, '#stage')) > 0.002,
    'ink=' + (await inkOf(page, '#stage')));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(160);

  // screenshot mid-game
  await page.waitForTimeout(150);
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press(['ArrowLeft','ArrowRight','ArrowUp'][i % 3]);
    await page.keyboard.press('Space');
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(200);
  await page.screenshot({ path: desktopShot });
  console.log('\n  saved ' + desktopShot);

  /* ---------------------------- phone ---------------------------- */
  const phone = await browser.newPage({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 2, isMobile: true, hasTouch: true
  });
  const perr = [];
  phone.on('pageerror', e => perr.push(String(e)));
  await phone.goto(URL);
  await phone.waitForTimeout(500);

  section('Phone layout');
  ok('no errors on a phone viewport', perr.length === 0, perr.join(' | '));
  ok('touch pad is visible', await phone.locator('.touch').isVisible());
  ok('keyboard hints are hidden', !(await phone.locator('.keys-card').isVisible()));

  const noScroll = await phone.evaluate(() =>
    document.documentElement.scrollHeight <= window.innerHeight + 2 &&
    document.documentElement.scrollWidth  <= window.innerWidth + 2);
  ok('the whole game fits on screen without scrolling', noScroll,
    await phone.evaluate(() => `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight} vs ${innerWidth}x${innerHeight}`));

  await phone.keyboard.press('Enter');      // skip the intro
  await phone.waitForTimeout(200);
  await phone.tap('#tPlay');
  await phone.waitForTimeout(500);
  for (const act of ['left', 'rotcw', 'right', 'hard', 'hard', 'hold', 'hard']) {
    await phone.tap(`.touch button[data-act="${act}"]`);
    await phone.waitForTimeout(120);
  }
  ok('touch buttons drive the game', parseInt((await phone.textContent('#score')).replace(/,/g, '')) > 0);
  ok('no errors from touch input', perr.length === 0, perr.join(' | '));

  const btn = await phone.locator('.touch button').first().boundingBox();
  ok('touch targets are big enough', btn.height >= 44 && btn.width >= 44,
    `${Math.round(btn.width)}x${Math.round(btn.height)}`);

  for (let i = 0; i < 10; i++) {
    await phone.tap('.touch button[data-act="hard"]');
    await phone.waitForTimeout(60);
  }
  await phone.waitForTimeout(200);
  await phone.screenshot({ path: phoneShot });
  console.log('  saved ' + phoneShot);

  /* ------------- line clears through the real animation loop -------------
     The page is a closed IIFE, so load an instrumented copy that exposes its
     internals. This exercises the real rAF loop, clear animation and repaint. */
  const fs = require('fs');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const hooked = html.replace(/\}\)\(\);\s*<\/script>/,
    `window.__x = { setGrid: g => { grid = g }, setPiece: p => { piece = p },
                    setState: s => { state = s }, setLines: n => { lines = n }, hardDrop, makePiece, rotateM,
                    get: () => ({ lines, score, level, clearing, grid, state, combo }) };
     })();</script>`);
  if (hooked === html) throw new Error('failed to instrument the page');
  const hookedPath = path.join(__dirname, '..', '.hooked-test.html');
  fs.writeFileSync(hookedPath, hooked);

  const lab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.close(); await phone.close();   // keep the lab's rAF loop unthrottled
  const lerr = [];
  lab.on('pageerror', e => lerr.push(String(e)));
  await lab.goto(pathToFileURL(hookedPath).href);
  await lab.waitForTimeout(300);
  await lab.keyboard.press('Enter');        // skip the intro
  await lab.waitForTimeout(200);
  await lab.click('#tPlay');
  await lab.waitForTimeout(400);

  section('Line clear animation (live rAF loop)');
  const setup = await lab.evaluate(() => {
    const COLS = 10, TOTAL = 22;
    const g = Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
    for (let y = TOTAL - 4; y < TOTAL; y++) {
      g[y] = Array(COLS).fill('J');
      g[y][9] = null;                       // open well for a vertical I
    }
    __x.setGrid(g);
    const p = __x.makePiece('I');
    p.m = __x.rotateM(p.m, 1); p.r = 1;
    p.x = 7;                                // vertical bar lands in column 9
    __x.setPiece(p);
    __x.hardDrop();
    return { clearing: !!__x.get().clearing, rows: __x.get().clearing?.rows.length };
  });
  ok('a tetris is queued for animation', setup.clearing && setup.rows === 4, JSON.stringify(setup));

  const midInk = await inkOf(lab, '#board');
  ok('the clearing rows are still painted mid-animation', midInk > 0.1, 'ink=' + midInk);
  const fxInk = await inkOf(lab, '#fx');
  ok('the effects layer lights up during a Tetris', fxInk > 0.003, 'ink=' + fxInk);

  await lab.waitForTimeout(500);            // let the real loop finish the clear
  const done = await lab.evaluate(() => __x.get());
  ok('the animation completes on its own', done.clearing === null);
  ok('the HUD shows 4 lines', await lab.textContent('#lines') === '4',
    'lines=' + await lab.textContent('#lines'));
  ok('an all-clear Tetris scores the perfect-clear bonus', done.score >= 2800, 'score=' + done.score);
  const banner = await lab.waitForFunction(() => document.getElementById('cinema').classList.contains('show') &&
    document.getElementById('cinemaTitle').textContent === 'ALL CLEAR', null, { timeout: 2000 }).then(() => true, () => false);
  ok('an ALL CLEAR cinematic plays', banner);
  await lab.waitForFunction(s => document.getElementById('score').textContent === s,
    done.score.toLocaleString('en-US'), { timeout: 3000 }).catch(() => {});
  ok('the HUD score counts up to the real score', await lab.textContent('#score') === done.score.toLocaleString('en-US'),
    await lab.textContent('#score') + ' vs ' + done.score);
  ok('the board repaints as empty after the clear',
    done.grid.every(r => r.every(c => !c)));
  ok('the grid is still 22 rows tall', done.grid.length === 22, 'height=' + done.grid.length);
  ok('play continues after the clear', done.state === 'playing');

  // a second Tetris straight after: combo + back-to-back badges, and crossing 10 lines levels up
  await lab.evaluate(() => {
    const COLS = 10, TOTAL = 22;
    const g = Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
    for (let y = TOTAL - 4; y < TOTAL; y++) { g[y] = Array(COLS).fill('L'); g[y][9] = null; }
    g[TOTAL - 5][0] = 'O';
    __x.setGrid(g); __x.setLines(18);
    const p = __x.makePiece('I'); p.m = __x.rotateM(p.m, 1); p.r = 1; p.x = 7;
    __x.setPiece(p); __x.hardDrop();
  });
  await lab.waitForTimeout(600);
  const fx2 = await lab.evaluate(() => ({
    combo: document.getElementById('combo').classList.contains('show'),
    comboN: document.getElementById('comboN').textContent,
    b2b: document.getElementById('b2b').classList.contains('show'),
    card: document.getElementById('levelCard').classList.contains('go'),
    cardName: document.getElementById('lcName').textContent,
    level: document.getElementById('level').textContent
  }));
  ok('the combo counter appears on a second clear in a row', fx2.combo && fx2.comboN === '×2', JSON.stringify(fx2));
  ok('the back-to-back badge is lit', fx2.b2b, JSON.stringify(fx2));
  ok('crossing 20 lines shows the level card with the new remix', fx2.card && fx2.level === '2' && fx2.cardName.length > 2,
    JSON.stringify(fx2));

  // 见底: dig back down to the floor after the stack had piled 8 rows high
  await lab.evaluate(() => {
    const COLS = 10, TOTAL = 22;
    const g = Array.from({ length: TOTAL }, () => Array(COLS).fill(null));
    for (let y = TOTAL - 8; y < TOTAL - 1; y++) { g[y] = Array(COLS).fill('S'); g[y][0] = g[y][9] = null; }
    g[TOTAL - 1] = Array(COLS).fill('Z'); g[TOTAL - 1][9] = null;
    __x.setGrid(g);
    const p = __x.makePiece('I'); p.m = __x.rotateM(p.m, 1); p.r = 1; p.x = 7;
    __x.setPiece(p); __x.hardDrop();
  });
  const floor = await lab.waitForFunction(() => document.getElementById('toast').textContent === 'BACK TO THE BOTTOM',
    null, { timeout: 2500 }).then(() => true, () => false);
  ok('clearing the floor row after a tall stack calls out 见底', floor);
  ok('no errors during the clear animation', lerr.length === 0, lerr.join(' | '));

  await browser.close();
  fs.unlinkSync(hookedPath);
  console.log(`\n\x1b[1m${pass} passed, ${fail} failed\x1b[0m\n`);
  process.exit(fail ? 1 : 0);
})();
