export const milestones = [
  [10, 'Dockside café', '码头咖啡馆'],
  [45, 'Railway station', '海边车站'],
  [100, 'Coastal train', '海岸电车'],
  [210, 'Bakery', '麦香面包房'],
  [360, 'Windmill', '山坡风车'],
  [600, 'Market', '港口集市'],
  [900, 'Bookshop', '蓝屋书店'],
  [1440, 'Hill cottages', '山间小屋'],
  [2100, 'Lighthouse', '白帆灯塔'],
  [3000, 'Ferry', '橘子号渡船'],
  [4200, 'Clock tower', '大钟楼'],
  [5400, 'Lantern festival', '海港灯会'],
];
export const DAY = 1440;
export const MAX_DAYS = 30;
export const blank = () => Array(DAY).fill(0);
export const keyOf = (d) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
export const timeOf = (d) => d.getHours() * 60 + d.getMinutes();
export const clock = (m) =>
  [Math.floor(m / 60) % 24, Math.floor(m) % 60].map((v) => String(v).padStart(2, '0')).join(':');
export const level = (s) => milestones.filter((row) => s >= row[0]).length;
export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export function seedOf(key) {
  let seed = 0;
  for (const c of key) seed = (Math.imul(seed, 31) + c.charCodeAt()) >>> 0;
  return seed;
}
export function validDay(a) {
  return Array.isArray(a) && a.length === DAY && a.every((n) => Number.isInteger(n) && n >= 0 && n <= 60);
}
export function normalize(obj) {
  const result = {};
  if (obj && typeof obj === 'object') {
    const dates = Object.keys(obj)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && validDay(obj[k]))
      .sort();
    for (const k of dates.slice(-MAX_DAYS)) result[k] = obj[k].slice();
  }
  return result;
}
export function record(days, date) {
  const key = keyOf(date),
    i = timeOf(date);
  if (!days[key]) {
    days[key] = blank();
    const old = Object.keys(days)
      .sort()
      .filter((k) => k !== key);
    while (old.length >= MAX_DAYS) delete days[old.shift()];
  }
  days[key][i] = Math.min(days[key][i] + 1, 60);
}
export function sampleDay() {
  const a = blank();
  for (const [from, to, base] of [
    [445, 502, 17],
    [550, 651, 16],
    [697, 722, 9],
    [810, 882, 16],
    [925, 984, 14],
    [1013, 1075, 16],
    [1160, 1198, 13],
    [1235, 1264, 12],
  ]) {
    for (let i = from; i < to; i++) a[i] = Math.floor(base * (0.38 + ((i * 17 + 31) % 23) / 20));
  }
  return a;
}
export function timeline(a) {
  const prefix = [0];
  for (const n of a) prefix.push(prefix.at(-1) + n);
  const first = a.findIndex((n) => n > 0),
    last = a.findLastIndex((n) => n > 0);
  const start = first < 0 ? 420 : Math.max(0, first - 2),
    end = last < 0 ? 1260 : Math.min(1440, last + 2);
  const total = prefix[DAY];
  const at = (ratio) => {
    const m = Math.max(start, Math.min(end, start + (end - start) * ratio)),
      i = Math.min(DAY - 1, Math.floor(m));
    const seconds = prefix[i] + a[i] * (m - i);
    return { minute: m, seconds, level: level(seconds), working: a[i] > 0 };
  };
  return { start, end, total, at };
}
