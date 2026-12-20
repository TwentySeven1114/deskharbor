export const fish = [
  ['Sun sardine', '日光沙丁鱼', '#e9b44e'],
  ['Mint carp', '薄荷鲤鱼', '#35b398'],
  ['Cherry snapper', '樱花鲷', '#ff7860'],
  ['Moon mackerel', '月光鲭鱼', '#8190da'],
  ['Reef puffer', '礁石河豚', '#c48346'],
  ['Starfish', '小星星海星', '#e68fb2'],
];
export function fishIcon(i) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 28;
  const ctx = c.getContext('2d'),
    col = fish[i][2];
  const rows =
    i === 5
      ? [
          '     x     ',
          '    xox    ',
          '    xox    ',
          'xxxxoooxxxx',
          ' xooooooox ',
          '  xo.o.ox  ',
          '   xooox   ',
          '  xooxoox  ',
          '  xox xox  ',
          '  xx   xx  ',
        ]
      : [
          '     xxx     ',
          '    xoooox   ',
          '  xxxxooox  x',
          ' xoooooooo xx',
          'xwo.ooooooxox',
          'xwoooowwooxox',
          ' xwwwwwwooxox',
          '  xxxxxxox xx',
          '      xxx   x',
        ];
  rows.forEach((row, y) =>
    [...row].forEach((pixel, x) => {
      if (pixel === ' ') return;
      ctx.fillStyle = { x: '#213c51', o: col, w: '#ffe7b3', '.': '#152732' }[pixel];
      ctx.fillRect(x * 2 + 3, y * 2 + 5, 2, 2);
    }),
  );
  return c;
}
