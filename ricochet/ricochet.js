(function () {
  'use strict';
  var N = 7, S = 48, NS = 'http://www.w3.org/2000/svg';
  // . empty  # wall  E emitter (beam goes right)  H heart  / \ turnable mirror  a fixed /  b fixed \
  var LEVELS = [
    ['...\\..H', '.......', '.......', 'E..\\...', '.......', '.......', '.......'],
    ['.....H.', '.......', '.......', '...#...', '.......', '.......', 'E.\\..b.'.replace('b', '.')].map(function (r, i) { return r; }),
    ['E../...', '.......', '.#.....', '.\\.\\...', '.......', '..#....', './....H']
  ];
  // level 2 is built below so it reads clearly
  LEVELS[1] = ['.....H.', '.......', '.......', '..\\..\\.', '.......', '...#.b.', 'E.\\....'];
  var HINTS = [
    'follow the beam from the left until it leaves the board. that is where it goes wrong.',
    'a mirror turns the beam 90 degrees. / and \\ turn it different ways. flip the mirror where the beam first goes wrong.',
    'work backwards from the heart. which way must the last mirror send the beam, and where must it be coming from?'
  ];
  var lv = 0, grid = null, solved = false, board = document.getElementById('board');
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  function load(i) {
    lv = i; solved = false;
    grid = LEVELS[i].map(function (r) { return r.split(''); });
    $('lv').textContent = 'lock ' + (i + 1) + ' of ' + LEVELS.length;
    $('status').textContent = 'tap the pink mirrors.';
    $('nextlv').hidden = true; board.classList.remove('win');
    draw();
  }
  function trace() {
    var x = 0, y = 0, dx = 1, dy = 0, pts = [], win = false, steps = 0;
    for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) if (grid[yy][xx] === 'E') { x = xx; y = yy; }
    pts.push([x * S + S / 2, y * S + S / 2]);
    while (steps++ < 200) {
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= N || y >= N) { pts.push([x * S + S / 2 - dx * S / 2, y * S + S / 2 - dy * S / 2]); break; }
      var c = grid[y][x], px = x * S + S / 2, py = y * S + S / 2;
      if (c === '#') { pts.push([px - dx * S / 2, py - dy * S / 2]); break; }
      if (c === 'H') { pts.push([px, py]); win = true; break; }
      if (c === '/' || c === 'a') { pts.push([px, py]); var t = dx; dx = -dy; dy = -t; }
      else if (c === '\\' || c === 'b') { pts.push([px, py]); var t2 = dx; dx = dy; dy = t2; }
    }
    return { pts: pts, win: win };
  }
  function draw() {
    board.innerHTML = '';
    for (var i = 0; i <= N; i++) { el('line', { class: 'g', x1: i * S, y1: 0, x2: i * S, y2: N * S }, board); el('line', { class: 'g', x1: 0, y1: i * S, x2: N * S, y2: i * S }, board); }
    var tr = trace();
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var c = grid[y][x], cx = x * S + S / 2, cy = y * S + S / 2;
      if (c === '#') el('rect', { class: 'w', x: x * S + 2, y: y * S + 2, width: S - 4, height: S - 4 }, board);
      if (c === 'E') el('polygon', { class: 'em', points: (cx - 14) + ',' + (cy - 12) + ' ' + (cx + 8) + ',' + cy + ' ' + (cx - 14) + ',' + (cy + 12) }, board);
    }
    el('polyline', { class: 'beam', points: tr.pts.map(function (p) { return p.join(','); }).join(' ') }, board);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var m = grid[y][x]; cx = x * S + S / 2; cy = y * S + S / 2;
      if (m === 'H') el('path', { class: 'heart', d: 'M' + cx + ',' + (cy + 15) + ' C' + (cx - 24) + ',' + (cy - 2) + ' ' + (cx - 12) + ',' + (cy - 20) + ' ' + cx + ',' + (cy - 7) + ' C' + (cx + 12) + ',' + (cy - 20) + ' ' + (cx + 24) + ',' + (cy - 2) + ' ' + cx + ',' + (cy + 15) + 'z' }, board);
      if (m === '/' || m === '\\') {
        el('circle', { class: 'ring', cx: cx, cy: cy, r: 21 }, board);
        var a = m === '/' ? [cx - 15, cy + 15, cx + 15, cy - 15] : [cx - 15, cy - 15, cx + 15, cy + 15];
        el('line', { class: 'mr', x1: a[0], y1: a[1], x2: a[2], y2: a[3] }, board);
        var h = el('rect', { class: 'hit', x: x * S, y: y * S, width: S, height: S, 'data-m': x + ',' + y, role: 'button', tabindex: 0, 'aria-label': 'mirror at column ' + (x + 1) + ' row ' + (y + 1) + ', currently ' + (m === '/' ? 'forward slash' : 'back slash') }, board);
        h.addEventListener('click', flip.bind(null, x, y));
        h.addEventListener('keydown', function (xx, yy, e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(xx, yy); } }.bind(null, x, y));
      }
      if (m === 'a' || m === 'b') { var f = m === 'a' ? [cx - 15, cy + 15, cx + 15, cy - 15] : [cx - 15, cy - 15, cx + 15, cy + 15]; el('line', { class: 'mf', x1: f[0], y1: f[1], x2: f[2], y2: f[3] }, board); }
    }
    if (tr.win && !solved) won();
    else if (!tr.win) { board.classList.remove('win'); }
  }
  function flip(x, y) {
    if (solved) return;
    grid[y][x] = grid[y][x] === '/' ? '\\' : '/';
    draw();
  }
  function won() {
    solved = true; board.classList.add('win');
    if (lv < LEVELS.length - 1) { $('status').textContent = 'the lock clicks. one down.'; $('nextlv').hidden = false; }
    else { $('status').textContent = 'the last lock clicks open.'; setTimeout(open, 900); }
  }
  function open() { AR.save('p8', '1'); $('game').hidden = true; $('done').hidden = false; $('done').scrollIntoView({ block: 'start' }); }
  $('nextlv').addEventListener('click', function () { load(lv + 1); });
  $('reset').addEventListener('click', function () { if (!solved || lv === LEVELS.length - 1) load(lv); else load(lv); });
  var hn = 0;
  $('hintbtn').addEventListener('click', function () {
    var p = document.createElement('p'); p.textContent = 'hint: ' + HINTS[Math.min(lv, HINTS.length - 1)];
    $('hintbtn').parentNode.insertBefore(p, $('hintbtn')); hn++; if (hn >= 4) $('hintbtn').hidden = true;
  });
  window.AR_RICOCHET = { levels: LEVELS, N: N };
  if (AR.load('p8') === '1') { $('game').hidden = true; $('done').hidden = false; } else load(0);

  // visualiser for the song
  var song = $('song'), cv = $('vis'), ctx = cv.getContext('2d'), an = null, data = null, raf = 0;
  function bars() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (an) an.getByteFrequencyData(data);
    var n = 32, w = cv.width / n;
    for (var i = 0; i < n; i++) {
      var v = an ? data[Math.floor(i * data.length / (n * 2))] / 255 : 0.08, h = Math.max(3, v * cv.height);
      ctx.fillStyle = i % 2 ? '#ff2f6d' : '#ffd23f'; ctx.fillRect(i * w + 2, cv.height - h, w - 4, h);
    }
    raf = requestAnimationFrame(bars);
  }
  song.addEventListener('play', function () {
    try {
      if (!an) { var AC = window.AudioContext || window.webkitAudioContext, c = new AC(), src = c.createMediaElementSource(song); an = c.createAnalyser(); an.fftSize = 256; data = new Uint8Array(an.frequencyBinCount); src.connect(an); an.connect(c.destination); }
    } catch (e) { an = null; }
    cancelAnimationFrame(raf); bars();
  });
  song.addEventListener('pause', function () { cancelAnimationFrame(raf); });
  song.addEventListener('ended', function () { cancelAnimationFrame(raf); });
  bars(); cancelAnimationFrame(raf);
})();
