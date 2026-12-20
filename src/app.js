import { paint, WIDTH, HEIGHT } from './world.js';
import {
  sampleDay,
  blank,
  clock,
  seedOf,
  level,
  timeline,
  milestones,
  timeOf,
  keyOf,
  normalize,
  record,
} from './day.js';
import { movie } from './movie.js';
import { fish, fishIcon } from './fish.js';

const $ = (id) => document.getElementById(id);
const host = document.documentElement.hasAttribute('data-desktop') ? window.chrome?.webview : null;
const post = (text) => host?.postMessage(text);
const e = (tag, cls = '', text = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};
const text = (id, s) => ($(id).textContent = s);
const show = (id, v) => ($(id).hidden = !v);
const press = (id, b) => $(id).setAttribute('aria-pressed', String(b));
const icons = {
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  down: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  export: 'M12 15V3m-5 5 5-5 5 5M4 12v8h16v-8',
  date: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  book: 'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15',
  play: 'M7 4l13 8-13 8Z',
  pause: 'M8 5v14m8-14v14',
  pin: 'M8 3h8l-1 8 4 4H5l4-4ZM12 15v7',
  close: 'M5 5l14 14M19 5 5 19',
  expand: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  shrink: 'M10 4v6H4m10-6v6h6M10 20v-6H4m10 6v-6h6',
  tray: 'M5 15h14',
  rewind: 'M4 5v7h7M4 12a8 8 0 1 1 2 6',
};
const icon = (name) =>
  '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="' +
  (name === 'pause' ? 4 : 2) +
  '" stroke-linejoin="round" stroke-linecap="round" fill="' +
  (name === 'play' ? 'currentColor' : 'none') +
  '" aria-hidden="true"><path d="' +
  icons[name] +
  '"/></svg>';
for (const n of document.querySelectorAll('[data-i]')) n.innerHTML = icon(n.dataset.i);
const originals = new Map([...document.querySelectorAll('[data-zh]')].map((n) => [n, n.textContent]));
function load(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem('harbor-' + k)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(k, v) {
  try {
    localStorage.setItem('harbor-' + k, JSON.stringify(v));
  } catch {
    notify(t('Local storage unavailable', '本地存储不可用'));
  }
}
const hasZh = /^zh/.test(navigator.language);
let zh = location.hash === '#zh' || (location.hash !== '#en' && load('zh', hasZh));
const t = (en, cn) => (zh ? cn : en);
const demo = sampleDay(),
  ctx = $('scene').getContext('2d', { alpha: false });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let history = host ? {} : normalize(load('days', {})),
  caught = host ? 0 : load('fish', 0) & 63;
let today = keyOf(new Date()),
  choice = host ? 'today' : 'demo',
  mini = !!host,
  paused = false,
  pinned = true;
let progress = host ? 1 : 0.55,
  playing = !host && !reduce,
  live = !!host,
  activity = false,
  used = false;
let track = timeline(demo),
  ani = 0,
  last = performance.now(),
  prevUI = -1000,
  prevPaint = -1000;
let exporting = false,
  msgTimer,
  cycleEnd = 0,
  started = !!host;
const dateKey = () => (choice === 'today' ? today : choice);
const dt = () => (choice === 'demo' ? demo : history[dateKey()] || blank());
const seed = () => (choice === 'demo' ? 75 : seedOf(dateKey()));
const duration = (s) => {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60),
    ss = s % 60,
    h = Math.floor(m / 60);
  if (h) return h + t(' h ', ' 小时 ') + (m % 60) + t(' min', ' 分');
  return (m ? m + t(' min ', ' 分 ') : '') + ss + t(' s', ' 秒');
};
function notify(s) {
  text('status', s);
  show('status', true);
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => show('status', false), 3100);
}
function tip(id, label) {
  $(id).title = label;
  $(id).setAttribute('aria-label', label);
}
function control(id, name, label) {
  $(id).innerHTML = icon(name);
  tip(id, label);
}
function addOptions() {
  const list = $('day');
  list.replaceChildren(new Option(t('Sample day', '示例日'), 'demo'), new Option(t('Today', '今天'), 'today'));
  for (const k of Object.keys(history).sort().reverse()) {
    if (k !== today) list.add(new Option(k, k));
  }
  list.value = choice;
}
function redrawTicks() {
  const points = dt(),
    total = track.end - track.start;
  const ticks = $('ticks');
  ticks.replaceChildren();
  for (let i = 0; i < 68; i++) {
    const start = track.start + Math.floor((i * total) / 68);
    const end = track.start + Math.ceil(((i + 1) * total) / 68);
    const b = e('b');
    b.style.height = 3 + Math.round(10 * Math.sqrt(Math.max(...points.slice(start, end)) / 60)) + 'px';
    ticks.append(b);
  }
}
function refresh() {
  track = timeline(dt());
  if (!mini) redrawTicks();
  prevUI = -1000;
}
function updateOptions() {
  control(
    'play',
    playing ? 'pause' : 'play',
    playing ? t('Pause replay', '暂停回放') : t('Play replay', '播放回放'),
  );
  control(
    'pauseMini',
    paused ? 'play' : 'pause',
    paused ? t('Resume counting', '继续统计') : t('Pause counting', '暂停统计'),
  );
  control('pin', 'pin', t('Always on top', '置顶'));
  press('pin', pinned);
  control(
    'resize',
    mini ? 'expand' : 'shrink',
    mini ? t('Open dashboard', '展开面板') : t('Mini mode', '桌面小窗'),
  );
  control('tray', 'tray', t('Hide to tray', '最小化至托盘'));
  control('quit', 'close', t('Quit', '退出'));
  tip('cat', t('Click to fish. Click again when the float dips.', '点击抛竿，浮标下沉时再点一次收竿'));
  tip('grip', t('Drag to move', '拖动小窗'));
  show('pause', choice === 'today');
  text('pause', paused ? t('Resume counting', '继续统计') : t('Pause counting', '暂停统计'));
  text(
    'today',
    choice !== 'today'
      ? t('Start my harbor', '开始建我的小镇')
      : live
        ? t('Try a sample day', '体验示例日')
        : t('Back to live', '返回实时小镇'),
  );
  text(
    'notice',
    choice === 'demo'
      ? t(
          'Illustrated sample day. Drag the timeline or tap the orange cat on the pier.',
          '当前为示例日。拖动时间轴试试，也可以点码头的橘猫钓鱼。',
        )
      : choice !== 'today'
        ? t('A saved day. Replay it or export a GIF.', '这是已保存的一天，可回放或导出 GIF。')
        : host
          ? t(
              'Each second with input grows the town. Activity continues in the tray.',
              '每个有输入的秒钟都会建设小镇，隐藏至托盘后继续统计。',
            )
          : t(
              'Web edition counts activity only on this page. Windows edition works across apps.',
              '网页版只累计本页活动。Windows 版可在其他应用工作时继续建设。',
            ),
  );
  prevUI = -1000;
}
function setDay(k, run = false) {
  choice = k;
  live = k === 'today' && !run;
  progress = live ? 1 : 0;
  if (live && !started) {
    started = true;
    used = false;
  }
  playing = run;
  cycleEnd = 0;
  addOptions();
  refresh();
  updateOptions();
}
function localize() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  for (const [node, original] of originals) node.textContent = zh ? node.dataset.zh : original;
  addOptions();
  updateOptions();
  ui(state());
}
function selectLive() {
  setDay('today');
}
function state() {
  if (!live) return track.at(progress);
  const d = new Date(),
    n = track.total;
  return { minute: timeOf(d) + d.getSeconds() / 60, seconds: n, level: level(n), working: activity && !paused };
}
function ui(s) {
  const next = milestones[s.level],
    prev = milestones[s.level - 1];
  const goal = next ? next[0] : 0,
    base = prev?.[0] || 0;
  const pct = next ? Math.min(1, (s.seconds - base) / (goal - base)) : 1;
  const item = next ? next[zh ? 2 : 1] : t('All built', '全部建成');
  const status = paused ? t('Paused', '已暂停') : activity ? t('Building', '施工中') : t('Resting', '休息中');
  if (host) text('miniTime', clock(timeOf(new Date())));
  if (mini) {
    text('miniState', status);
    text('miniNext', item + (next ? ' · ' + duration(Math.ceil(goal - s.seconds)) : ''));
    $('tinyBar').style.width = pct * 100 + '%';
    return;
  }
  text('badge', choice === 'demo' ? t('Sample day', '示例日') : live ? status : t('Replay', '回放'));
  text('dayName', choice === 'demo' ? t('Gull Bay', '海鸥湾') : dateKey());
  text(
    'headline',
    choice === 'demo'
      ? t('A harbor that grows as you work.', '你在工作，小镇在长大。')
      : live
        ? t('Your harbor today', '今天的摸鱼小镇')
        : t('One day by the sea', '海边的一天'),
  );
  text('clock', clock(s.minute));
  text('position', live ? t('Live', '实时') : clock(track.start) + ' – ' + clock(track.end));
  text('duration', duration(s.seconds));
  text('count', s.level + ' / ' + milestones.length);
  text('nextLabel', next ? t('Next · ', '下一站 · ') + item : item);
  text('remaining', next ? duration(Math.ceil(goal - s.seconds)) : t('Festival!', '灯会开幕！'));
  $('bar').style.width = pct * 100 + '%';
  $('scrub').value = Math.round(progress * 1000);
  [...$('ticks').children].forEach((x, i) => x.classList.toggle('on', i < progress * 68));
  for (const id of ['play', 'scrub', 'rewind']) $(id).disabled = !track.total;
  $('gif').disabled = exporting || !track.total;
}
function loop(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!reduce || playing) ani += elapsed * (playing ? 1.35 : 1);
  if (playing) {
    if (progress < 1) progress = Math.min(1, progress + elapsed / 25);
    else if (choice === 'demo') {
      cycleEnd += elapsed;
      if (cycleEnd >= 3) {
        cycleEnd = 0;
        progress = 0;
      }
    } else {
      playing = false;
      updateOptions();
    }
  }
  const interval = playing || activity || fishing ? 100 : reduce ? 1000 : mini ? 300 : 150;
  if (!document.hidden && (now - prevPaint >= interval || prevUI < 0)) {
    const s = state();
    paint(ctx, { ...s, t: ani, seed: seed(), bite: fishing === 2 });
    if (now - prevUI > 120 || prevUI < 0) {
      ui(s);
      prevUI = now;
    }
    prevPaint = now;
  }
  setTimeout(() => requestAnimationFrame(loop), Math.max(16, interval - 18));
}
$('day').onchange = (event) => setDay(event.target.value, event.target.value !== 'today');
$('today').onclick = () => (live ? setDay('demo', true) : selectLive());
$('scrub').oninput = (event) => {
  live = false;
  playing = false;
  progress = +event.target.value / 1000;
  updateOptions();
};
$('play').onclick = () => {
  live = false;
  if (progress >= 1) progress = 0;
  playing = !playing;
  cycleEnd = 0;
  updateOptions();
};
$('rewind').onclick = () => setDay(choice, true);
$('language').onclick = () => {
  zh = !zh;
  if (host) post('lang:' + (zh ? 'zh' : 'en'));
  else save('zh', zh);
  localize();
};
function togglePause() {
  if (host) post('pause');
  else {
    paused = !paused;
    activity = false;
    used = false;
    updateOptions();
  }
}
$('pause').onclick = togglePause;
$('pauseMini').onclick = togglePause;
function checkDay(k) {
  if (k !== today) {
    today = k;
    activity = false;
    addOptions();
    refresh();
  }
}
if (!host) {
  for (const evt of ['keydown', 'pointerdown', 'pointermove', 'wheel']) {
    window.addEventListener(
      evt,
      () => {
        if (started && !paused && !document.hidden) used = true;
      },
      { passive: true },
    );
  }
  setInterval(() => {
    const d = new Date();
    checkDay(keyOf(d));
    activity = used && !paused && !document.hidden;
    used = false;
    if (activity) {
      record(history, d);
      save('days', history);
      if (choice === 'today') refresh();
    }
  }, 1000);
}
function modal(title, ...nodes) {
  text('title', title);
  $('content').replaceChildren(...nodes);
  $('dialog').showModal();
}
$('close').onclick = () => $('dialog').close();
$('help').onclick = () =>
  modal(
    t('Life in DeskHarbor', '小镇玩法'),
    ...[
      t(
        'Start your own harbor. A café opens after 10 active seconds, the train arrives after 100, and the festival starts after 90 active minutes. Every local day gets a fresh town.',
        '开始自己的小镇。活跃 10 秒开咖啡馆，100 秒开通电车，累计 90 分钟举办灯会。每天零点开一座新镇。',
      ),
      t(
        'The Windows widget samples the time of the last session input once a second. Typing and moving the mouse both count. No keystrokes, window titles or screenshots are collected.',
        'Windows 小窗每秒查看一次当前会话上次输入的时间。打字、移动鼠标都可以建设。不会收集按键内容、窗口标题或屏幕截图。',
      ),
      t(
        'The web edition only notices activity here after you start. Up to 30 active days are kept locally as minute totals. Pause counting whenever you want.',
        '网页版在开始后只统计本页活动。按分钟汇总，最多在本地保留 30 个有记录的日期，可随时暂停。',
      ),
      t(
        'The orange cat on the pier likes fishing. Tap to cast, then tap again when the float dips. See your catches in Town guide.',
        '点码头的橘猫抛竿，等浮标下沉时再点一下收竿。建设图鉴里可以查看捕获的鱼。',
      ),
      t(
        'Replay interpolates within each minute. GIFs show the selected day’s activity pattern and local times. Only share them if you are comfortable with that.',
        '回放根据每分钟的统计还原进度。GIF 会展示所选日期的活动节奏和本地时间，分享前请确认。',
      ),
    ].map((s) => e('p', '', s)),
    clearButton(),
  );
function clearButton() {
  const b = e('button', 'soft', t('Erase local activity and catches', '清除本地活动和鱼获'));
  b.onclick = () => {
    if (
      !confirm(t('Delete all saved days and catches on this device?', '确定删除此设备保存的全部日期和鱼获？'))
    )
      return;
    if (host) post('erase');
    else {
      history = {};
      caught = 0;
      save('days', history);
      save('fish', caught);
    }
    clearTimeout(fishTimer);
    fishing = 0;
    show('meow', false);
    used = false;
    $('dialog').close();
    setDay('today');
  };
  return b;
}
// The guide uses crops of the same pixel art shown on the waterfront.
$('tour').onclick = () => {
  const root = e('div', 'list'),
    city = e('canvas');
  city.width = WIDTH;
  city.height = HEIGHT;
  paint(city.getContext('2d'), { minute: 930, level: 12, t: 0, seed: 75 });
  const points = [
    [106, 154],
    [170, 146],
    [136, 117],
    [61, 151],
    [35, 82],
    [279, 158],
    [235, 151],
    [120, 100],
    [425, 105],
    [143, 213],
    [209, 72],
    [77, 153],
  ];
  const s = state();
  milestones.forEach(([n, en, cn], i) => {
    const tile = e('section', 'medal' + (s.level <= i ? ' locked' : ''));
    const cv = e('canvas');
    cv.width = 48;
    cv.height = 42;
    cv.getContext('2d').drawImage(city, points[i][0] - 24, points[i][1] - 21, 48, 42, 0, 0, 48, 42);
    tile.append(cv, e('strong', '', t(en, cn)), e('small', '', (s.level > i ? '✓ ' : '') + duration(n)));
    root.append(tile);
  });
  const collection = e('div', 'list');
  fish.forEach(([en, cn], i) => {
    const own = caught & (1 << i),
      tile = e('section', 'medal' + (own ? '' : ' locked'));
    tile.append(
      fishIcon(i),
      e('strong', '', own ? t(en, cn) : '???'),
      e('small', '', own ? t('Caught', '已捕获') : t('Find the cat', '找橘猫钓鱼')),
    );
    collection.append(tile);
  });
  modal(
    t('Town guide', '建设图鉴'),
    root,
    e('h3', '', t('Catches', '码头鱼获') + ' · ' + (caught.toString(2).split('1').length - 1)),
    collection,
  );
};
let fishing = 0,
  fishTimer;
function speak(message, ms) {
  clearTimeout(fishTimer);
  text('meow', message);
  show('meow', true);
  if (ms) fishTimer = setTimeout(() => show('meow', false), ms);
}
$('cat').onclick = () => {
  if (fishing === 0) {
    fishing = 1;
    speak(t('Wait for a bite…', '等鱼上钩…'));
    fishTimer = setTimeout(
      () => {
        fishing = 2;
        speak(t('Bite! Tap now!', '咬钩了！快点！'));
        fishTimer = setTimeout(() => {
          fishing = 0;
          speak(t('It got away!', '溜走啦！'), 1800);
        }, 2300);
      },
      1100 + Math.random() * 2400,
    );
  } else if (fishing === 1) {
    fishing = 0;
    speak(t('Too soon!', '收竿太早啦！'), 1500);
  } else {
    const id = Math.floor(Math.random() * fish.length);
    caught |= 1 << id;
    if (host) post('fish:' + caught);
    else save('fish', caught);
    fishing = 0;
    speak('＋ ' + fish[id][zh ? 1 : 0], 2600);
  }
};
$('gif').onclick = async () => {
  if (exporting || !track.total) return;
  exporting = true;
  $('gif').disabled = true;
  const selected = choice,
    key = dateKey(),
    savedSeed = seed(),
    snapshot = track;
  const fn = 'DeskHarbor-' + key + '.gif';
  try {
    const blob = await movie(
      snapshot,
      savedSeed,
      (i, n) => {
        text('status', t('Drawing frames · ', '绘制回放中 · ') + Math.round((i / n) * 100) + '%');
        clearTimeout(msgTimer);
        show('status', true);
      },
      selected,
    );
    if (host) {
      const reader = new FileReader();
      reader.onload = () => post('gif:' + fn + ',' + reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
      show('status', false);
    } else {
      const a = e('a');
      a.href = URL.createObjectURL(blob);
      a.download = fn;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 45000);
      notify(t('GIF ready', 'GIF 已生成'));
    }
  } catch (err) {
    console.error(err);
    notify(t('Could not make GIF', 'GIF 导出失败'));
  } finally {
    exporting = false;
    $('gif').disabled = !track.total;
  }
};
function compact(value) {
  mini = value;
  document.body.classList.toggle('mini', mini);
  show('miniFoot', mini);
  if (mini) selectLive();
  else {
    refresh();
    updateOptions();
  }
}
function nativeMessage({ data: m }) {
  switch (m.type) {
    case 'init':
      history = normalize(m.days);
      today = m.date;
      caught = m.fish & 63;
      zh = m.lang ? m.lang === 'zh' : hasZh;
      paused = m.paused;
      pinned = m.pin;
      compact(m.mini);
      localize();
      selectLive();
      break;
    case 'tick':
      checkDay(m.date);
      activity = m.active;
      if (m.count > 0) {
        if (!history[today]) {
          history[today] = blank();
          history = normalize(history);
        }
        history[today][m.minute] = m.count;
        if (choice === 'today') refresh();
      }
      break;
    case 'mode':
      compact(m.mini);
      break;
    case 'prefs':
      paused = m.paused;
      pinned = m.pin;
      activity = false;
      updateOptions();
      break;
    case 'saved':
      notify(m.ok ? t('GIF saved', 'GIF 已保存') : t('Could not save GIF', 'GIF 保存失败'));
      break;
    case 'error':
      notify(t('Local save failed. Check free disk space.', '本地保存失败，请检查可用空间。'));
      break;
  }
}
if (host) {
  document.body.classList.add('native');
  show('window', true);
  show('github', false);
  show('win', false);
  show('compactBtn', true);
  for (const id of ['grip', 'stage'])
    $(id).onpointerdown = (evt) => {
      if (evt.button === 0 && (id === 'grip' || mini) && !evt.target.closest('button')) post('drag');
    };
  for (const id of ['pin', 'tray', 'quit', 'resize']) $(id).onclick = () => post(id);
  $('compactBtn').onclick = () => post('resize');
  host.addEventListener('message', nativeMessage);
  post('ready');
}
localize();
refresh();
requestAnimationFrame(loop);
