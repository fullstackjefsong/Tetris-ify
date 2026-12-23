/* Tetris-ify audio — everything is synthesized at runtime with the Web Audio API.
   No samples, no network. Songs come on records: Russian Folk Songs (public-domain
   classics such as Korobeiniki and Katyusha) and Chinese Melodies; any song plays in any
   remix style, and every level can Tetris-ify the tune into a new style. Sound effects
   are tuned to the chord that is playing, so your moves land in key with the music. */
(() => {
'use strict';

/* ============================ the song ============================ */
const PC = { C:0, 'C#':1, D:2, 'D#':3, E:4, F:5, 'F#':6, G:7, 'G#':8, A:9, 'A#':10, B:11 };
const midi = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC[m[1]] + (+m[2] + 1) * 12; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// [note, length in 16th notes]; null = rest. 8 bars each.
const A_MEL = [
  ['E5',4],['B4',2],['C5',2],['D5',4],['C5',2],['B4',2],
  ['A4',4],['A4',2],['C5',2],['E5',4],['D5',2],['C5',2],
  ['B4',6],['C5',2],['D5',4],['E5',4],
  ['C5',4],['A4',4],['A4',4],[null,4],
  [null,2],['D5',4],['F5',2],['A5',4],['G5',2],['F5',2],
  ['E5',6],['C5',2],['E5',4],['D5',2],['C5',2],
  ['B4',4],['B4',2],['C5',2],['D5',4],['E5',4],
  ['C5',4],['A4',4],['A4',4],[null,4]
];
const B_MEL = [
  ['E5',8],['C5',8], ['D5',8],['B4',8], ['C5',8],['A4',8], ['G#4',8],['B4',8],
  ['E5',8],['C5',8], ['D5',8],['B4',8], ['C5',4],['E5',4],['A5',8], ['G#5',16]
];
const A_CH = ['Am/E','Am','E/G#','Am','Dm','C','E','Am'];
const B_CH = ['Am','E','Am','E','Am','E','Am','E'];

/* More public-domain Russian classics. Every song is set in A minor with two 8-bar
   sections, so every remix style and the in-key sound effects fit any song.
   A chord entry like 'E Am' changes chord halfway through the bar. */
const KALINKA = {   // Ivan Larionov, 1860: the fast chorus, then the slow "под сосною" verse
  A: [[
    ['D5',4],['B4',2],['C5',2],['D5',4],['B4',2],['C5',2],
    ['D5',4],['C5',2],['B4',2],['A4',4],['E5',4],
    ['D5',3],['C5',1],['B4',2],['C5',2],['D5',4],['B4',2],['C5',2],
    ['D5',4],['C5',2],['B4',2],['A4',4],['E5',4],
    ['D5',4],['B4',2],['C5',2],['D5',4],['B4',2],['C5',2],
    ['D5',4],['C5',2],['B4',2],['A4',4],['E5',4],
    ['D5',3],['C5',1],['B4',2],['C5',2],['D5',4],['B4',2],['C5',2],
    ['D5',4],['C5',2],['B4',2],['A4',4],['E5',4]
  ], ['E','E Am','Dm E','E Am','E','E Am','Dm E','E Am']],
  B: [[
    ['A5',8],['G5',8],
    ['E5',2],['G5',2],['F5',2],['E5',1],['C5',1],['C5',4],['G4',4],
    ['E5',2],['G5',2],['F5',2],['E5',1],['D5',1],['C5',4],['G4',4],
    ['G4',4],['A4',2],['B4',2],['D5',2],['C5',2],['B4',2],['A4',2],
    ['G4',4],['G5',4],['G5',8],
    ['E5',2],['G5',2],['F5',2],['E5',1],['C5',1],['C5',4],['G4',4],
    ['G4',4],['A4',2],['B4',2],['D5',2],['C5',2],['B4',2],['A4',2],
    ['G4',4],['G5',4],['E5',8]
  ], ['Am G','C','G C','G','G','C','G','G E']]
};
const DARK_EYES = {   // Очи чёрные (Florian Hermann, 1884), in the 4/4 gypsy-jazz feel
  A: [[
    ['F4',3],['E4',1],['E4',4],[null,4],['D#4',2],['E4',2],
    ['F4',3],['E4',1],['E4',4],[null,4],['E4',2],['A4',2],
    ['A4',3],['G#4',1],['A4',4],[null,4],['B4',2],['C5',2],
    ['B4',3],['A4',1],['A4',4],[null,4],['C5',2],['D5',2],
    ['C5',3],['B4',1],['B4',4],[null,4],['B4',2],['C5',2],
    ['B4',3],['A4',1],['A4',4],[null,4],['D#4',2],['E4',2],
    ['F4',3],['E4',1],['E4',4],[null,4],['B3',2],['E4',2],
    ['D4',3],['C#4',1],['C4',8],['D#4',2],['E4',2]
  ], ['E','Am','E','Am','Dm','Am','E','Am']],
  B: [[
    ['F4',3],['E4',1],['E4',4],[null,4],['D#4',2],['E4',2],
    ['F4',3],['E4',1],['E4',4],[null,4],['E4',2],['A4',2],
    ['A4',3],['G#4',1],['A4',4],[null,4],['B4',2],['C5',2],
    ['B4',3],['A4',1],['A4',4],[null,4],['C5',2],['D5',2],
    ['C5',3],['B4',1],['B4',4],[null,4],['B4',2],['C5',2],
    ['B4',3],['A4',1],['A4',4],[null,4],['D#4',2],['E4',2],
    ['F4',3],['E4',1],['E4',4],[null,4],['B4',2],['C5',1],['C5',1],
    ['B4',3],['A4',1],['A4',12]
  ], ['E','Am','E','Am','Dm','Am','E','Am']]
};
const VOLGA = {   // Эй, ухнем! (Balakirev's collection, 1866)
  A: [[
    ['C5',2],['A4',2],['D5',4],['A4',8],
    ['C5',2],['A4',2],['D5',4],['A4',8],
    ['C5',4],['F5',4],['E5',2],['F5',1],['E5',1],['D5',4],
    ['C5',2],['A4',2],['D5',4],['A4',8],
    ['C5',2],['A4',2],['D5',4],['A4',8],
    ['C5',2],['A4',2],['D5',4],['A4',8],
    ['C5',4],['F5',4],['E5',2],['F5',1],['E5',1],['D5',4],
    ['C5',2],['A4',2],['D5',4],['A4',8]
  ], ['Am','Am G','Dm Am','Am','Am','Am G','Dm Am','Am']],
  B: [[
    ['C5',6],['C5',2],['C5',2],['A#4',2],['A4',2],['G4',2],
    ['F4',4],['C5',4],['A4',8],
    ['C5',6],['C5',2],['C5',2],['A#4',2],['A4',2],['G4',2],
    ['F4',4],['C5',4],['A4',8],
    ['D5',4],['D5',2],['D5',2],['A4',4],['A4',4],
    ['F5',4],['E5',2],['D5',2],['C5',4],['A4',4],
    ['D5',4],['F5',4],['E5',2],['F5',1],['E5',1],['D5',4],
    ['C5',2],['A4',2],['D5',4],['A4',8]
  ], ['F C','Dm F','F C','Dm Am','Dm','F Am','Dm E','Am']]
};
/* Вот мчится тройка почтовая (三套车), folk song c. 1901, as notated on a-pesni.org.
   The "Вот" / "Ям-" pickups sit at the end of the bar before. A: verse, both phrases;
   B: the repeated «Ямщик…» phrase with its 1st and 2nd endings. */
const TROIKA_YAM = [
  ['A4',6],['B4',2],['C5',2],['B4',2],['A4',2],['G4',2],
  ['D4',6],['F4',2],['A4',4],['B4',2],['A4',2],
  ['E4',6],['F4',2],['E4',2],['D4',2],['C4',2],['B3',2]
];
const TROIKA = {
  A: [[
    ['A4',6],['A4',2],['A4',2],['A4',2],['G#4',2],['A4',2],
    ['B4',6],['G#4',2],['E4',4],[null,2],['E4',2],
    ['C5',4],['A4',4],['C4',2],['C4',2],['D4',2],['D4',2],
    ['E4',12],[null,2],['E4',2],
    ...TROIKA_YAM,
    ['A3',8],[null,6],['E4',2]
  ], ['Am','E','Am Dm','E','Am','Dm','Am E','Am E']],
  B: [[
    ...TROIKA_YAM,
    ['A3',8],[null,6],['E4',2],
    ...TROIKA_YAM,
    ['A3',12],[null,2],['E4',2]
  ], ['Am','Dm','Am E','Am E','Am','Dm','Am E','Am']]
};
/* Катюша (喀秋莎), 1938, from the CC0 score on Wikimedia Commons (Katyusha_basic_sheet_music.png).
   A: both phrases; B: the second phrase twice, as each verse repeats it. */
const KAT_P2 = [
  ['E5',4],['A5',4],['G5',4],['A5',2],['G5',2],
  ['F5',2],['F5',2],['E5',2],['D5',2],['E5',4],['A4',4],
  ['F5',6],['D5',2],['E5',6],['C5',2],
  ['B4',2],['E4',2],['C5',2],['B4',2],['A4',8]
];
const KAT_P2_CH = ['Am C','Dm Am','Dm Am','E Am'];
const KATYUSHA = {
  A: [[
    ['A4',6],['B4',2],['C5',6],['A4',2],
    ['C5',2],['C5',2],['B4',2],['A4',2],['B4',4],['E4',4],
    ['B4',6],['C5',2],['D5',6],['B4',2],
    ['D5',2],['D5',2],['C5',2],['B4',2],['A4',8],
    ...KAT_P2
  ], ['Am','Am E','E','E Am', ...KAT_P2_CH]],
  B: [[...KAT_P2, ...KAT_P2], [...KAT_P2_CH, ...KAT_P2_CH]]
};

/* The Chinese Melodies record (melody rights held by SONG Labs). The pentatonic tunes are
   moved so their la (羽) or sol (徵) sits on the A-minor / C-major palette every remix uses. */
// 康定情歌, from the zh.wikipedia score (2/4 in F, la on D), up a fifth so la = A
const KD_1 = [['E5',2],['G5',2],['A5',2],['A5',1],['G5',1],['A5',3],['E5',1],['D5',4],
              ['E5',2],['G5',2],['A5',2],['A5',1],['G5',1],['A5',2],['E5',6]];
const KD_2 = [['E5',2],['G5',2],['A5',2],['A5',1],['G5',1],['A5',2],['E5',2],['D5',4],
              ['G5',2],['E5',2],['D5',1],['E5',1],['D5',1],['C5',1],['D5',2],['A4',6]];
const KD_MOON = [['A4',2],['D5',6],['G5',2],['E5',6],['D5',1],['C5',1],['A4',6]];   // 月亮弯弯
const KD_CITY = [['G5',2],['E5',2],['D5',1],['E5',1],['D5',1],['C5',1],['D5',2]];   // 康定溜溜的城哟
const KANGDING = {
  A: [[...KD_1, ...KD_2, ...KD_MOON, ...KD_CITY, ['A4',14], ...KD_CITY, ['A4',6]],
      ['Am G','Am','Am G','C Am','Dm C','Am C','Am','C Am']],
  B: [[...KD_2, ...KD_MOON, ...KD_CITY, ['A4',6], ...KD_MOON, ...KD_CITY, ['A4',22]],
      ['Am G','C Am','Dm C','Am C','Am Dm','C Am','C Am','Am']]
};
// 梁祝 love theme (He Zhanhao & Chen Gang), from the violin part of the 化蝶 jianpu (1=G, here 1=C, sol mode).
// One unbroken line in one register: A is the theme to its rising run, B lands the run on 5 and restates it.
const LZ = [
  ['E4',4],['G4',3],['A4',1],['C5',3],['D5',1],['A4',1],['C5',1],['G4',2],
  ['G5',3],['C5',1],['A4',1],['G4',1],['E4',1],['G4',1],['D4',8],
  ['D5',2],['D5',1],['E5',1],['B4',2],['A4',2],['G4',3],['A4',1],['C5',2],['D5',2],
  ['E5',2],['C5',2],['A4',1],['G4',1],['A4',1],['C5',1],['G4',8],
  ['E5',3],['G5',1],['B4',2],['D5',2],['A4',1],['C5',1],['G4',2],['G4',4],
  ['E5',1],['G5',1],['E5',2],['G4',1],['A4',1],['B4',1],['D5',1],['A4',6],['G4',1],['A4',1],
  ['C5',3],['D5',1],['G5',2],['E5',2],['D5',2],['E5',1],['D5',1],['C5',2],['A4',1],['G4',1]
];
const LZ_RUN = [['E4',4],['C5',4],['A4',1],['C5',1],['A4',1],['G4',1],['E4',1],['G4',1],['A4',1],['C5',1]];
const BUTTERFLY = {
  through: true,
  A: [[...LZ, ...LZ_RUN], ['C Am','C G','G C','Am C','Em C','C Am','C G','C Am']],
  B: [[['G4',12],[null,4], ...LZ], ['C','C Am','C G','G C','Am C','Em C','C Am','C']]
};
// 西海情歌 (Dao Lang, 2006), from the 孙世彦 jianpu (1=bA, la mode), moved so la = A.
// A: the 自你离开以后 verse (its first and last phrases); B: the 还记得你答应过我 chorus and its ending.
const XIHAI = {
  A: [[
    [null,6],['E4',2],['G4',2],['A4',2],['C5',2],['A4',2],
    ['D5',14],['C5',2],
    [null,2],['C5',2],['D5',2],['E5',2],['E5',2],['D5',2],['D5',2],['C5',1],['A4',1],
    ['A4',2],['A4',14],
    [null,6],['E4',2],['G4',4],['A4',2],['C5',2],
    ['D5',4],['D5',4],['D5',4],['D5',2],['C5',2],
    [null,2],['D5',2],['D5',2],['E5',2],['E5',2],['D5',2],['D5',2],['C5',2],
    ['A4',16]
  ], ['Am','Dm','G Am','Am','C Am','Dm','G','Am']],
  B: [[
    [null,6],['C5',2],['C5',4],['D5',2],['E5',2],
    ['G5',2],['G5',2],['G5',2],['E5',2],['G5',2],['G5',1],['A5',1],['A5',2],['G5',2],
    ['A5',2],['A5',2],['A5',2],['G5',2],['E5',4],['G5',2],['A5',2],
    ['C6',2],['C6',2],['C6',2],['C6',2],['C6',2],['A5',2],['A5',2],['C6',2],
    ['A5',2],['A5',2],['A5',2],['G5',2],['E5',4],['G5',2],['E5',2],
    ['D5',2],['D5',2],['D5',2],['C5',2],['A4',4],['C5',2],['D5',2],
    ['D5',4],['D5',2],['E5',2],['D5',4],['C5',2],['A4',2],
    ['A4',16]
  ], ['C','C G','Am','F','Am C','Dm','G Am','Am']]
};
// 风中的承诺 (Li Yijun; music Koji Makaino), from the 岭南印象 jianpu transcribed from her recording (1=G, here 1=C).
// A: the 昨夜的雨 verse and the 漫漫长路 pre-chorus; B: the 曾经在雨中 chorus to 还是空.
const FENG = {
  A: [[
    ['C4',4],['C4',2],['D4',1],['E4',5],[null,1],['G4',1],['A4',1],['C5',1],
    ['B4',2],['B4',2],['B4',2],['G4',1],['E4',9],
    ['D4',4],['D4',2],['E4',1],['F4',5],[null,1],['A4',1],['C5',1],['E5',1],
    ['D5',2],['D5',2],['D5',2],['B4',2],['G4',8],
    ['A4',1],['A4',1],['G4',1],['A4',3],['G4',1],['A4',1],['B4',2],['A4',1],['B4',5],
    [null,2],['D5',1],['D5',1],['D5',2],['B4',2],['C5',2],['D5',1],['E5',5],
    [null,2],['D5',1],['D5',1],['D5',1],['D5',1],['C5',1],['E5',5],['B4',1],['A4',1],['G4',1],['A4',9],
    [null,4],['G4',1],['A4',1],['C5',1],['D5',1]
  ], ['C','Em','F','G','F G','G C','Dm Am','Am G']],
  B: [[
    ['E5',4],['E5',2],['D5',1],['E5',5],['E5',1],['D5',1],['C5',1],['D5',1],
    ['C5',2],['A4',1],['A4',5],[null,4],['G4',1],['A4',1],['C5',1],['D5',1],
    ['E5',4],['E5',2],['D5',1],['E5',5],['E5',2],['G5',1],['A5',1],
    ['G5',2],['E5',1],['E5',9],[null,2],['E5',1],['E5',1],
    ['D5',2],['D5',2],['D5',2],['C5',2],['D5',2],['C5',1],['A4',3],['E5',1],['E5',1],
    ['F5',2],['E5',2],['D5',2],['C5',2],['D5',2],['E5',1],['E5',3],['E5',1],['E5',1],
    ['D5',2],['D5',2],['D5',2],['C5',2],['D5',3],['C5',1],[null,2],['A4',1],['C5',1],
    ['C5',12],[null,4]
  ], ['C','Am','C','Em','Dm F','F C','G','C']]
};

// 每一次 (Lei Lei, 1990, from the TV series 渴望), from the erhu jianpu (1=bB, sol mode), here 1=C.
// A: the opening verse (bars 1-8); B: the "5. 5 5 6" chorus to its first cadence on low 5 (bars 9-16).
const MYC_V = [['D5',2],['D5',2],['D5',2],['A5',2],['G5',6],['E5',2], ['D5',3],['C5',1],['D5',2],['E5',2],['G4',8]];
const MYC_C = [['G5',3],['G5',1],['G5',2],['A5',2],['G5',6],['E5',2], ['A5',3],['A5',1],['G5',2],['D5',2],['E5',8]];
const MEIYICI = {
  A: [[
    ...MYC_V,
    ['E4',4],['G4',4],['A4',2],['G4',1],['A4',1],['C5',3],['C5',1],
    ['A4',3],['C5',1],['A4',2],['E5',2],['D5',8],
    ...MYC_V,
    ['E4',4],['G4',4],['A4',2],['G4',1],['A4',1],['C5',4],
    ['D5',1],['D5',2],['D5',1],['C5',2],['A4',2],['G4',8]
  ], ['Dm C','Dm G','Em Am','Am Dm','Dm C','Dm G','C Am','Dm G']],
  B: [[
    ...MYC_C,
    ['G5',3],['G5',1],['D5',2],['C5',1],['B4',1],['A4',6],['C5',2],
    ['G4',1],['G4',2],['E4',1],['A4',2],['C5',2],['D5',8],
    ...MYC_C,
    ['G5',3],['G5',1],['D5',2],['G4',1],['A4',1],['C5',6],['A4',1],['C5',1],
    ['D5',1],['D5',3],['C5',2],['A4',2],['G4',8]
  ], ['C','Am Em','G Am','C G','C','Am Em','G C','Dm C']],
  through: true
};

const CHORDS = {
  Am:{ root:9, tri:[0,3,7], ext:[0,3,7,10,14] },
  E: { root:4, tri:[0,4,7], ext:[0,4,7,10] },
  Em:{ root:4, tri:[0,3,7], ext:[0,3,7,10,14] },
  Dm:{ root:2, tri:[0,3,7], ext:[0,3,7,10,14] },
  C: { root:0, tri:[0,4,7], ext:[0,4,7,11,14] },
  G: { root:7, tri:[0,4,7], ext:[0,4,7,10,14] },
  F: { root:5, tri:[0,4,7], ext:[0,4,7,11,14] },
  B7:{ root:11, tri:[0,4,7], ext:[0,4,7,10] }
};
const parseChord = s => { const [n, b] = s.split('/'); return { ...CHORDS[n], name:s, bass: b ? PC[b] : CHORDS[n].root }; };
function section(mel, chords){
  const ev = {}; let s = 0;
  for (const [n, len] of mel){ if (n) ev[s] = { m: midi(n), len }; s += len; }
  return { ev, steps: s, chords: chords.map(c => c.split(' ').map(parseChord)) };
}
// through: the tune keeps playing in the form's groove-only breather, for melodies that shouldn't break
const song = (id, name, ru, year, d, record = 'russian') => ({ id, name, ru, year, record, through: !!d.through, sec: { A: section(...d.A), B: section(...d.B) } });
const SONGS = [
  song('korobeiniki', 'Korobeiniki', 'Коробейники', 1861, { A: [A_MEL, A_CH], B: [B_MEL, B_CH] }),
  song('kalinka', 'Kalinka', 'Калинка', 1860, KALINKA),
  song('darkeyes', 'Dark Eyes', 'Очи чёрные', 1884, DARK_EYES),
  song('volga', 'Volga Boatmen', 'Эй, ухнем!', 1866, VOLGA),
  song('troika', 'Troika', 'Вот мчится тройка', 1901, TROIKA),
  song('katyusha', 'Katyusha', 'Катюша', 1938, KATYUSHA),
  song('fengzhong', 'Promise in the Wind', '风中的承诺', 1990, FENG, 'chinese'),
  song('xihai', 'Love Song of the West Sea', '西海情歌', 2006, XIHAI, 'chinese'),
  song('butterfly', 'Butterfly Lovers', '梁祝', 1959, BUTTERFLY, 'chinese'),
  song('kangding', 'Kangding Love Song', '康定情歌', 1946, KANGDING, 'chinese'),
  song('meiyici', 'Every Time', '每一次', 1990, MEIYICI, 'chinese')
];
// a record is a set of songs the jukebox, the song picker and Shuffle draw from
const RECORDS = [
  { id: 'russian', name: 'Russian Folk Songs', ru: 'Русские народные песни', colors: ['#c8102e', '#f2c14e'] },
  { id: 'chinese', name: 'Chinese Melodies', ru: '中国旋律', colors: ['#e11d48', '#fbbf24'] }
].map(r => ({ ...r, songs: SONGS.filter(s => s.record === r.id) }));
// mel: melody plays, harm: add a harmony line, e: energy (1 = light, 2 = full groove)
const FORM = [
  { s:'A', mel:1, harm:0, e:1 },
  { s:'A', mel:1, harm:1, e:2 },
  { s:'B', mel:1, harm:0, e:2 },
  { s:'A', mel:0, harm:0, e:1 },     // breather: groove only, no tune
  { s:'B', mel:1, harm:1, e:2 },
  { s:'A', mel:1, harm:0, e:2 }
];
const SEC_STEPS = 128, FORM_STEPS = FORM.length * SEC_STEPS;

const rootIn = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;
const voicing = (ch, lo, ivs) => { const r = rootIn(ch.root, lo); return ivs.map(i => r + i); };
const bassOf = (ch, lo) => rootIn(ch.bass, lo);
// highest chord tone a 3rd–6th below the melody: always consonant
function harmonyBelow(m, ch){
  for (let x = m - 3; x >= m - 9; x--){
    const pc = ((x % 12) + 12) % 12;
    if (ch.tri.some(i => (ch.root + i) % 12 === pc)) return x;
  }
  return m - 5;
}

/* ============================ the remixes ============================ */
function jazzStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  // vibraphone lead: soft mallet, long natural ring on held notes
  const vibes = (m, len, vel, pan) => V.bell(b, t, m, len * sd, vel, { decay:Math.min(2.4, .6 + len * sd * 1.4), ratio:4, index:.45, pan, send:.35 });
  if (ev) vibes(ev.m, ev.len, .3, .12);
  if (harm != null) vibes(harm, ev.len, .12, -.2);
  if (!form.mel && sb % 4 === 2){
    const tones = voicing(ch, 69, ch.tri);
    vibes(tones[(sb >> 2) % 3], 4, .13, .2);
  }
  // Rhodes comping: rootless voicings in a Charleston rhythm
  const comp = voicing(ch, 52, ch.ext).slice(1, 5);
  if (sb === 0 || (c.split ? sb === 8 : sb === 6))
    comp.forEach((m, i) => V.ep(b, t + i * .012, m, sd * (sb === 0 ? 5 : 3), .085, { pan:-.15, send:.3 }));
  // upright bass: walks in fours at full energy, a relaxed two-feel otherwise
  const root = bassOf(ch, 36), walk = c.split ? [0, 7, 0, 7] : [0, ch.tri[1], 7, 12];
  if (form.e > 1 ? sb % 4 === 0 : sb % 8 === 0)
    V.bass(b, t, root + walk[sb >> 2], sd * (form.e > 1 ? 3.6 : 7), .42, { wave:'sine', cut:420, grit:0, sus:.55 });
  // brushes: a swish on every beat, soft taps on 2 and 4, a whisper of ride, feathered kick
  if (sb % 4 === 0) D.brush(b, t, .05, { pan:-.2, tone:3600, decay:.28 });
  if (form.e > 1){
    if (sb === 4 || sb === 12) D.snare(b, t, .1, { tone:900, decay:.18, send:.2 });
    if (sb % 4 === 0 || sb % 8 === 6) D.hat(b, t, sb % 8 === 6 ? .022 : .03, { pan:.25, tone:4200 });
  }
  if (sb === 0 || sb === 8) D.kick(b, t, .28, { f0:90, f1:45, decay:.25 });
}

function lofiStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  const lazy = .016;
  if (ev) V.ep(b, t + lazy, ev.m, ev.len * sd * .95, .3, { pan:.1, send:.28, echo:.2 });
  if (harm != null) V.ep(b, t + lazy, harm, ev.len * sd * .95, .11, { pan:-.15, send:.28 });
  if (c.chg) voicing(ch, 48, ch.ext).forEach((m, i) => V.ep(b, t + i * .02, m, sd * (c.span - 1), .115, { pan:-.1, send:.32 }));
  if (!form.mel && (sb === 6 || sb === 10 || sb === 14)){
    const tones = voicing(ch, 72, ch.tri);
    V.ep(b, t + lazy, tones[((sb - 6) / 4) % 3], sd * 3, .12, { pan:.2, send:.38, echo:.32 });
  }
  const bass = bassOf(ch, 36);
  if (sb === 0) V.bass(b, t, bass, sd * 5, .4, { wave:'sine', cut:320, grit:0 });
  if (sb === 7 && form.e > 1) V.bass(b, t, bass, sd * 2, .3, { wave:'sine', cut:320, grit:0 });
  if (sb === 10) V.bass(b, t, c.split ? bass : bass + 7, sd * 4, .32, { wave:'sine', cut:320, grit:0 });
  if (sb === 0 || sb === 10) D.kick(b, t, .5, { f0:100, f1:45, decay:.32 });
  if (form.e > 1){ if (sb === 4 || sb === 12) D.snare(b, t, .16, { tone:1000, decay:.2, send:.25 }); }
  else if (sb === 12) D.snare(b, t, .06, { tone:1300, decay:.08 });
  if (sb % 2 === 0) D.hat(b, t, sb % 4 === 0 ? .045 : .03, { pan:.2, tone:4500 });
  if (sb % 4 === 2) D.brush(b, t, .07, { pan:-.15, tone:5200 });
  if (Math.random() < .25) D.crackle(b, t + Math.random() * sd, .01 + Math.random() * .02);
}

function neonStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  if (c.chg) V.pad(b, t, voicing(ch, 52, ch.tri).concat(rootIn(ch.root, 52) + 12), sd * c.span, .16, { cut:1500, atk:.6, rel:1.2 });
  if (sb % 4 === 0){ const p = b.pad.gain; p.setValueAtTime(.55, t); p.setTargetAtTime(1, t + .01, sd * 1.4); }   // gentle pump
  const tones = voicing(ch, 64, ch.tri); tones.push(tones[0] + 12);
  if (sb % 2 === 0) V.pluck(b, t, tones[[0,1,2,3,2,1,2,3][(sb / 2) % 8]], sd * 1.6, form.e > 1 ? .065 : .05, { pan: sb % 4 ? .25 : -.25, send:.3, echo:.35 });
  if (sb % 2 === 0) V.bass(b, t, bassOf(ch, 36) + (sb % 4 === 2 ? 12 : 0), sd * 1.8, .28, { cut:380, grit:.25, sus:.6 });
  if (form.e > 1){
    if (sb === 0 || sb === 8) D.kick(b, t, .6, { f0:120, f1:45, decay:.34 });
    if (sb === 4 || sb === 12) D.snare(b, t, .17, { tone:1200, decay:.28, send:.7 });
    if (sb % 4 === 2) D.hat(b, t, .03, { pan:.25, tone:4800 });
  } else {
    if (sb === 0) D.kick(b, t, .4, { f0:120, f1:45, decay:.34 });
    if (sb % 4 === 2) D.hat(b, t, .02, { pan:.25, tone:4800 });
  }
  if (ev) V.saw(b, t, ev.m, ev.len * sd * .92, .13, { send:.4, echo:.25 });
  if (harm != null) V.saw(b, t, harm, ev.len * sd * .92, .055, { pan:-.25, send:.4 });
}

function chipStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  if (ev) V.pulse(b, t, ev.m, ev.len * sd * .92, .11, { duty:.5, pan:.1, send:.15 });
  if (harm != null) V.pulse(b, t, harm, ev.len * sd * .92, .045, { duty:.25, pan:-.15, send:.15 });
  if (!form.mel && sb % 2 === 0) V.pulse(b, t, voicing(ch, 64, ch.tri)[(sb / 2) % 3] + 12, sd * 1.5, .04, { duty:.25, pan:.1, send:.25 });
  if (sb % 2 === 0) V.tri(b, t, bassOf(ch, 40) + (sb % 4 === 2 ? 12 : 0), sd * 1.8, .32);
  if (form.e > 1){
    if (sb % 4 === 2) D.hat(b, t, .02, { tone:4200 });
    if (sb === 4 || sb === 12) D.snare(b, t, .08, { tone:1500, decay:.07 });
    if (sb === 0 || sb === 8) D.kick(b, t, .38, { f0:160, f1:50, decay:.14 });
  }
}

function tundraStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  if (ev) V.bell(b, t, ev.m, ev.len * sd, .15, { pan:.15, send:.7, decay:2.2, index:.7, ratio:2 });
  if (harm != null) V.bell(b, t, harm, ev.len * sd, .055, { pan:-.25, send:.7, decay:2, index:.6, ratio:2 });
  if (c.chg) V.pad(b, t, voicing(ch, 48, ch.ext), sd * c.span, .15, { cut:1400, atk:1, rel:2 });
  if (c.chg) V.bass(b, t, bassOf(ch, 36), sd * (c.span - 1), .28, { wave:'sine', cut:260, sus:.9, grit:0 });
  if (!form.mel && (sb === 0 || sb === 6 || sb === 10)) V.bell(b, t, voicing(ch, 76, ch.tri)[sb % 3], sd * 4, .07, { pan:.3, send:.8, decay:2.5, index:.6, ratio:2 });
  if (form.e > 1){
    if (sb === 0 || sb === 8) D.kick(b, t, .24, { f0:85, f1:40, decay:.5 });
    if (sb % 2 === 1) D.shaker(b, t, .018, { pan: sb % 4 === 1 ? -.4 : .4 });
  }
  if (sb % 4 === 2) D.brush(b, t, form.e > 1 ? .035 : .022, { pan: sb % 8 === 2 ? .35 : -.35, decay:.14 });
}

function hyperStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  // liquid DnB: Rhodes lead + glassy octave, warm sub, brushed double-time breaks
  if (ev){
    V.ep(b, t, ev.m, ev.len * sd * .95, .26, { send:.4, echo:.22 });
    V.bell(b, t, ev.m + 12, ev.len * sd, .022, { send:.5, decay:.8, index:.5, ratio:2 });
  }
  if (harm != null) V.ep(b, t, harm, ev.len * sd * .95, .1, { pan:-.25, send:.4 });
  if (c.chg) V.pad(b, t, voicing(ch, 52, ch.ext), sd * c.span, .16, { cut:1600, atk:.8, rel:1.4 });
  if (sb === 0 || sb === 8) V.bass(b, t, bassOf(ch, 36), sd * 7.6, .32, { wave:'triangle', cut:260, grit:.4, sus:.85 });
  if (!form.mel && sb % 2 === 0) V.ep(b, t, voicing(ch, 72, ch.tri)[(sb / 2) % 3], sd * 2, .1, { pan:.25, send:.5, echo:.3 });
  for (let k = 0; k < 2; k++){
    const d = (2 * sb + k) % 16, tt = t + k * sd / 2;
    if (d === 0 || d === 10) D.kick(b, tt, form.e > 1 ? .55 : .4, { f0:125, f1:46, decay:.3 });
    if (form.e > 1 && (d === 4 || d === 12)) D.snare(b, tt, .18, { tone:1200, decay:.2, send:.35 });
    if (form.e > 1 && (d === 7 || d === 15)) D.snare(b, tt, .035, { tone:1400, decay:.06 });
    if (d % 2 === 0) D.hat(b, tt, d % 4 ? .022 : .035, { pan: d % 8 < 4 ? .25 : -.25, tone:5000 });
    if (d % 4 === 3) D.brush(b, tt, .042, { pan: d % 8 < 4 ? -.3 : .3, tone:5500 });
  }
}

// A-minor pentatonic for guzheng sweeps: A C D E G
const PENTA = [0, 3, 5, 7, 10];
const pentaRun = (a, n, up) => { const out = []; for (let i = 0; i < n; i++){ const k = up ? i : n - 1 - i; out.push(a + Math.floor(k / 5) * 12 + PENTA[k % 5]); } return out; };

function cpopStep(c, b, V, D){
  const { t, sd, sb, bar, ch, form, ev, harm } = c;
  // C-pop ballad: erhu sings the tune over guzheng and soft piano
  if (ev) V.erhu(b, t, ev.m - 12, ev.len * sd * .96, .2, { pan:.08, send:.45, echo:.16 });
  if (harm != null) V.ks(b, t, harm, ev.len * sd, .16, { pan:-.25, send:.4, bright:.35 });
  if (sb === 0 || sb === 8) voicing(ch, 52, ch.ext).forEach((m, i) => V.ep(b, t + i * .03, m, sd * 7.5, .08, { pan:-.12, send:.4 }));
  const tones = voicing(ch, 57, ch.tri).concat(rootIn(ch.root, 57) + 12);
  if (!form.mel && sb % 2 === 0) V.ks(b, t, tones[[0,1,2,3,2,3,1,2][(sb / 2) % 8]] + 12, sd * 3, .2, { pan:.2, send:.45, bright:.4 });
  // guzheng glissando into every other bar, gentle and low in the mix
  if (form.e > 1 && sb === 12 && bar % 2 === 1)
    pentaRun(69, 7, true).forEach((m, i) => V.ks(b, t + i * sd * .5, m, sd * 2, .1 + i * .012, { pan:.3 - i * .06, send:.5, bright:.4 }));
  const bass = bassOf(ch, 36);
  if (sb === 0) V.bass(b, t, bass, sd * 7, .34, { wave:'sine', cut:300, grit:0 });
  if (sb === 8) V.bass(b, t, c.split ? bass : bass + 7, sd * 7, .28, { wave:'sine', cut:300, grit:0 });
  if (form.e > 1){
    if (sb === 0 || sb === 10) D.kick(b, t, .4, { f0:95, f1:44, decay:.32 });
    if (sb === 4 || sb === 12) D.snare(b, t, .1, { tone:900, decay:.22, send:.45 });
    if (sb % 2 === 0) D.shaker(b, t, sb % 4 ? .018 : .026, { pan:.25 });
  } else if (sb % 4 === 2) D.brush(b, t, .03, { pan:-.25 });
}

function kpopStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  // K-pop synth-pop: glossy but soft — rounded lead, offbeat chord stabs, bouncing octave bass, side-chain pump
  if (ev){
    V.saw(b, t, ev.m, ev.len * sd * .9, .11, { send:.35, echo:.22 });
    V.bell(b, t, ev.m + 12, ev.len * sd, .018, { send:.45, decay:.7, index:.45, ratio:2 });
  }
  if (harm != null) V.pluck(b, t, harm, ev.len * sd, .05, { pan:-.3, send:.35 });
  if (c.chg) V.pad(b, t, voicing(ch, 52, ch.ext), sd * c.span, .13, { cut:1700, atk:.3, rel:.8 });
  if (form.e > 1 && sb % 4 === 0){ const p = b.pad.gain; p.setValueAtTime(.4, t); p.setTargetAtTime(1, t + .01, sd * 1.2); }
  if (form.e > 1 && sb % 4 === 2) for (const m of voicing(ch, 60, ch.tri)) V.pluck(b, t, m, sd * 1.4, .042, { pan:.22, send:.3, echo:.2 });
  if (!form.mel && sb % 2 === 0) V.pluck(b, t, voicing(ch, 69, ch.tri)[[0,1,2,1][(sb / 2) % 4]] + 12, sd * 1.5, .05, { pan:-.2, send:.4, echo:.3 });
  if (sb % 2 === 0) V.bass(b, t, bassOf(ch, 36) + (sb % 4 === 2 ? 12 : 0), sd * 1.7, .27, { cut:420, grit:.2, sus:.6 });
  if (form.e > 1){
    if (sb % 4 === 0) D.kick(b, t, .5, { f0:115, f1:46, decay:.28 });
    if (sb === 4 || sb === 12){ D.snare(b, t, .12, { tone:1100, decay:.18, send:.4 }); D.clap(b, t + .008, .045, { send:.5 }); }
    if (sb % 2 === 1) D.hat(b, t, .022, { pan: sb % 4 === 1 ? -.25 : .25, tone:4800 });
  } else {
    if (sb === 0 || sb === 8) D.kick(b, t, .38, { f0:115, f1:46, decay:.28 });
    if (sb % 4 === 2) D.hat(b, t, .02, { pan:.25, tone:4800 });
  }
}

function xmasStep(c, b, V, D){
  const { t, sd, sb, ch, form, ev, harm } = c;
  // Christmas: celesta and music-box tune, string pad, pizzicato bass, sleigh bells and brushes, a light swing
  if (ev){
    V.bell(b, t, ev.m, ev.len * sd, .13, { pan:.12, send:.55, decay:1.6, index:.35, ratio:4 });
    V.ep(b, t, ev.m - 12, ev.len * sd * .9, .07, { pan:.05, send:.4 });
  }
  if (harm != null) V.bell(b, t, harm, ev.len * sd, .05, { pan:-.25, send:.55, decay:1.4, index:.3, ratio:4 });
  if (c.chg) V.pad(b, t, voicing(ch, 52, ch.tri).concat(rootIn(ch.root, 52) + 12), sd * c.span, .13, { cut:1200, atk:.7, rel:1.4 });
  const bass = bassOf(ch, 40);
  if (sb === 0) V.ks(b, t, bass, sd * 3, .42, { send:.2 });
  if (sb === 6) V.ks(b, t, bass, sd * 2, .28, { send:.2 });
  if (sb === 8) V.ks(b, t, c.split ? bass : bass - 5, sd * 3, .38, { send:.2 });
  if (!form.mel && sb % 2 === 0) V.bell(b, t, voicing(ch, 76, ch.tri)[[0,1,2,1][(sb / 2) % 4]], sd * 2, .05, { pan:.3, send:.7, decay:1.2, index:.3, ratio:3.5 });
  if (form.e > 1){
    if (sb % 2 === 0) D.jingle(b, t, sb % 4 === 0 ? .05 : .032, { pan:.3, send:.3 });
    if (sb === 0 || sb === 8) D.kick(b, t, .3, { f0:90, f1:44, decay:.3 });
    if (sb === 4 || sb === 12) D.brush(b, t, .07, { pan:-.15, tone:4800, decay:.16 });
  } else if (sb % 4 === 0) D.jingle(b, t, .03, { pan:.3, send:.35 });
}

const STYLES = [
  { id:'jazz',   name:'Café Arbat',     genre:'Late-night jazz',            tag:'JAZZ',  colors:['#f59e0b','#dc2626'], bpm:96,  lowpass:7000, gain:.87, verb:.55, swing:.22, step:jazzStep },
  { id:'lofi',   name:'Dacha Lo-Fi',    genre:'Lo-fi hip-hop',              tag:'LO-FI', colors:['#a78bfa','#f472b6'], bpm:78,  lowpass:8000, gain:.8,  verb:.55, swing:.2, delay:.75, step:lofiStep },
  { id:'neon',   name:'Neon Moscow',    genre:'Chillwave',                  tag:'CHILL', colors:['#22d3ee','#d946ef'], bpm:92,  lowpass:8000, gain:.86, verb:.65, delay:.75, step:neonStep },
  { id:'chip',   name:"Cartridge '89",  genre:'Soft chiptune',              tag:'8-BIT', colors:['#4ade80','#15803d'], bpm:120, lowpass:6000, gain:1.1, verb:.35, step:chipStep },
  { id:'tundra', name:'Tundra Bells',   genre:'Ambient',                    tag:'CALM',  colors:['#93c5fd','#4f46e5'], bpm:72,  lowpass:10000,gain:.88, verb:1,   step:tundraStep },
  { id:'hyper',  name:'Night Train',    genre:'Liquid drum & bass',         tag:'LIQUID',colors:['#fb7185','#6366f1'], bpm:84,  lowpass:8500, gain:.56, verb:.6,  delay:.75, step:hyperStep },
  { id:'cpop',   name:'Moonlit Shanghai', genre:'C-pop ballad',             tag:'C-POP', colors:['#f43f5e','#fbbf24'], bpm:76,  lowpass:7500, gain:.89,   verb:.7,  delay:.75, swing:.08, step:cpopStep },
  { id:'kpop',   name:'Seoul Starlight', genre:'K-pop synth-pop',           tag:'K-POP', colors:['#f472b6','#38bdf8'], bpm:104, lowpass:8000, gain:.9,  verb:.5,  delay:.75, step:kpopStep },
  { id:'xmas',   name:'Snow Globe',     genre:'Christmas',                  tag:'XMAS',  colors:['#ef4444','#22c55e'], bpm:96,  lowpass:8500, gain:2.2,  verb:.7,  swing:.16, step:xmasStep }
];const MENU_STYLE = STYLES[4];

/* ============================ engine ============================ */
function createEngine(ctx){
  const now = () => ctx.currentTime;
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (type, f, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q; return n; };
  const O = (type, f) => {
    const o = ctx.createOscillator();
    if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type);
    o.frequency.value = f; return o;
  };

  const noiseBuf = (() => {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  })();
  function N(t, dur){
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); return s;
  }
  function impulse(sec, decay){
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), buf = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++){
      const d = buf.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++){
        lp += .13 * ((Math.random() * 2 - 1) - lp);      // dark, soft reverb tail
        d[i] = lp * Math.pow(1 - i / len, decay) * Math.min(1, i / (sr * .01));
      }
    }
    return buf;
  }

  /* ---- bus graph ---- */
  const master = G(1);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8; limiter.knee.value = 6; limiter.ratio.value = 12;
  limiter.attack.value = .003; limiter.release.value = .2;
  master.connect(limiter); limiter.connect(ctx.destination);

  // warmth stage on the whole soundtrack: tuck the 3-8 kHz "ear fatigue" zone, add a little body
  const musicVol = G(.4), musicDuck = G(1), musicTone = F('lowpass', 20000, .7);
  const warmHi = F('highshelf', 3500), warmLo = F('lowshelf', 220), warmAir = F('lowpass', 14000, .6);
  warmHi.gain.value = -3; warmLo.gain.value = 2;
  musicVol.connect(warmLo); warmLo.connect(warmHi); warmHi.connect(warmAir); warmAir.connect(musicDuck);
  // danger: the soundtrack sinks "underwater" while the stack is near the top
  const dangerTone = F('lowpass', 20000, .8);
  musicDuck.connect(musicTone); musicTone.connect(dangerTone); dangerTone.connect(master);
  const musicVerb = ctx.createConvolver(); musicVerb.buffer = impulse(3.2, 3);
  const musicVerbOut = G(.8); musicVerb.connect(musicVerbOut); musicVerbOut.connect(musicVol);

  const sfxVol = G(.7); sfxVol.connect(master);
  const sfxVerb = ctx.createConvolver(); sfxVerb.buffer = impulse(1.8, 3.5);
  const sfxVerbOut = G(.8); sfxVerb.connect(sfxVerbOut); sfxVerbOut.connect(sfxVol);

  const analyser = ctx.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = .75;
  musicTone.connect(analyser);

  function out(node, b, o = {}){
    let n = node;
    if (o.pan){ const p = ctx.createStereoPanner(); p.pan.value = o.pan; n.connect(p); n = p; }
    n.connect(b.dry);
    if (o.send && b.wet){ const s = G(o.send); n.connect(s); s.connect(b.wet); }
    if (o.echo && b.echo){ const s = G(o.echo); n.connect(s); s.connect(b.echo); }
  }

  /* ---- instruments ---- */
  const pulseWaves = {};
  function pulse(duty){
    if (!pulseWaves[duty]){
      // band-limited and gently rolled off: the shape of a pulse wave without the fizz
      const n = 14, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty) / (1 + k * .18);
      pulseWaves[duty] = ctx.createPeriodicWave(re, im);
    }
    return pulseWaves[duty];
  }
  // Karplus-Strong plucked string, rendered once per pitch and cached
  const ksCache = new Map();
  function ksBuf(m, bright){
    const key = m + ':' + bright;
    let buf = ksCache.get(key);
    if (buf) return buf;
    const sr = ctx.sampleRate, f = hz(m), Np = Math.max(2, Math.round(sr / f - .5));
    const len = Math.floor(sr * 1.4), line = new Float32Array(Np);
    buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let lp = 0, mean = 0, peak = 0;
    for (let i = 0; i < Np; i++){ lp += bright * ((Math.random() * 2 - 1) - lp); line[i] = lp; mean += lp; }
    mean /= Np;
    for (let i = 0; i < Np; i++){ line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])); }
    for (let i = 0; i < Np; i++) line[i] /= peak || 1;
    for (let i = 0, j = 0; i < len; i++){
      const a = line[j], nb = line[j + 1 === Np ? 0 : j + 1];
      d[i] = a; line[j] = .4985 * (a + nb);
      j = j + 1 === Np ? 0 : j + 1;
    }
    buf.rate = f * (Np + .5) / sr;   // fix the integer-delay tuning error
    ksCache.set(key, buf);
    return buf;
  }

  const V = {
    ks(b, t, m, dur, vel, o = {}){   // nylon-ish pluck: soft excitation, rolled-off top
      const src = ctx.createBufferSource(), buf = ksBuf(m, o.bright || .2);
      src.buffer = buf; src.playbackRate.value = buf.rate;
      const hp = F('highpass', 110, .7), body = F('peaking', 380, 1); body.gain.value = 3;
      const top = F('lowpass', Math.min(hz(m) * 3, 2300), .6);
      const g = G(0), end = t + dur;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .004);
      g.gain.setTargetAtTime(0, end, o.rel || .08);
      src.connect(hp); hp.connect(body); body.connect(top); top.connect(g); out(g, b, o);
      src.start(t); src.stop(end + .4);
    },
    ep(b, t, m, dur, vel, o = {}){     // FM electric piano, soft Rhodes voicing
      const f = hz(m), end = t + dur;
      const car = O('sine', f), mod = O('sine', f), mg = G(0), tine = O('sine', f * 14), tg = G(0);
      mg.gain.setValueAtTime(f * .95, t); mg.gain.setTargetAtTime(f * .3, t, .35);
      tg.gain.setValueAtTime(f * .18, t); tg.gain.setTargetAtTime(0, t, .015);
      mod.connect(mg); mg.connect(car.frequency); tine.connect(tg); tg.connect(car.frequency);
      const g = G(0);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .008);
      g.gain.setTargetAtTime(vel * .35, t + .008, 1); g.gain.setTargetAtTime(0, end, .12);
      car.connect(g); out(g, b, o);
      for (const x of [car, mod, tine]){ x.start(t); x.stop(end + .8); }
    },
    bell(b, t, m, dur, vel, o = {}){   // FM bell / celesta, low modulation index for a round tone
      const f = hz(m), decay = o.decay || 1.4, idx = o.index || 1;
      const car = O('sine', f), mod = O('sine', f * (o.ratio || 3.5)), mg = G(0), g = G(0);
      mg.gain.setValueAtTime(f * idx, t); mg.gain.setTargetAtTime(f * idx * .1, t, decay / 6);
      mod.connect(mg); mg.connect(car.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .005);
      g.gain.setTargetAtTime(0, t + .005, decay / 4);
      car.connect(g); out(g, b, o);
      for (const x of [car, mod]){ x.start(t); x.stop(t + decay * 1.3 + .1); }
    },
    pulse(b, t, m, dur, vel, o = {}){  // chiptune voice, through a soft filter
      const f = hz(m), x = O(pulse(o.duty || .25), f), lp = F('lowpass', Math.min(f * 5, 3600), .6), g = G(0), end = t + dur;
      if (dur > .25){
        const lfo = O('sine', 5.2), lg = G(0);
        lg.gain.setValueAtTime(0, t + .15); lg.gain.linearRampToValueAtTime(f * .007, t + .35);
        lfo.connect(lg); lg.connect(x.frequency); lfo.start(t); lfo.stop(end + .1);
      }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .01);
      g.gain.setTargetAtTime(vel * .7, t + .01, .15); g.gain.setTargetAtTime(0, end - .01, .03);
      x.connect(lp); lp.connect(g); out(g, b, o); x.start(t); x.stop(end + .2);
    },
    tri(b, t, m, dur, vel, o = {}){
      const x = O('triangle', hz(m)), g = G(0), end = t + dur * .9;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .008);
      g.gain.setValueAtTime(vel, end); g.gain.setTargetAtTime(0, end, .025);
      x.connect(g); out(g, b, o); x.start(t); x.stop(end + .15);
    },
    saw(b, t, m, dur, vel, o = {}){    // warm analog lead: filtered, slow attack, gentle vibrato
      const f = hz(m), end = t + dur, lp = F('lowpass', f * 3, .6), g = G(0);
      lp.frequency.setValueAtTime(f * 3.6, t); lp.frequency.setTargetAtTime(f * 2.5, t, .25);
      const lfo = O('sine', 4.6), lg = G(0);
      lg.gain.setValueAtTime(0, t + .2); lg.gain.linearRampToValueAtTime(f * .004, t + .5);
      lfo.connect(lg);
      for (const [w, d, v] of [['sawtooth', -.003, .45], ['triangle', .003, .8]]){
        const x = O(w, f * (1 + d)), xg = G(v); lg.connect(x.frequency); x.connect(xg); xg.connect(lp); x.start(t); x.stop(end + .6);
      }
      lfo.start(t); lfo.stop(end + .6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .035);
      g.gain.setTargetAtTime(vel * .8, t + .035, .25); g.gain.setTargetAtTime(0, end, .14);
      lp.connect(g); out(g, b, o);
    },
    pluck(b, t, m, dur, vel, o = {}){  // soft synth pluck for arps
      const f = hz(m), x = O('triangle', f), x2 = O('sawtooth', f), x2g = G(.3), lp = F('lowpass', f * 4, .7), g = G(0);
      lp.frequency.setValueAtTime(f * 5, t); lp.frequency.setTargetAtTime(f * 2, t, .08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .006);
      g.gain.setTargetAtTime(0, t + .006, Math.min(.16, dur / 1.5));
      x.connect(lp); x2.connect(x2g); x2g.connect(lp); lp.connect(g); out(g, b, o);
      for (const s of [x, x2]){ s.start(t); s.stop(t + dur + .6); }
    },
    pad(b, t, notes, dur, vel, o = {}){
      const lp = F('lowpass', o.cut || 1400, .6), g = G(0), end = t + dur, rel = o.rel || .8;
      const peak = vel / Math.sqrt(notes.length * 3);
      for (const m of notes) for (const d of [-.0052, 0, .0052]){
        const x = O('sawtooth', hz(m) * (1 + d)); x.connect(lp); x.start(t); x.stop(end + rel * 1.6);
      }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + (o.atk || .3));
      g.gain.setValueAtTime(peak, end); g.gain.setTargetAtTime(0, end, rel / 4);
      lp.connect(g); out(g, { dry: b.pad }, o);
    },
    bass(b, t, m, dur, vel, o = {}){
      const f = hz(m), end = t + dur, s = O('sine', f), w = O(o.wave || 'sawtooth', f);
      const lp = F('lowpass', o.cut || f * 4, 1), wg = G(o.grit != null ? o.grit : .35), g = G(0);
      w.connect(wg); wg.connect(lp); s.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .008);
      g.gain.setTargetAtTime(vel * (o.sus || .8), t + .008, .25); g.gain.setTargetAtTime(0, end, .05);
      out(g, b, o); for (const x of [s, w]){ x.start(t); x.stop(end + .4); }
    },
    erhu(b, t, m, dur, vel, o = {}){   // bowed two-string fiddle: slides into the note, singing vibrato, soft nasal body
      const f = hz(m), end = t + dur, g = G(0);
      const lp = F('lowpass', Math.min(f * 3.2, 2600), .5), body = F('peaking', 950, 1.3); body.gain.value = 3.5;
      const lfo = O('sine', 5.3), lg = G(0);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .011, t + Math.min(.45, dur * .7));
      lfo.connect(lg); lfo.start(t); lfo.stop(end + .5);
      for (const [w, d, v] of [['sawtooth', 0, .42], ['triangle', .0025, .8]]){
        const fr = f * (1 + d), x = O(w, fr), xg = G(v);
        x.frequency.setValueAtTime(fr * (o.slide === 0 ? 1 : .955), t);
        x.frequency.exponentialRampToValueAtTime(fr, t + .085);
        lg.connect(x.frequency); x.connect(xg); xg.connect(lp); x.start(t); x.stop(end + .5);
      }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .09);
      g.gain.setTargetAtTime(vel * .82, t + .09, .3); g.gain.setTargetAtTime(0, end, .13);
      lp.connect(body); body.connect(g); out(g, b, o);
    },
    reese(b, t, m, dur, vel, o = {}){
      const f = hz(m), end = t + dur, lp = F('lowpass', 380, 2), g = G(0);
      const lfo = O('sine', .6), lg = G(160); lfo.connect(lg); lg.connect(lp.frequency);
      for (const d of [-.007, .007]){ const x = O('sawtooth', f * (1 + d)), xg = G(.5); x.connect(xg); xg.connect(lp); x.start(t); x.stop(end + .3); }
      const sub = O('sine', f / 2); sub.connect(g); sub.start(t); sub.stop(end + .3);
      lfo.start(t); lfo.stop(end + .3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .01);
      g.gain.setValueAtTime(vel, end); g.gain.setTargetAtTime(0, end, .04);
      lp.connect(g); out(g, b, o);
    }
  };

  function noiseHit(b, t, type, f, q, vel, decay, o = {}){
    const atk = o.atk || .001, n = N(t, atk + decay * 1.5 + .05), fl = F(type, f, q), g = G(0);
    if (o.f1){ fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(o.f1, t + (o.sweep || decay)); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + atk);
    g.gain.setTargetAtTime(0, t + atk, decay / 4);
    n.connect(fl); fl.connect(g); out(g, b, o);
  }
  function blip(b, t, type, f0, f1, glide, vel, decay, o = {}){
    const x = O(type, f0), g = G(0), atk = o.atk || .002;
    if (f1 !== f0) x.frequency.exponentialRampToValueAtTime(f1, t + glide);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + atk);
    g.gain.setTargetAtTime(0, t + atk, decay / 4);
    x.connect(g); out(g, b, o); x.start(t); x.stop(t + atk + decay * 1.4 + .05);
  }

  const D = {
    kick(b, t, vel, o = {}){
      const decay = o.decay || .35;
      blip(b, t, 'sine', o.f0 || 130, o.f1 || 45, o.sweep || .09, vel, decay, { atk:.002 });
      if (o.click) noiseHit(b, t, 'lowpass', 1800, .7, vel * .18 * o.click, .006);
    },
    snare(b, t, vel, o = {}){         // brushed / rim-soft snare: body-forward, little sizzle
      noiseHit(b, t, 'bandpass', o.tone || 1100, .6, vel * .8, o.decay || .16, { send:o.send, pan:o.pan, atk:.003 });
      noiseHit(b, t, 'lowpass', 2500, .5, vel * .25, (o.decay || .16) * 1.4, { pan:o.pan, atk:.004 });
      blip(b, t, 'triangle', 190, 150, .05, vel * .55, .08);
    },
    clap(b, t, vel, o = {}){
      for (let k = 0; k < 3; k++) noiseHit(b, t + k * .012, 'bandpass', 1100, .9, vel, k < 2 ? .012 : .14, { send:o.send });
    },
    hat(b, t, vel, o = {}){ noiseHit(b, t, 'bandpass', o.tone || 5200, .8, vel, o.open ? .16 : .03, { pan:o.pan, atk:.002 }); },
    tamb(b, t, vel, o = {}){ noiseHit(b, t, 'bandpass', 4800, 1, vel, .09, { pan:o.pan, atk:.006 }); },
    shaker(b, t, vel, o = {}){ noiseHit(b, t, 'bandpass', 6000, .9, vel, .05, { pan:o.pan, atk:.016 }); },
    // brush swish: slow attack and broad band, so it adds air without a click
    brush(b, t, vel, o = {}){ noiseHit(b, t, 'bandpass', o.tone || 6500, .55, vel, o.decay || .09, { pan:o.pan, atk:.014 }); },
    crackle(b, t, vel){ noiseHit(b, t, 'bandpass', 2200, .7, vel, .0015); },
    // sleigh bells: a loose cluster of small soft jingles rather than one sharp hit
    jingle(b, t, vel, o = {}){
      for (let k = 0; k < 4; k++)
        noiseHit(b, t + k * .011 + Math.random() * .006, 'bandpass', 5200 + k * 650, 2.2, vel * (1 - k * .16), .06 + k * .02,
          { pan:(o.pan || 0) + (k - 1.5) * .08, atk:.004, send:o.send });
    }
  };

  /* ---- tracks & scheduling ---- */
  const tracks = [];
  let current = null;
  const chordLog = [];
  const tempoMul = lvl => 1 + Math.min(Math.max(lvl, 1) - 1, 12) * .012;
  const stepDur = tr => 60 / (tr.style.bpm * tempoMul(tr.level)) / 4;

  function fadeOut(tr, sec){
    const t = now();
    for (const p of [tr.fade.gain, tr.wetFade.gain]){
      p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + sec);
    }
    tr.end = Math.min(tr.end, t + sec);
  }
  function startTrack(style, o = {}){
    for (const tr of tracks) fadeOut(tr, o.fadeOut || 1.4);
    const t0 = now() + .08;
    const fade = G(0), tone = F('lowpass', style.lowpass || 16000, .707), dry = G(1);
    dry.connect(tone); tone.connect(fade); fade.connect(musicVol);
    const wetFade = G(0), wet = G(style.verb || .5);
    wet.connect(wetFade); wetFade.connect(musicVerb);
    const pad = G(1), padSend = G(.5);
    pad.connect(dry); pad.connect(padSend); padSend.connect(wet);
    let echo = null, delay = null;
    if (style.delay){
      echo = G(1); delay = ctx.createDelay(2);
      const fb = G(.3), lp = F('lowpass', 1600, .5);
      echo.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay);
      lp.connect(dry); lp.connect(wet);
    }
    const target = (style.gain || 1) * (o.gain != null ? o.gain : 1);
    const fi = o.fadeIn != null ? o.fadeIn : .9;
    for (const p of [fade.gain, wetFade.gain]){ p.setValueAtTime(0, t0); p.linearRampToValueAtTime(target, t0 + fi); }
    const tr = { style, song: o.song || SONGS[0], fade, wetFade, delay, b:{ dry, wet, echo, pad }, step:0, time:t0, level:o.level || 1, end:Infinity, gain:target };
    tracks.push(tr); current = tr;
    return tr;
  }
  function stopAll(sec = 1){ for (const tr of tracks) fadeOut(tr, sec); current = null; }

  function playStep(tr){
    const s = tr.step % FORM_STEPS, f0 = FORM[Math.floor(s / SEC_STEPS)], sec = tr.song.sec[f0.s];
    const form = tr.song.through && !f0.mel ? { ...f0, mel:1 } : f0;
    const ss = s % SEC_STEPS, bar = ss >> 4, sb = ss & 15, sd = stepDur(tr);
    // a bar holds one chord, or two that change at the half bar
    const cb = sec.chords[bar], split = cb.length > 1, ch = cb[split && sb >= 8 ? 1 : 0];
    const chg = sb === 0 || (split && sb === 8);
    const t = tr.time + ((sb & 1) ? (tr.style.swing || 0) * sd : 0);
    if (chg){
      chordLog.push({ t: tr.time, ch, tr });
      if (chordLog.length > 24) chordLog.shift();
    }
    if (sb === 0 && tr.delay) tr.delay.delayTime.setValueAtTime(tr.style.delay * sd * 4, tr.time);
    const ev = form.mel ? sec.ev[ss] : null;
    tr.style.step({ t, sd, sb, bar, ch, chg, split, span: split ? 8 : 16, form, ev,
      harm: ev && form.harm ? harmonyBelow(ev.m, ch) : null }, tr.b, V, D);
  }
  function schedule(until){
    for (let i = tracks.length - 1; i >= 0; i--){
      const tr = tracks[i], lim = Math.min(until, tr.end);
      while (tr.time < lim){ playStep(tr); tr.time += stepDur(tr); tr.step++; }
      if (now() > tr.end + 6){ tr.fade.disconnect(); tr.wetFade.disconnect(); tracks.splice(i, 1); }
    }
  }
  function chordNow(){
    const t = now(); let ch = null;
    for (const e of chordLog) if (e.t <= t + .02 && e.tr === current) ch = e.ch;
    return ch || SONGS[0].sec.A.chords[1][0];
  }
  const tonesHigh = lo => { const ch = chordNow(), v = voicing(ch, lo, ch.tri); return v.concat(v.map(x => x + 12), v.map(x => x + 24)); };

  /* ---- mixing moves ---- */
  let duckBase = 1;
  function duck(depth, dur){
    const t = now(), p = musicDuck.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    p.setTargetAtTime(duckBase * depth, t, .012);
    p.setTargetAtTime(duckBase, t + dur * .35, dur * .25);
  }
  function muffle(on){
    const t = now();
    duckBase = on ? .55 : 1;
    for (const [p, v] of [[musicDuck.gain, duckBase], [musicTone.frequency, on ? 650 : 20000]]){
      p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setTargetAtTime(v, t, .12);
    }
  }
  function danger(on){
    const t = now(), p = dangerTone.frequency;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    p.setTargetAtTime(on ? 1300 : 20000, t, on ? .35 : .2);
  }
  // position inside the current beat (0 = on the beat), from the scheduler's look-ahead clock
  function beat(){
    const tr = current;
    if (!tr) return null;
    const sd = stepDur(tr), pos = tr.step - (tr.time - now()) / sd;
    if (pos < 0) return null;
    return { phase: (pos / 4) % 1, bar: Math.floor(pos / 16), step: Math.floor(pos) % 16 };
  }
  function tapeStop(){
    const t = now(), p = musicTone.frequency;
    p.cancelScheduledValues(t); p.setValueAtTime(Math.min(p.value, 20000), t);
    p.exponentialRampToValueAtTime(140, t + 1.1);
    p.setValueAtTime(140, t + 1.5); p.setTargetAtTime(20000, t + 1.5, .05);
    stopAll(1.3);
  }

  /* ---- sound effects ---- */
  const SB = { dry: sfxVol, wet: sfxVerb };
  let rotN = 0, lastMove = -1;
  // round, harmonic chime (2:1 FM, low index): sparkle without the clang
  const chime = (t, m, dur, vel, o = {}) => V.bell(SB, t, m, dur, vel, { ratio:2, index:.55, ...o });
  const SFX = {
    move(t){
      // soft wooden "tock"; held-key auto-repeat gets quieter so it never turns into a buzz
      const fast = t - lastMove < .09; lastMove = t;
      const r = .97 + Math.random() * .06, v = fast ? .5 : 1;
      blip(SB, t, 'sine', 760 * r, 560 * r, .025, .05 * v, .045);
      noiseHit(SB, t, 'lowpass', 1100, .7, .03 * v, .012);
    },
    rot(t, i){
      const f = hz(tonesHigh(67)[(rotN++) % 3]);
      blip(SB, t, 'sine', f * (i.dir < 0 ? 1.06 : .94), f, .03, .065, .11, { send:.1 });
      blip(SB, t, 'triangle', f / 2, f / 2, 0, .025, .06);
    },
    lock(t){
      blip(SB, t, 'sine', 420, 300, .04, .1, .08);
      noiseHit(SB, t, 'lowpass', 800, .7, .04, .025);
    },
    drop(t, i){
      const k = .55 + Math.min(i.dist || 0, 16) / 16 * .45;
      noiseHit(SB, t, 'bandpass', 1500, .8, .07 * k, .012);
      blip(SB, t, 'sine', 160, 42, .13, .55 * k, .22);
      noiseHit(SB, t, 'lowpass', 700, .7, .22 * k, .07);
      noiseHit(SB, t, 'bandpass', 1200, .8, .05 * k, .06, { f1:400, sweep:.06 });
      duck(.72, .2);
    },
    hold(t){
      noiseHit(SB, t, 'bandpass', 300, 2, .1, .14, { f1:1100, sweep:.13, atk:.05 });
      const tn = tonesHigh(64);
      chime(t + .04, tn[3], .2, .05, { decay:.4, send:.2 });
      chime(t + .09, tn[5], .2, .045, { decay:.45, send:.2 });
    },
    clear(t, i){
      const n = i.lines || 1, tn = tonesHigh(64), s = Math.min(i.combo || 0, 5);
      for (let k = 0; k <= n; k++) chime(t + k * .055, tn[s + k], .5, .12, { decay:1.1, send:.45, pan:(k - n / 2) * .15 });
      noiseHit(SB, t, 'bandpass', 1600, .8, .03, .3, { send:.4 });
      blip(SB, t, 'sine', 95, 50, .15, .25, .22);
      if (i.b2b) chime(t + (n + 1) * .055, tn[s + n] + 12, .5, .06, { decay:1.4, send:.6 });
      if (i.spin) SFX.tspin(t, { quiet:true });
      duck(.7, .35);
    },
    tetris(t, i){
      const ch = chordNow(), r = rootIn(ch.root, 57);
      const notes = voicing(ch, 57, ch.tri).concat(r + 12, r + 24);
      const lp = F('lowpass', 400, 1.2), g = G(0);
      lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(3200, t + .22);
      lp.frequency.setTargetAtTime(1000, t + .24, .35);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.setTargetAtTime(0, t + .06, .35);
      lp.connect(g); out(g, SB, { send:.5 });
      for (const m of notes) for (const d of [-.006, 0, .006]){
        const x = O('sawtooth', hz(m) * (1 + d)), xg = G(.25); x.connect(xg); xg.connect(lp); x.start(t); x.stop(t + 2);
      }
      const tn = tonesHigh(64);
      for (let k = 0; k < 8; k++) chime(t + .06 + k * .045, tn[k], .4, .08, { decay:1, send:.5, pan:(k - 4) * .1 });
      noiseHit(SB, t, 'bandpass', 1400, .7, .07, 1.2, { send:.6 });
      blip(SB, t, 'sine', 110, 35, .6, .45, .7);
      if (i.b2b) chime(t + .5, tn[8] + 12, .5, .05, { decay:1.6, send:.7 });
      duck(.35, .9);
    },
    tspin(t, i = {}){
      const n = N(t, .5), bp = F('bandpass', 900, 3), lfo = O('sine', 7), lg = G(400), g = G(0);
      lfo.connect(lg); lg.connect(bp.frequency); lfo.start(t); lfo.stop(t + .5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.14, t + .05); g.gain.setTargetAtTime(0, t + .1, .08);
      n.connect(bp); bp.connect(g); out(g, SB, { send:.3 });
      if (!i.quiet){
        const tn = tonesHigh(67);
        chime(t + .05, tn[0], .3, .08, { decay:.6, send:.3 });
        chime(t + .12, tn[2], .3, .08, { decay:.8, send:.3 });
      }
    },
    level(t){
      const n = N(t, .9), bp = F('bandpass', 220, 1.5), g = G(0);
      bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(1600, t + .7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .65); g.gain.linearRampToValueAtTime(0, t + .8);
      n.connect(bp); bp.connect(g); out(g, SB, { send:.4 });
      const tn = tonesHigh(64);
      for (let k = 0; k < 4; k++) chime(t + .5 + k * .08, tn[k + 1], .5, .09, { decay:1.2, send:.5 });
    },
    start(t){ [69, 76, 81].forEach((m, k) => chime(t + k * .08, m, .4, .08, { decay:.9, send:.4 })); },
    intro(t){
      // SONG Labs sting: a slow-rolled Am(add9) bloom over a soft sub
      [57, 64, 69, 71, 72, 76].forEach((m, k) => chime(t + k * .11, m, 1.6, .07 - k * .004, { decay:2.4, send:.7, pan:(k - 2.5) * .12 }));
      blip(SB, t, 'sine', 55, 55, .4, .16, 2.2, { atk:.25 });
      const n = N(t, 2), bp = F('bandpass', 500, 1.2), g = G(0);
      bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(2200, t + 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + 1); g.gain.linearRampToValueAtTime(0, t + 1.9);
      n.connect(bp); bp.connect(g); out(g, SB, { send:.6 });
    },
    perfect(t){
      const tn = tonesHigh(60);
      for (let k = 0; k < 12; k++) chime(t + k * .05, tn[k % tn.length] + (k >= tn.length ? 12 : 0), .5, .07, { decay:1.3, send:.6, pan:Math.sin(k) * .4 });
      blip(SB, t, 'sine', 82, 41, .5, .3, .9);
      duck(.4, 1.1);
    },
    over(t){
      [76, 72, 69, 64].forEach((m, k) => chime(t + k * .24, m, .6, .11, { decay:1.6, send:.6 }));
      blip(SB, t + .72, 'sine', 70, 32, 1, .35, 1.2);
    },
    pause(t){ blip(SB, t, 'sine', 660, 440, .06, .05, .08); },
    resume(t){ blip(SB, t, 'sine', 440, 660, .06, .05, .08); },
    ui(t){ blip(SB, t, 'sine', 880, 880, 0, .035, .05, { atk:.004 }); }
  };
  function sfx(kind, info, at){
    const fn = SFX[kind];
    if (fn) fn(at != null ? at : now() + .003, info || {});
  }

  return {
    ctx, master, musicVol, sfxVol, analyser,
    startTrack, stopAll, schedule, sfx, muffle, tapeStop, chordNow, danger, beat,
    current: () => current
  };
}

/* ============================ controller ============================ */
const LS = {
  get(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch (e){} }
};
const st = {
  musicVol: +LS.get('tetrisify-music-vol', 55),
  sfxVol: +LS.get('tetrisify-sfx-vol', 80),
  source: LS.get('tetrisify-source', 'chain'),          // 'chain' | style id | 'off'
  song: LS.get('tetrisify-song', 'shuffle'),             // 'shuffle' | song id
  record: LS.get('tetrisify-record', 'russian'),        // which record the songs come from
  levelMode: LS.get('tetrisify-level-mode', 'every'),   // every: new track each level | off: stay on this track
  musicOn: LS.get('tetrisify-music-on', '1') !== '0',
  muted: LS.get('tetris-sound', '1') === '0',
  phase: 'menu', level: 1, offset: 0, songOffset: 0, preview: false, hover: null, hoverSong: null,
  songOrder: null
};
if (st.source !== 'chain' && st.source !== 'off' && !STYLES.some(s => s.id === st.source)) st.source = 'chain';
// older versions: "Song mix" (1.6.0) and the "shuffle songs" level-up mode (1.6.1) are now the Shuffle song choice
if (st.song === 'mix' || st.levelMode === 'shuffle'){ st.song = 'shuffle'; st.levelMode = 'every'; LS.set('tetrisify-song', 'shuffle'); LS.set('tetrisify-level-mode', 'every'); }
if (!RECORDS.some(r => r.id === st.record)) st.record = 'russian';
const record = () => RECORDS.find(r => r.id === st.record);
const recSongs = () => record().songs;
if (st.song !== 'shuffle' && !recSongs().some(s => s.id === st.song)) st.song = 'shuffle';
// 1.7.0 introduces Shuffle as the default: switch to it once, then respect whatever the player picks
if (LS.get('tetrisify-shuffle-default', '') !== '1'){ st.song = 'shuffle'; LS.set('tetrisify-song', 'shuffle'); LS.set('tetrisify-shuffle-default', '1'); }
if (!['every', 'off'].includes(st.levelMode)) st.levelMode = 'every';
const volCurve = v => Math.pow(Math.max(0, Math.min(100, v)) / 100, 1.6);
let ctx = null, eng = null, overTimer = null;
const recordSubs = [];

function ensure(){
  if (eng) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try { ctx = new AC({ latencyHint:'interactive' }); } catch (e){ return false; }
  eng = createEngine(ctx);
  applyVolumes();
  setInterval(() => eng.schedule(ctx.currentTime + .18), 25);
  return true;
}
function unlock(){
  if (!ensure()) return;
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
}
function applyVolumes(){
  if (!eng) return;
  const t = ctx.currentTime;
  eng.master.gain.setTargetAtTime(st.muted ? 0 : 1, t, .02);
  eng.musicVol.gain.setTargetAtTime(volCurve(st.musicVol) * .75, t, .03);
  eng.sfxVol.gain.setTargetAtTime(volCurve(st.sfxVol), t, .03);
}

const mod = (a, n) => ((a % n) + n) % n;
const shuffling = () => st.song === 'shuffle';
const baseIndex = () => st.levelMode === 'off' ? 0 : st.level - 1;
// Shuffle walks a fresh random order of the songs each run, so no song repeats until all have played
function perm(n, first){
  const rest = [...Array(n).keys()].filter(i => i !== first);
  for (let i = rest.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return first == null ? rest : [first, ...rest];
}
function reshuffle(startWith){   // startWith keeps a playing song going when Shuffle is picked mid-run
  const songs = recSongs(), i = startWith ? songs.indexOf(startWith) : -1;
  st.songOrder = perm(songs.length, i >= 0 ? i : null);
  st.songOffset = -baseIndex();
}
reshuffle();
const styleAt = k => STYLES[mod(k, STYLES.length)];
const stylePos = i => i;
function selectedStyle(){
  if (st.source === 'off') return null;
  if (st.source === 'chain') return styleAt(baseIndex() + st.offset);
  return STYLES.find(s => s.id === st.source);
}
function wantedStyle(){
  if (!st.musicOn || st.source === 'off'){
    if (st.phase !== 'menu') return null;
    return st.hover || (st.hoverSong ? MENU_STYLE : null);
  }
  if (st.phase === 'menu' && st.hover) return st.hover;
  if ((st.phase === 'menu' || st.phase === 'over') && !st.preview) return MENU_STYLE;
  return selectedStyle();
}
// at the title screen Shuffle plays the record's first song (Korobeiniki, the Tetris theme, on the Russian record)
function chosenSong(){ const songs = recSongs(); return songs.find(s => s.id === st.song) || songs[0]; }
function selectedSong(){
  const songs = recSongs();
  if (shuffling()) return songs[st.songOrder[mod(baseIndex() + st.songOffset, songs.length)]];
  return chosenSong();
}
function wantedSong(){
  if (st.phase === 'menu' && st.hoverSong) return st.hoverSong;
  if ((st.phase === 'menu' || st.phase === 'over') && !st.preview) return chosenSong();
  return selectedSong();
}
function sync(o = {}){
  if (ensure()){
    const want = wantedStyle(), song = wantedSong(), cur = eng.current();
    const atRest = st.phase === 'menu' || st.phase === 'over';
    if (!want){ if (cur) eng.stopAll(1); }
    else if (o.restart || !cur || cur.style !== want || cur.song !== song) eng.startTrack(want, { song, level: st.level, gain: atRest ? .75 : 1 });
    else cur.level = st.level;
  }
  render();
}

const API = {
  styles: STYLES,
  get songs(){ return recSongs(); },   // the loaded record's songs
  allSongs: SONGS,
  records: RECORDS,
  unlock,
  sfx(kind, info){
    if (st.muted || !ensure()) return;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    eng.sfx(kind, info);
  },
  menu(){
    st.phase = 'menu'; st.preview = false; st.hover = null; st.hoverSong = null;
    if (eng){ eng.muffle(false); eng.danger(false); }
    sync();
  },
  // title screen: hovering a remix card auditions it; null goes back to the title theme
  audition(id){
    const s = id && STYLES.find(x => x.id === id) || null;
    if (s === (st.hover || null)) return;
    st.hover = s; unlock(); sync();
  },
  // title screen: hovering a song chip auditions it; null goes back to the title theme
  auditionSong(id){
    const s = id && SONGS.find(x => x.id === id) || null;
    if (s === (st.hoverSong || null)) return;
    st.hoverSong = s; unlock(); sync();
  },
  setSong(id){
    if (id !== 'shuffle' && !recSongs().some(s => s.id === id)) return;
    const cur = eng && eng.current();
    st.song = id;
    if (id === 'shuffle') reshuffle(st.phase === 'playing' || st.phase === 'paused' ? cur && cur.song : null);
    LS.set('tetrisify-song', id);
    unlock(); sync();
  },
  // load another record: its songs replace the old ones everywhere, starting on Shuffle
  setRecord(id){
    if (id === st.record || !RECORDS.some(r => r.id === id)) return;
    st.record = id; st.song = 'shuffle'; st.hoverSong = null;
    LS.set('tetrisify-record', id); LS.set('tetrisify-song', 'shuffle');
    reshuffle();
    if (ui) fillSelect();
    for (const f of recordSubs) f(id);
    unlock(); sync();
  },
  onRecord(f){ recordSubs.push(f); },
  // what changes at each level-up: every (the next song when shuffling, else the next remix style) | off (stay on this track)
  setLevelMode(m){
    if (!['every', 'off'].includes(m)) return;
    const keep = selectedStyle(), keepSong = shuffling() ? selectedSong() : null;
    st.levelMode = m; LS.set('tetrisify-level-mode', m);
    // switching modes mid-run keeps the current song and style playing
    if (keepSong) st.songOffset = mod(st.songOrder.indexOf(recSongs().indexOf(keepSong)) - baseIndex(), recSongs().length);
    if (st.source === 'chain' && keep) st.offset = mod(stylePos(STYLES.indexOf(keep)) - baseIndex(), STYLES.length);
    sync();
  },
  setSource(id){
    st.source = id; st.offset = 0;
    LS.set('tetrisify-source', id);
    if (id !== 'off'){ st.musicOn = true; LS.set('tetrisify-music-on', '1'); }
    unlock(); sync();
  },
  danger(on){ if (eng) eng.danger(!!on); },
  beat(){ return eng && !st.muted ? eng.beat() : null; },
  gameStart(){
    clearTimeout(overTimer);
    st.phase = 'playing'; st.level = 1; st.offset = 0; st.preview = false; st.hover = null; st.hoverSong = null;
    reshuffle();
    unlock();
    if (eng){ eng.muffle(false); eng.danger(false); }
    sync({ restart:true });
    API.sfx('start');
  },
  levelUp(level){
    st.level = level;
    API.sfx('level');
    sync();
  },
  gamePause(){ st.phase = 'paused'; if (eng) eng.muffle(true); API.sfx('pause'); render(); },
  gameResume(){ st.phase = 'playing'; if (eng) eng.muffle(false); API.sfx('resume'); render(); },
  gameOver(){
    st.phase = 'over'; st.preview = false;
    if (eng){ eng.muffle(false); eng.danger(false); eng.tapeStop(); }
    API.sfx('over');
    render();
    clearTimeout(overTimer);
    overTimer = setTimeout(() => { if (st.phase === 'over') sync(); }, 3200);
  },
  next(){ stepStyle(1); },
  prev(){ stepStyle(-1); },
  toggleMusic(){
    st.musicOn = !st.musicOn;
    if (st.musicOn && st.source === 'off') st.source = 'chain';
    LS.set('tetrisify-music-on', st.musicOn ? '1' : '0');
    LS.set('tetrisify-source', st.source);
    unlock(); sync();
  },
  setMuted(m){ st.muted = !!m; unlock(); applyVolumes(); render(); },
  // for the stage visualizer: live spectrum (32 bins, 0-255) and the playing remix's colors
  visual(){
    const cur = eng && eng.current();
    if (!cur || st.muted) return null;
    eng.analyser.getByteFrequencyData(eqBins);
    return { bins: eqBins, colors: cur.style.colors };
  },
  state(){
    const cur = eng && eng.current();
    return { ctx: ctx && ctx.state, style: cur ? cur.style.id : null, song: cur ? cur.song.id : null, phase: st.phase,
             level: st.level, source: st.source, songSel: st.song, record: st.record, levelMode: st.levelMode, musicOn: st.musicOn, muted: st.muted };
  },
  // test hook: render audio offline and return loudness stats
  async renderOffline(what, seconds = 10, opts = {}){
    const sr = 44100, oc = new OfflineAudioContext(2, Math.floor(sr * seconds), sr), e = createEngine(oc);
    e.musicVol.gain.value = volCurve(55) * .75; e.sfxVol.gain.value = volCurve(80);
    const style = STYLES.find(s => s.id === what);
    const song = SONGS.find(s => s.id === opts.song) || SONGS[0];
    if (style){ e.startTrack(style, { song, fadeIn:.01, level:opts.level || 1 }); e.schedule(seconds); }
    else e.sfx(what, { lines:2, dist:12, dir:1, combo:1, b2b:true }, .05);
    const buf = await oc.startRendering();
    if (opts.pcm){
      // interleaved 16-bit stereo, base64 — for the audition tool
      const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
      const bytes = new Uint8Array(n * 4), dv = new DataView(bytes.buffer);
      for (let i = 0; i < n; i++){
        dv.setInt16(i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
        dv.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true);
      }
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return { sr, pcm: btoa(s) };
    }
    // "bright" = share of energy above ~3 kHz (two cascaded one-pole lowpasses split the band)
    let peak = 0, sum = 0, hi = 0;
    const a = 1 - Math.exp(-2 * Math.PI * 3000 / sr);
    for (let c = 0; c < 2; c++){
      const d = buf.getChannelData(c); let l1 = 0, l2 = 0;
      for (let i = 0; i < d.length; i++){
        const x = d[i], v = Math.abs(x); if (v > peak) peak = v; sum += x * x;
        l1 += a * (x - l1); l2 += a * (l1 - l2); const h = x - l2; hi += h * h;
      }
    }
    return { peak, rms: Math.sqrt(sum / (buf.length * 2)), bright: hi / (sum || 1) };
  }
};

function stepStyle(dir){
  if (st.source === 'off') st.source = 'chain';
  if (st.source === 'chain') st.offset += dir;
  else {
    const i = STYLES.findIndex(s => s.id === st.source);
    st.source = STYLES[mod(i + dir, STYLES.length)].id;
  }
  LS.set('tetrisify-source', st.source);
  st.musicOn = true; LS.set('tetrisify-music-on', '1');
  if (st.phase !== 'playing' && st.phase !== 'paused') st.preview = true;
  unlock(); sync();
}

document.addEventListener('pointerdown', unlock, true);
document.addEventListener('keydown', unlock, true);
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});

/* ============================ UI ============================ */
const $ = id => document.getElementById(id);
const I18N = window.TetrisifyI18n;
const tr = (k, v, en) => I18N ? I18N.t(k, v) : en;
const loc = s => I18N ? I18N.style(s) : s;
const songName = s => I18N && I18N.song ? I18N.song(s) : s.name;
const songSub = s => I18N && I18N.songSub ? I18N.songSub(s) : s.ru;
const recName = r => I18N && I18N.record ? I18N.record(r) : r.name;
let ui = null;
function bindUI(){
  if (!$('musicCard')) return;
  ui = {
    art: $('musicArt'), track: $('musicTrack'), genre: $('musicGenre'), status: $('musicStatus'),
    chain: $('remixChain'), play: $('musicPlay'), select: $('trackSelect'), song: $('songSelect'), record: $('recordSelect'), level: $('levelTrackBehavior'),
    music: $('musicVolume'), sfx: $('sfxVolume'), eq: $('eq')
  };
  const sel = ui.select;

  for (const [i, s] of STYLES.entries()){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'remix-pill';
    b.style.background = `linear-gradient(135deg, ${s.colors[0]}, ${s.colors[1]})`;
    b.addEventListener('click', e => {
      e.currentTarget.blur();
      if (st.source === 'chain') st.offset = mod(stylePos(i) - baseIndex(), STYLES.length);
      else { st.source = s.id; LS.set('tetrisify-source', s.id); }
      st.musicOn = true; LS.set('tetrisify-music-on', '1');
      if (st.phase !== 'playing' && st.phase !== 'paused') st.preview = true;
      unlock(); sync();
    });
    ui.chain.appendChild(b);
  }

  fillSelect();
  sel.addEventListener('change', () => {
    st.source = sel.value; st.offset = 0;
    LS.set('tetrisify-source', st.source);
    if (st.source !== 'off'){ st.musicOn = true; LS.set('tetrisify-music-on', '1'); }
    if (st.phase !== 'playing' && st.phase !== 'paused') st.preview = st.source !== 'chain';
    sel.blur(); unlock(); sync();
  });
  if (ui.song) ui.song.addEventListener('change', () => { ui.song.blur(); API.setSong(ui.song.value); });
  if (ui.record) ui.record.addEventListener('change', () => { ui.record.blur(); API.setRecord(ui.record.value); });
  ui.level.value = st.levelMode;
  ui.level.addEventListener('change', () => { ui.level.blur(); API.setLevelMode(ui.level.value); });
  const slider = (el, key, ls, preview) => {
    el.value = st[key];
    el.addEventListener('input', () => { st[key] = +el.value; LS.set(ls, el.value); unlock(); applyVolumes(); });
    el.addEventListener('change', () => { el.blur(); if (preview) API.sfx(preview, { dir:1 }); });
  };
  slider(ui.music, 'musicVol', 'tetrisify-music-vol');
  slider(ui.sfx, 'sfxVol', 'tetrisify-sfx-vol', 'rot');
  const tap = (el, fn) => el.addEventListener('click', e => { e.currentTarget.blur(); fn(); });
  tap($('musicPrev'), API.prev);
  tap($('musicNext'), API.next);
  tap(ui.play, API.toggleMusic);
  if (I18N) I18N.onChange(() => { fillSelect(); render(); });
  render();
  requestAnimationFrame(drawEq);
}

function fillSelect(){
  const sel = ui.select;
  sel.textContent = '';
  const g1 = document.createElement('optgroup'); g1.label = tr('sel.chain', null, 'Remix chain');
  g1.appendChild(new Option(tr('sel.auto', null, 'Auto — a new remix each level'), 'chain'));
  const g2 = document.createElement('optgroup'); g2.label = tr('sel.lock', null, 'Lock one remix');
  for (const s of STYLES){ const l = loc(s); g2.appendChild(new Option(`${l.name} · ${l.genre}`, s.id)); }
  const g3 = document.createElement('optgroup'); g3.label = tr('sel.quiet', null, 'Quiet');
  g3.appendChild(new Option(tr('sel.off', null, 'Music off (effects only)'), 'off'));
  sel.append(g1, g2, g3);
  sel.value = st.source;
  if (ui.record){
    ui.record.textContent = '';
    for (const r of RECORDS) ui.record.appendChild(new Option(recName(r), r.id));
    ui.record.value = st.record;
  }
  if (ui.song){
    ui.song.textContent = '';
    ui.song.appendChild(new Option(tr('song.shuffle', null, 'Shuffle — a new song each level'), 'shuffle'));
    for (const s of recSongs()) ui.song.appendChild(new Option(`${songName(s)} · ${songSub(s)}`, s.id));
    ui.song.value = st.song;
  }
  STYLES.forEach((s, i) => {
    const b = ui.chain.children[i]; if (!b) return;
    const l = loc(s);
    b.title = `${l.name} · ${l.genre}`;
    b.setAttribute('aria-label', tr('pill.play', { name: l.name }, `Play ${s.name}`));
  });
}

function render(){
  if (!ui) return;
  const cur = eng && eng.current();
  const s = cur ? cur.style : (wantedStyle() || selectedStyle() || STYLES[0]);
  const playing = !!cur;
  const l = loc(s);
  ui.art.textContent = l.tag;
  ui.art.style.background = `linear-gradient(135deg, ${s.colors[0]}, ${s.colors[1]})`;
  ui.art.classList.toggle('off', !playing);
  ui.track.textContent = playing ? l.name : (st.musicOn && st.source !== 'off' ? l.name : tr('music.off', null, 'Music off'));
  ui.genre.textContent = `${songName(cur ? cur.song : wantedSong())} · ${l.genre}`;
  let status;
  if (!st.musicOn || st.source === 'off') status = tr('st.fxOnly', null, 'Effects only');
  else if (st.phase === 'paused') status = tr('st.paused', null, 'Paused');
  else if ((st.phase === 'menu' || st.phase === 'over') && !st.preview) status = tr('st.title', null, 'Title theme');
  else if (st.source === 'chain' || shuffling()) status = shuffling() ? tr('st.shuffle', { level: st.level }, `Level ${st.level} · shuffle`)
    : tr('st.chain', { level: st.level, i: STYLES.indexOf(s) + 1, n: STYLES.length },
    `Level ${st.level} · remix ${STYLES.indexOf(s) + 1}/${STYLES.length}`);
  else status = tr('st.locked', null, 'Locked');
  ui.status.textContent = status;
  const active = STYLES.indexOf(s);
  [...ui.chain.children].forEach((b, i) => b.classList.toggle('on', i === active && playing));
  ui.play.textContent = st.musicOn && st.source !== 'off' ? '❚❚' : '▶';
  ui.play.setAttribute('aria-label', st.musicOn ? tr('music.turnOff', null, 'Turn music off') : tr('music.turnOn', null, 'Turn music on'));
  ui.select.value = st.source;
  if (ui.song) ui.song.value = st.song;
  if (ui.record) ui.record.value = st.record;
  ui.level.value = st.levelMode;
  ui.level.disabled = st.source !== 'chain' && !shuffling();
  ui.eq.classList.toggle('live', playing && !st.muted);
}

const eqBins = new Uint8Array(32);
function drawEq(){
  requestAnimationFrame(drawEq);
  if (!ui || !eng || document.hidden) return;
  eng.analyser.getByteFrequencyData(eqBins);
  const bars = ui.eq.children, bands = [[1, 2], [3, 5], [6, 10], [11, 20]];
  for (let i = 0; i < bars.length; i++){
    const [a, z] = bands[i]; let v = 0;
    for (let k = a; k <= z; k++) v = Math.max(v, eqBins[k]);
    bars[i].style.transform = `scaleY(${.15 + .85 * v / 255})`;
  }
}

window.TetrisifyAudio = API;
bindUI();
})();
