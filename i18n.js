/* Tetris-ify — UI language (English / 简体中文).
   Static markup uses data-i18n / data-i18n-aria / data-i18n-title; scripts call t(key, vars). */
(() => {
'use strict';

const EN = {
  'hold': 'Hold', 'next': 'Next', 'controls': 'Controls',
  'k.move': 'Move', 'k.soft': 'Soft drop', 'k.rotate': 'Rotate', 'k.rotback': 'Rotate back',
  'k.hard': 'Hard drop', 'k.hold': 'Hold', 'k.pause': 'Pause', 'k.music': 'Music · next remix',
  'btn.pause': 'PAUSE', 'btn.sound': 'SOUND', 'btn.muted': 'MUTED',
  'touch.soft': 'SOFT', 'touch.drop': 'DROP', 'touch.hold': 'HOLD',
  'combo': 'Combo',
  'stat.score': 'Score', 'stat.best': 'Best', 'stat.lines': 'Lines', 'stat.level': 'Level',
  'remix': 'Remix', 'remix.player': 'Remix player', 'remix.chainAria': 'Remix chain',
  'remix.prev': 'Previous remix', 'remix.next': 'Next remix',
  'music.turnOff': 'Turn music off', 'music.turnOn': 'Turn music on',
  'soundtrack': 'Soundtrack', 'soundtrack.choose': 'Choose the soundtrack',
  'song': 'Song', 'song.choose': 'Choose the song', 'song.oneTip': 'Play this song',
  'record': 'Record', 'record.choose': 'Choose the record',
  'song.shuffle': 'Shuffle — a new song each level', 'song.shuffleChip': 'Shuffle', 'song.shuffleTip': 'A different song every level',
  'remixStyle': 'Remix style',
  'onLevelUp': 'On level-up',
  'lvl.every': 'New track every level', 'lvl.off': 'Stay on this track',
  'vol.music': 'Music', 'vol.fx': 'Effects', 'vol.musicAria': 'Music volume', 'vol.fxAria': 'Sound effects volume',
  'music.hint': "Pick a song and a remix style — every level can Tetris-ify it into something new. Your moves play in the song's key.",
  'sel.chain': 'Remix chain', 'sel.auto': 'Auto — a new remix each level', 'sel.lock': 'Lock one remix',
  'sel.quiet': 'Quiet', 'sel.off': 'Music off (effects only)',
  'pill.play': 'Play {name}', 'music.off': 'Music off',
  'st.fxOnly': 'Effects only', 'st.paused': 'Paused', 'st.title': 'Title theme',
  'st.chain': 'Level {level} · remix {i}/{n}', 'st.shuffle': 'Level {level} · shuffle', 'st.locked': 'Locked',

  'ov.text': 'Stack the blocks. Remix the classics. Every level Tetris-ifies a timeless melody into a new style.',
  'ov.play': 'Play', 'ov.restart': 'Restart', 'ov.title': 'Title screen',
  'ov.paused': 'PAUSED', 'ov.take': 'Take your time.', 'ov.resume': 'Resume',
  'ov.over': 'GAME OVER', 'ov.newBest': 'A new personal best. Nicely done.',
  'ov.niceRun': 'Nice run — the stack won this time.', 'ov.again': 'Play again',
  'ov.scoreLine': 'Score <b>{score}</b> · Lines <b>{lines}</b> · Level <b>{level}</b><br>Best <b>{best}</b>',

  'lc.level': 'LEVEL {n}', 'lc.genre': '{genre} remix', 'lc.up': 'Level up', 'lc.faster': 'Faster now',
  'clr.1': 'SINGLE', 'clr.2': 'DOUBLE', 'clr.3': 'TRIPLE', 'clr.4': 'TETRIS',
  'tspin': 'T-SPIN', 'tspinMini': 'T-SPIN MINI', 'perfect': 'ALL CLEAR', 'perfect.kick': 'PERFECT', 'floor': 'BACK TO THE BOTTOM',

  't.dialog': 'Tetris-ify title screen', 't.brand': 'Original game & music', 't.presents': 'SONG Labs presents',
  't.sub': 'Stack the blocks. Remix the classic.', 't.play': 'PLAY', 't.chooseRemix': 'Choose a remix',
  't.best': 'Best', 't.settings': 'Settings', 't.lastRun': 'Last run <b>{score}</b> · L{level} · {lines} lines',
  't.auto': 'Auto remix', 't.everyLevel': 'EVERY LEVEL', 't.autoTip': 'A new remix every level', 't.oneTip': 'Play only this remix',
  'set.lang': 'Language', 'set.visuals': 'Visuals', 'set.psy': 'Psychedelic', 'set.soviet': 'Soviet retro', 'set.classic': 'Classic',
  'set.fx': 'Visual effects', 'set.full': 'Full', 'set.subtle': 'Subtle', 'set.off': 'Off', 'set.wild': 'Wild',
  'set.shake': 'Screen shake', 'on': 'On', 'off': 'Off',
  'set.sens': 'Move sensitivity', 'sens.gentle': 'Gentle', 'sens.normal': 'Normal', 'sens.quick': 'Quick', 'sens.pro': 'Pro',
  'f.play': 'Play', 'f.remix': 'Remix', 'f.music': 'Music', 'f.full': 'Fullscreen',
  'f.spin': 'Spin', 'f.reel': 'Reel', 'f.juke': 'Jukebox',
  'juke.title': 'Jukebox', 'juke.play': 'Preview', 'juke.stop': 'Stop', 'juke.aria': 'Preview this song and style',
  'juke.hint': 'Spin the reels, then preview the pair'
};

const ZH = {
  'hold': '暂存', 'next': '下一个', 'controls': '操作',
  'k.move': '移动', 'k.soft': '软降', 'k.rotate': '旋转', 'k.rotback': '反向旋转',
  'k.hard': '硬降', 'k.hold': '暂存', 'k.pause': '暂停', 'k.music': '音乐 · 下一首',
  'btn.pause': '暂停', 'btn.sound': '声音', 'btn.muted': '静音',
  'touch.soft': '软降', 'touch.drop': '硬降', 'touch.hold': '暂存',
  'combo': '连击',
  'stat.score': '得分', 'stat.best': '最高', 'stat.lines': '行数', 'stat.level': '等级',
  'remix': '混音', 'remix.player': '混音播放器', 'remix.chainAria': '混音串烧',
  'remix.prev': '上一首', 'remix.next': '下一首',
  'music.turnOff': '关闭音乐', 'music.turnOn': '打开音乐',
  'soundtrack': '配乐', 'soundtrack.choose': '选择配乐',
  'song': '歌曲', 'song.choose': '选择歌曲', 'song.oneTip': '播放这首歌',
  'record': '唱片', 'record.choose': '选择唱片',
  'song.shuffle': '随机 — 每关换一首歌', 'song.shuffleChip': '随机播放', 'song.shuffleTip': '每关随机换一首歌',
  'remixStyle': '混音风格',
  'onLevelUp': '升级时',
  'lvl.every': '每关换曲', 'lvl.off': '保持当前曲目',
  'vol.music': '音乐', 'vol.fx': '音效', 'vol.musicAria': '音乐音量', 'vol.fxAria': '音效音量',
  'music.hint': '选一首歌、一种混音风格——每升一关都能换出新花样。你的每个操作都落在歌曲的调上。',
  'sel.chain': '混音串烧', 'sel.auto': '自动 — 每关一首新混音', 'sel.lock': '锁定一首',
  'sel.quiet': '安静', 'sel.off': '关闭音乐（仅音效）',
  'pill.play': '播放 {name}', 'music.off': '音乐已关',
  'st.fxOnly': '仅音效', 'st.paused': '已暂停', 'st.title': '标题曲',
  'st.chain': '第 {level} 关 · 混音 {i}/{n}', 'st.shuffle': '第 {level} 关 · 随机', 'st.locked': '已锁定',

  'ov.text': '堆叠方块，重混经典。每升一关，经典旋律就换一种新风格。',
  'ov.play': '开始', 'ov.restart': '重新开始', 'ov.title': '标题画面',
  'ov.paused': '已暂停', 'ov.take': '慢慢来。', 'ov.resume': '继续',
  'ov.over': '游戏结束', 'ov.newBest': '刷新个人最高分，漂亮！',
  'ov.niceRun': '打得不错——这次方块赢了。', 'ov.again': '再来一局',
  'ov.scoreLine': '得分 <b>{score}</b> · 行数 <b>{lines}</b> · 等级 <b>{level}</b><br>最高 <b>{best}</b>',

  'lc.level': '第 {n} 关', 'lc.genre': '{genre}混音', 'lc.up': '升级', 'lc.faster': '速度提升',
  'clr.1': '单消', 'clr.2': '双消', 'clr.3': '三消', 'clr.4': '四消',
  'tspin': 'T-SPIN', 'tspinMini': 'T-SPIN 迷你', 'perfect': '全清', 'perfect.kick': '完美', 'floor': '见底！',

  't.dialog': 'Tetris-ify 标题画面', 't.brand': '原创游戏与音乐', 't.presents': 'SONG Labs 出品',
  't.sub': '堆叠方块，重混经典。', 't.play': '开始', 't.chooseRemix': '选择混音',
  't.best': '最高分', 't.settings': '设置', 't.lastRun': '上一局 <b>{score}</b> · 第 {level} 关 · {lines} 行',
  't.auto': '自动混音', 't.everyLevel': '每关切换', 't.autoTip': '每关换一首新混音', 't.oneTip': '只播放这首',
  'set.lang': '语言', 'set.visuals': '视觉', 'set.psy': '迷幻', 'set.soviet': '苏联复古', 'set.classic': '经典',
  'set.fx': '视觉特效', 'set.full': '完整', 'set.subtle': '柔和', 'set.off': '关闭', 'set.wild': '狂野',
  'set.shake': '屏幕震动', 'on': '开', 'off': '关',
  'set.sens': '移动灵敏度', 'sens.gentle': '柔和', 'sens.normal': '标准', 'sens.quick': '灵敏', 'sens.pro': '职业',
  'f.play': '开始', 'f.remix': '混音', 'f.music': '音乐', 'f.full': '全屏',
  'f.spin': '转动', 'f.reel': '转盘', 'f.juke': '点唱机',
  'juke.title': '点唱机', 'juke.play': '试听', 'juke.stop': '停止', 'juke.aria': '试听这首歌和混音风格',
  'juke.hint': '转动转盘，再试听这一组搭配'
};

// remix names, genres and tags; English comes from the style itself
const ZH_STYLES = {
  jazz:   ['阿尔巴特咖啡馆', '深夜爵士', '爵士'],
  lofi:   ['乡间小屋 Lo-Fi', 'Lo-fi 嘻哈', 'LO-FI'],
  neon:   ['霓虹莫斯科', 'Chillwave 氛围合成', '放松'],
  chip:   ["卡带 '89", '柔和芯片音乐', '8-BIT'],
  tundra: ['冻原钟声', '氛围音乐', '宁静'],
  hyper:  ['夜行列车', 'Liquid 鼓打贝斯', '液态'],
  cpop:   ['月下上海', '华语抒情', '华语'],
  kpop:   ['首尔星光', 'K-pop 合成流行', '韩流'],
  xmas:   ['雪花水晶球', '圣诞', '圣诞']
};

const ZH_SONGS = {
  korobeiniki: '货郎', kalinka: '卡林卡', darkeyes: '黑眼睛', volga: '伏尔加船夫曲',   troika: '三套车', katyusha: '喀秋莎',
  fengzhong: '风中的承诺', xihai: '西海情歌', butterfly: '梁祝', kangding: '康定情歌', meiyici: '每一次'
};
const ZH_RECORDS = { russian: '俄罗斯民歌', chinese: '中国旋律' };

const DICT = { en: EN, zh: ZH };
const LS_KEY = 'tetrisify-lang';
let lang = 'en';
try { if (localStorage.getItem(LS_KEY) === 'zh') lang = 'zh'; } catch (e){}
const subs = [];

function t(key, vars){
  let s = DICT[lang][key];
  if (s == null) s = EN[key];
  if (s == null) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}
function style(s){
  const z = lang === 'zh' && ZH_STYLES[s.id];
  return z ? { name: z[0], genre: z[1], tag: z[2] } : { name: s.name, genre: s.genre, tag: s.tag };
}
function song(s){
  return (lang === 'zh' && ZH_SONGS[s.id]) || s.name;
}
// the small print under a song: its original title, or the English one when that is already the headline
function songSub(s){
  return song(s) === s.ru ? s.name : s.ru;
}
function record(r){
  return (lang === 'zh' && ZH_RECORDS[r.id]) || r.name;
}
function apply(){
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  if (document.documentElement) document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of document.querySelectorAll('[data-lang]')) el.classList.toggle('on', el.dataset.lang === lang);
}
function set(l){
  if (l !== 'en' && l !== 'zh' || l === lang) return;
  lang = l;
  try { localStorage.setItem(LS_KEY, l); } catch (e){}
  apply();
  for (const fn of subs) try { fn(lang); } catch (e){ console.error(e); }
}

window.TetrisifyI18n = { get lang(){ return lang; }, t, style, song, songSub, record, set, apply, onChange(fn){ subs.push(fn); } };
apply();
})();
