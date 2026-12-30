/* Algorithm Visual Lab: each lab runs the real algorithm and lets the learner step through it.
   Usage: <div class="lab" data-lab="astar"></div>   types: astar, hill, minimax, alphabeta, ga, aco, mcts */
(function () {
  var NS = 'http://www.w3.org/2000/svg';

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  // Standard control bar + display areas
  function frame(root, opts) {
    root.innerHTML = '';
    var bar = h('div', 'ctrls');
    var extra = h('span');
    bar.appendChild(extra);
    var btns = {};
    (opts.buttons || []).forEach(function (b) {
      var x = h('button', b.cls || '', b.label);
      x.addEventListener('click', b.fn);
      bar.appendChild(x);
      btns[b.key] = x;
    });
    root.appendChild(bar);
    var svgHost = h('div');
    root.appendChild(svgHost);
    var out = h('div', 'out');
    root.appendChild(out);
    var log = h('div', 'log');
    if (opts.log) root.appendChild(log);
    return { bar: bar, extra: extra, svg: svgHost, out: out, log: log, btns: btns };
  }
  function addLine(F, s) { F.log.textContent += s + '\n'; F.log.scrollTop = F.log.scrollHeight; }

  // =====================================================================
  // 1) GBFS and A* on the Romania map (graph from CS#3 slides)
  // =====================================================================
  var EDGES = [
    ['Arad','Zerind',75],['Arad','Sibiu',140],['Arad','Timisoara',118],['Zerind','Oradea',71],['Oradea','Sibiu',151],
    ['Sibiu','Fagaras',99],['Sibiu','Rimnicu',80],['Rimnicu','Pitesti',97],['Rimnicu','Craiova',146],['Craiova','Pitesti',138],
    ['Pitesti','Bucharest',101],['Fagaras','Bucharest',211],['Bucharest','Giurgiu',90],['Bucharest','Urziceni',85],
    ['Urziceni','Hirsova',98],['Hirsova','Eforie',86],['Urziceni','Vaslui',142],['Vaslui','Iasi',92],['Iasi','Neamt',87],
    ['Timisoara','Lugoj',111],['Lugoj','Mehadia',70],['Mehadia','Drobeta',75],['Drobeta','Craiova',120]
  ];
  var HEUR = {Arad:366,Bucharest:0,Craiova:160,Drobeta:242,Eforie:161,Fagaras:176,Giurgiu:77,Hirsova:151,Iasi:226,Lugoj:244,
    Mehadia:241,Neamt:234,Oradea:380,Pitesti:100,Rimnicu:193,Sibiu:253,Timisoara:329,Urziceni:80,Vaslui:199,Zerind:374};
  var POS = {Arad:[42,325],Zerind:[60,272],Oradea:[85,222],Sibiu:[170,370],Fagaras:[277,380],Rimnicu:[197,432],
    Timisoara:[45,432],Lugoj:[122,470],Mehadia:[125,522],Drobeta:[122,575],Craiova:[217,590],Pitesti:[292,487],
    Bucharest:[380,538],Giurgiu:[350,610],Urziceni:[440,510],Hirsova:[522,510],Eforie:[555,582],Vaslui:[497,385],
    Iasi:[458,305],Neamt:[385,266]};

  function neighbours(n) {
    var out = [];
    EDGES.forEach(function (e) {
      if (e[0] === n) out.push([e[1], e[2]]);
      else if (e[1] === n) out.push([e[0], e[2]]);
    });
    return out;
  }

  function runSearch(mode, start, goal) {
    var rec = {}; rec[start] = { g: 0, parent: null };
    var open = [start], closed = [], steps = [];
    function score(n) { return mode === 'astar' ? rec[n].g + HEUR[n] : HEUR[n]; }
    function sortOpen() {
      open.sort(function (a, b) { var d = score(a) - score(b); if (d) return d; return a < b ? -1 : a > b ? 1 : 0; });
    }
    function snap() {
      return open.map(function (n) { return { n: n, g: rec[n].g, h: HEUR[n], f: rec[n].g + HEUR[n] }; });
    }
    while (true) {
      if (!open.length) { steps.push({ title: 'Failure', cur: null, open: [], closed: closed.slice(), text: 'OPEN is empty: no path.' }); break; }
      sortOpen();
      var cur = open.shift();
      var why = mode === 'astar'
        ? 'lowest f = g + h = ' + rec[cur].g + ' + ' + HEUR[cur] + ' = ' + (rec[cur].g + HEUR[cur])
        : 'lowest h = ' + HEUR[cur];
      if (cur === goal) {
        var path = [], x = goal;
        while (x !== null) { path.unshift(x); x = rec[x].parent; }
        steps.push({ title: 'Goal selected', cur: cur, open: snap(), closed: closed.slice(), path: path,
          text: 'Selected ' + cur + ' (' + why + '). Goal test passes.\nPath: ' + path.join(' → ') + '\nPath cost g(goal) = ' + rec[goal].g });
        break;
      }
      closed.push(cur);
      var gen = [];
      neighbours(cur).forEach(function (p) {
        var nb = p[0], g2 = rec[cur].g + p[1];
        if (closed.indexOf(nb) > -1) return;
        if (rec[nb] === undefined || g2 < rec[nb].g) {
          rec[nb] = { g: g2, parent: cur };
          if (open.indexOf(nb) === -1) open.push(nb);
          gen.push(nb + '(g=' + g2 + ')');
        }
      });
      sortOpen();
      steps.push({ title: 'Expand ' + cur, cur: cur, open: snap(), closed: closed.slice(),
        text: 'Selected ' + cur + ' because it has the ' + why + '.' + (gen.length ? '\nGenerated / updated: ' + gen.join(', ') : '\nNo new nodes.') });
    }
    return { steps: steps, rec: rec, goal: goal };
  }

  function initAstar(root) {
    var mode = 'astar', idx = 0, run = null;
    var F = frame(root, { log: false, buttons: [
      { key: 'prev', label: '← Prev', fn: function () { if (idx > 0) { idx--; draw(); } } },
      { key: 'next', label: 'Next step →', fn: function () { if (idx < run.steps.length - 1) { idx++; draw(); } } },
      { key: 'auto', label: 'Auto-play', fn: function () { autoplay(); } },
      { key: 'reset', cls: 'alt', label: 'Reset', fn: function () { idx = 0; draw(); } }
    ] });
    var sel = h('select');
    sel.innerHTML = '<option value="astar">A* (f = g + h)</option><option value="gbfs">Greedy best-first (f = h)</option>';
    sel.addEventListener('change', function () { mode = sel.value; idx = 0; build(); });
    F.extra.appendChild(sel);
    F.extra.appendChild(h('span', 'muted', ' Start: Arad → Goal: Bucharest'));
    var timer = null;
    function autoplay() {
      if (timer) { clearInterval(timer); timer = null; return; }
      timer = setInterval(function () {
        if (idx >= run.steps.length - 1) { clearInterval(timer); timer = null; return; }
        idx++; draw();
      }, 1100);
    }
    function build() { run = runSearch(mode, 'Arad', 'Bucharest'); draw(); }
    function draw() {
      var s = run.steps[idx];
      F.svg.innerHTML = '';
      var svg = el('svg', { viewBox: '20 200 580 440' }, F.svg);
      EDGES.forEach(function (e) {
        var a = POS[e[0]], b = POS[e[1]];
        el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#94a3b8', 'stroke-width': 2 }, svg);
        el('text', { x: (a[0] + b[0]) / 2 + 4, y: (a[1] + b[1]) / 2, 'font-size': 11, fill: '#64748b' }, svg, String(e[2]));
      });
      var inClosed = {}, inOpen = {}, onPath = {};
      s.closed.forEach(function (n) { inClosed[n] = true; });
      s.open.forEach(function (o) { inOpen[o.n] = true; });
      (s.path || []).forEach(function (n) { onPath[n] = true; });
      Object.keys(POS).forEach(function (n) {
        var p = POS[n];
        var fill = '#e2e8f0', stroke = '#64748b';
        if (inOpen[n]) { fill = '#bfdbfe'; stroke = '#2563eb'; }
        if (inClosed[n]) { fill = '#bbf7d0'; stroke = '#15803d'; }
        if (s.cur === n) { fill = '#fed7aa'; stroke = '#c2410c'; }
        if (onPath[n]) { fill = '#fecaca'; stroke = '#b91c1c'; }
        el('circle', { cx: p[0], cy: p[1], r: 15, fill: fill, stroke: stroke, 'stroke-width': 2.5 }, svg);
        el('text', { x: p[0] + 18, y: p[1] - 6, 'font-size': 12, 'font-weight': 600, fill: '#1d2433' }, svg, n);
        el('text', { x: p[0] + 18, y: p[1] + 8, 'font-size': 11, fill: '#475569' }, svg, 'h=' + HEUR[n]);
      });
      var openTxt = s.open.length ? s.open.map(function (o) { return o.n + ' (g=' + o.g + ', h=' + o.h + ', f=' + o.f + ')'; }).join('; ') : '(empty)';
      F.out.textContent = 'Step ' + idx + ' of ' + (run.steps.length - 1) + ' · ' + s.title + '\n' + s.text +
        '\n\nOPEN : ' + openTxt + '\nCLOSED: ' + (s.closed.length ? s.closed.join(', ') : '(empty)');
      F.btns.next.disabled = idx >= run.steps.length - 1;
      F.btns.prev.disabled = idx === 0;
    }
    build();
  }

  // =====================================================================
  // 2) Hill climbing, plateau, random restart, local beam on a 1-D landscape
  // =====================================================================
  var LANDS = {
    peak: { name: 'Local maximum at index 5 (value 6); global maximum at index 17 (value 10)',
            v: [1,2,3,4,5,6,5,4,3,2,3,4,5,6,7,8,9,10,9,8,7] },
    plateau: { name: 'Plateau at indices 2–5 (value 3); true peak at index 8 (value 6)',
               v: [1,2,3,3,3,3,4,5,6,5,4,3,2,1] }
  };

  function hillTrace(v, start, tag) {
    var i = start, t = [], tr = [];
    t.push({ i: i, text: (tag ? tag + ' ' : '') + 'start at index ' + i + ' (value ' + v[i] + ')' });
    while (true) {
      var nb = [i - 1, i + 1].filter(function (x) { return x >= 0 && x < v.length; });
      var best = nb.reduce(function (a, b) { return v[b] > v[a] ? b : a; }, nb[0]);
      if (v[best] > v[i]) {
        i = best; t.push({ i: i, text: 'move to index ' + i + ' (value ' + v[i] + '): better neighbour' });
      } else {
        var eq = nb.some(function (x) { return v[x] === v[i]; });
        t.push({ i: i, stop: true, text: 'stop at index ' + i + ' (value ' + v[i] + '): ' +
          (eq ? 'neighbours are equal, no strictly better move (plateau or peak)' : 'no neighbour is higher (local maximum)') });
        break;
      }
    }
    return { trace: t, end: i };
  }

  function beamTrace(v, starts, k) {
    var states = starts.slice(), steps = [{ states: states.slice(), text: 'k = ' + k + ' initial states: ' + states.join(', ') }];
    while (true) {
      var cand = {};
      states.forEach(function (s) {
        [s - 1, s + 1].forEach(function (x) { if (x >= 0 && x < v.length) cand[x] = true; });
      });
      var pool = Object.keys(cand).map(Number).sort(function (a, b) { return v[b] - v[a] || a - b; });
      var next = pool.slice(0, k);
      var bestOld = Math.max.apply(null, states.map(function (s) { return v[s]; }));
      var bestNew = Math.max.apply(null, next.map(function (s) { return v[s]; }));
      if (bestNew <= bestOld) { steps.push({ states: states.slice(), stop: true, text: 'no successor is better than the best current state: stop' }); break; }
      states = next;
      steps.push({ states: states.slice(), text: 'keep best ' + k + ' successors of all states: ' + states.map(function (s) { return s + '(' + v[s] + ')'; }).join(', ') });
    }
    return steps;
  }

  function initHill(root) {
    var land = 'peak', mode = 'hill', start = 0, steps = [], idx = 0;
    var F = frame(root, { log: false, buttons: [
      { key: 'prev', label: '← Prev', fn: function () { if (idx > 0) { idx--; draw(); } } },
      { key: 'next', label: 'Next step →', fn: function () { if (idx < steps.length - 1) { idx++; draw(); } } },
      { key: 'reset', cls: 'alt', label: 'Reset', fn: function () { idx = 0; draw(); } }
    ] });
    var selL = h('select'), selM = h('select'), inp = h('input');
    selL.innerHTML = '<option value="peak">Landscape: local maximum</option><option value="plateau">Landscape: plateau</option>';
    selM.innerHTML = '<option value="hill">Hill climbing (single start)</option><option value="restart">Random restart (4 starts)</option><option value="beam">Local beam search (k = 3)</option>';
    inp.type = 'number'; inp.min = 0; inp.max = 20; inp.value = 0; inp.style.width = '70px';
    selL.onchange = function () { land = selL.value; inp.max = LANDS[land].v.length - 1; build(); };
    selM.onchange = function () { mode = selM.value; build(); };
    inp.onchange = function () { start = Math.max(0, Math.min(LANDS[land].v.length - 1, +inp.value || 0)); build(); };
    F.extra.appendChild(selL); F.extra.appendChild(selM);
    F.extra.appendChild(h('span', 'muted', ' start index: ')); F.extra.appendChild(inp);
    var info = h('div', 'muted', '');
    root.insertBefore(info, F.svg);

    function build() {
      var v = LANDS[land].v;
      info.textContent = LANDS[land].name;
      steps = [];
      if (mode === 'hill') {
        hillTrace(v, start).trace.forEach(function (t) { steps.push({ i: t.i, states: [t.i], text: t.text }); });
      } else if (mode === 'restart') {
        [0, 8, 14, 19].forEach(function (s, n) {
          if (s >= v.length) return;
          hillTrace(v, s, 'Restart ' + (n + 1) + ':').trace.forEach(function (t) { steps.push({ i: t.i, states: [t.i], text: t.text }); });
        });
        var ends = [0, 8, 14, 19].filter(function (s) { return s < v.length; }).map(function (s) { return hillTrace(v, s).end; });
        var bestEnd = ends.reduce(function (a, b) { return v[b] > v[a] ? b : a; }, ends[0]);
        steps.push({ i: bestEnd, states: [bestEnd], text: 'Best result over all restarts: index ' + bestEnd + ' (value ' + v[bestEnd] + ')' });
      } else {
        beamTrace(v, [0, 9, 19].filter(function (s) { return s < v.length; }), 3).forEach(function (t) {
          steps.push({ i: null, states: t.states, text: t.text });
        });
      }
      idx = 0; draw();
    }
    function draw() {
      var v = LANDS[land].v, n = v.length, W = 580, H = 260;
      var s = steps[idx];
      F.svg.innerHTML = '';
      var svg = el('svg', { viewBox: '0 0 ' + (W + 40) + ' ' + (H + 40) }, F.svg);
      var xs = function (i) { return 30 + i * (W / (n - 1)); };
      var ys = function (val) { return H - val * 22 + 10; };
      el('line', { x1: 30, y1: H + 10, x2: W + 10, y2: H + 10, stroke: '#cbd5e1' }, svg);
      var pts = v.map(function (val, i) { return xs(i) + ',' + ys(val); }).join(' ');
      el('polyline', { points: pts, fill: 'none', stroke: '#2563eb', 'stroke-width': 2.5 }, svg);
      v.forEach(function (val, i) {
        var active = s.states.indexOf(i) > -1;
        el('circle', { cx: xs(i), cy: ys(val), r: active ? 7 : 4, fill: active ? '#f97316' : '#94a3b8' }, svg);
        el('text', { x: xs(i) - 4, y: H + 28, 'font-size': 10, fill: '#475569' }, svg, String(i));
        el('text', { x: xs(i) - 4, y: ys(val) - 10, 'font-size': 10, fill: '#1d2433' }, svg, String(val));
      });
      F.out.textContent = 'Step ' + idx + ' of ' + (steps.length - 1) + '\n' + (s.text || '') +
        '\nCurrent state(s): ' + s.states.map(function (i) { return i + ' (value ' + v[i] + ')'; }).join(', ');
      F.btns.next.disabled = idx >= steps.length - 1;
      F.btns.prev.disabled = idx === 0;
    }
    build();
  }

  // =====================================================================
  // 3) Minimax and Alpha-Beta on explicit trees (nested arrays, MAX at root)
  // =====================================================================
  var TREES = {
    slide: { name: 'CS#7 slide tree (depth 3, 8 leaves)', t: [[[-1, 8], [-3, -1]], [[2, 1], [-3, 4]]] },
    prune: { name: 'Pruning tree: MAX root, MIN children [3,5] and [2,9]', t: [[3, 5], [2, 9]] }
  };

  function layoutTree(t) {
    var leaves = 0, pos = {}, depthOf = {};
    function walk(node, path, d) {
      depthOf[path] = d;
      if (typeof node === 'number') { pos[path] = { x: leaves, leaf: true }; leaves++; return; }
      var xs = node.map(function (c, i) { walk(c, path + '.' + i, d + 1); return pos[path + '.' + i].x; });
      pos[path] = { x: xs.reduce(function (a, b) { return a + b; }, 0) / xs.length };
    }
    walk(t, 'r', 0);
    var maxD = Math.max.apply(null, Object.keys(depthOf).map(function (k) { return depthOf[k]; }));
    Object.keys(pos).forEach(function (k) { pos[k].x = 60 + pos[k].x * (520 / Math.max(1, leaves - 1)); pos[k].y = 40 + depthOf[k] * 90; });
    return { pos: pos, depthOf: depthOf, maxD: maxD };
  }
  function childrenOf(t, path) {
    var parts = path.split('.').slice(1).map(Number), node = t;
    parts.forEach(function (i) { node = node[i]; });
    return node;
  }
  function subtreePaths(path, t) {
    var out = [path];
    var node = childrenOf(t, path);
    if (typeof node !== 'number') node.forEach(function (_, i) { out = out.concat(subtreePaths(path + '.' + i, t)); });
    return out;
  }

  function minimaxEvents(t) {
    var ev = [];
    function mm(node, path, d) {
      if (typeof node === 'number') return node;
      var isMax = d % 2 === 0;
      var vals = node.map(function (c, i) { return mm(c, path + '.' + i, d + 1); });
      var v = isMax ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      ev.push({ p: path, v: v, text: (isMax ? 'MAX' : 'MIN') + ' node: ' + (isMax ? 'max' : 'min') + '(' + vals.join(', ') + ') = ' + v });
      return v;
    }
    mm(t, 'r', 0);
    return ev;
  }

  function alphaBetaEvents(t) {
    var ev = [];
    function ab(node, path, d, alpha, beta) {
      if (typeof node === 'number') { ev.push({ p: path, v: node, a: alpha, b: beta, text: 'leaf ' + node }); return node; }
      var isMax = d % 2 === 0;
      var best = isMax ? -Infinity : Infinity;
      ev.push({ p: path, enter: true, a: alpha, b: beta, text: (isMax ? 'MAX' : 'MIN') + ' node entered with α = ' + fmt(alpha) + ', β = ' + fmt(beta) });
      for (var i = 0; i < node.length; i++) {
        var v = ab(node[i], path + '.' + i, d + 1, alpha, beta);
        if (isMax) { best = Math.max(best, v); alpha = Math.max(alpha, best); }
        else { best = Math.min(best, v); beta = Math.min(beta, best); }
        if (beta <= alpha) {
          for (var j = i + 1; j < node.length; j++) {
            ev.push({ p: path + '.' + j, pruned: true, text: 'PRUNE child ' + j + ' because β ≤ α (' + fmt(beta) + ' ≤ ' + fmt(alpha) + ')' });
          }
          break;
        }
      }
      ev.push({ p: path, v: best, done: true, a: alpha, b: beta, text: (isMax ? 'MAX' : 'MIN') + ' node returns ' + best });
      return best;
    }
    ab(t, 'r', 0, -Infinity, Infinity);
    return ev;
  }
  function fmt(x) { return x === Infinity ? '+∞' : x === -Infinity ? '−∞' : String(x); }

  function initTree(root, mode) {
    var tk = 'slide', ev = [], idx = 0, L = null;
    var F = frame(root, { log: false, buttons: [
      { key: 'prev', label: '← Prev', fn: function () { if (idx > 0) { idx--; draw(); } } },
      { key: 'next', label: 'Next step →', fn: function () { if (idx < ev.length - 1) { idx++; draw(); } } },
      { key: 'reset', cls: 'alt', label: 'Reset', fn: function () { idx = 0; draw(); } }
    ] });
    var selT = h('select');
    selT.innerHTML = '<option value="slide">' + TREES.slide.name + '</option><option value="prune">' + TREES.prune.name + '</option>';
    selT.onchange = function () { tk = selT.value; build(); };
    F.extra.appendChild(selT);
    function build() {
      var t = TREES[tk].t;
      L = layoutTree(t);
      ev = mode === 'minimax' ? minimaxEvents(t) : alphaBetaEvents(t);
      idx = 0; draw();
    }
    function draw() {
      var t = TREES[tk].t;
      var svg;
      F.svg.innerHTML = '';
      svg = el('svg', { viewBox: '0 0 620 ' + (L.maxD * 90 + 110) }, F.svg);
      // Edges
      Object.keys(L.pos).forEach(function (p) {
        if (p === 'r') return;
        var par = p.split('.').slice(0, -1).join('.');
        el('line', { x1: L.pos[par].x, y1: L.pos[par].y, x2: L.pos[p].x, y2: L.pos[p].y, stroke: '#94a3b8', 'stroke-width': 1.5 }, svg);
      });
      // Current state of each node after events up to idx
      var val = {}, active = {}, pruned = {}, cur = null;
      for (var k = 0; k <= idx; k++) {
        var e = ev[k];
        if (e.pruned) { subtreePaths(e.p, t).forEach(function (q) { pruned[q] = true; }); }
        else if (e.done) { val[e.p] = e.v; }
        else if (e.enter) { active[e.p] = true; }
        else if (e.v !== undefined && typeof e.v === 'number' && !e.done) { val[e.p] = e.v; }
        cur = e;
      }
      Object.keys(L.pos).forEach(function (p) {
        var q = L.pos[p];
        var fill = '#e2e8f0', stroke = '#64748b';
        var isMax = L.depthOf[p] % 2 === 0;
        if (isMax) fill = '#dbeafe';
        if (typeof childrenOf(t, p) === 'number') fill = '#f1f5f9';
        if (active[p]) { stroke = '#2563eb'; }
        if (pruned[p]) { fill = '#fee2e2'; stroke = '#b91c1c'; }
        if (cur && cur.p === p) { stroke = '#f97316'; }
        el('circle', { cx: q.x, cy: q.y, r: 17, fill: fill, stroke: stroke, 'stroke-width': 3 }, svg);
        var label = val[p] !== undefined ? fmt(val[p]) : (typeof childrenOf(t, p) === 'number' ? String(childrenOf(t, p)) : (isMax ? 'MAX' : 'MIN'));
        el('text', { x: q.x, y: q.y + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#1d2433' }, svg, label);
      });
      var txt = 'Step ' + idx + ' of ' + (ev.length - 1) + '\n' + (cur ? cur.text : '');
      var summary = [];
      if (mode === 'alphabeta' && cur) summary.push('Subtrees pruned so far: ' + Object.keys(pruned).filter(function (p) { return p !== 'r'; }).length + ' node(s)');
      F.out.textContent = txt + (summary.length ? '\n' + summary.join('\n') : '');
      F.btns.next.disabled = idx >= ev.length - 1;
      F.btns.prev.disabled = idx === 0;
    }
    build();
  }

  // =====================================================================
  // 4) Genetic algorithm: 4-queens (fitness = non-attacking pairs, max 6)
  // =====================================================================
  function nonAttacking(r) {
    var c = 0;
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) {
      if (r[i] !== r[j] && Math.abs(r[i] - r[j]) !== Math.abs(i - j)) c++;
    }
    return c;
  }
  function initGA(root) {
    var seed = 7, rng = mulberry32(seed), pop = [], gen = 0, logLines = [];
    var F = frame(root, { log: true, buttons: [
      { key: 'next', label: 'Next generation →', fn: function () { nextGen(); } },
      { key: 'auto', label: 'Run until solved', fn: function () { var g = 0; while (g++ < 200 && !solved()) nextGen(); } },
      { key: 'reset', cls: 'alt', label: 'Reset (new random population)', fn: function () { reset(); } }
    ] });
    var seedIn = h('input'); seedIn.type = 'number'; seedIn.value = seed; seedIn.style.width = '80px';
    seedIn.onchange = function () { seed = +seedIn.value || 1; reset(); };
    F.extra.appendChild(h('span', 'muted', 'seed ')); F.extra.appendChild(seedIn);
    F.extra.appendChild(h('span', 'muted', ' Chromosome = [row of queen in column 1..4], values 1–4'));
    function solved() { return pop.some(function (p) { return p.f === 6; }); }
    function mk() { var g = [1, 2, 3, 4].map(function () { return 1 + Math.floor(rng() * 4); }); return { g: g, f: nonAttacking(g) }; }
    function reset() {
      rng = mulberry32(seed); gen = 0; logLines = [];
      pop = [0, 1, 2, 3].map(mk);
      show('Generation 0 (initial population)', null, null);
    }
    function show(title, parents, detail) {
      var lines = [title];
      pop.forEach(function (p, i) { lines.push('  P' + (i + 1) + ' = [' + p.g.join(',') + ']  fitness = ' + p.f); });
      var best = pop.reduce(function (a, b) { return b.f > a.f ? b : a; });
      lines.push('Best fitness = ' + best.f + (best.f === 6 ? '  ← SOLUTION (no attacking pairs)' : ' (maximum possible is 6)'));
      F.out.textContent = lines.join('\n');
      if (detail) logLines.push(detail);
      F.log.textContent = logLines.join('\n\n');
    }
    function nextGen() {
      if (solved()) { show('Already solved'); return; }
      var total = pop.reduce(function (s, p) { return s + p.f; }, 0);
      function pick() {
        if (total === 0) return pop[Math.floor(rng() * pop.length)];
        var r = rng() * total, acc = 0;
        for (var i = 0; i < pop.length; i++) { acc += pop[i].f; if (r <= acc) return pop[i]; }
        return pop[pop.length - 1];
      }
      var sel = [];
      var elite = pop.reduce(function (a, b) { return b.f > a.f ? b : a; });
      var next = [{ g: elite.g.slice(), f: elite.f, tag: 'elite' }];
      var d = 'Generation ' + (gen + 1) + ' · roulette selection (total fitness ' + total + ')\n';
      while (next.length < 4) {
        var a = pick(), b = pick();
        var cut = 1 + Math.floor(rng() * 3);
        var c1 = a.g.slice(0, cut).concat(b.g.slice(cut));
        var c2 = b.g.slice(0, cut).concat(a.g.slice(cut));
        d += '  parents [' + a.g.join(',') + '] & [' + b.g.join(',') + '] cut after gene ' + cut + ' → [' + c1.join(',') + '] [' + c2.join(',') + ']';
        [c1, c2].forEach(function (c) {
          if (rng() < 0.3) {
            var pos = Math.floor(rng() * 4), nv = 1 + Math.floor(rng() * 4);
            d += '\n    mutation: gene ' + (pos + 1) + ' set to ' + nv + ' in [' + c.join(',') + ']';
            c[pos] = nv;
          }
          if (next.length < 4) next.push({ g: c, f: nonAttacking(c) });
        });
        d += '\n';
      }
      pop = next.map(function (p) { return { g: p.g, f: nonAttacking(p.g) }; });
      gen++;
      show('Generation ' + gen + ' (elitism keeps the best individual)', null, d);
    }
    reset();
  }

  // =====================================================================
  // 5) ACO on the 5-city TSP from the CS#6 worked example
  // =====================================================================
  var CITIES = [1, 2, 3, 4, 5];
  var DIST = { '1-2': 65, '1-3': 52, '1-4': 69, '1-5': 72, '2-3': 39, '2-4': 28, '2-5': 43, '3-4': 72, '3-5': 62, '4-5': 49 };
  function dist(i, j) { return DIST[Math.min(i, j) + '-' + Math.max(i, j)]; }
  function initACO(root) {
    var alpha = 0.5, beta = 0.75, rho = 0.1, Q = 100, start = 4;
    var tau = {};
    var init = { '1-2': .54, '1-3': .53, '1-4': .35, '1-5': .24, '2-3': .53, '2-4': .39, '2-5': .18, '3-4': .32, '3-5': .9, '4-5': .68 };
    Object.keys(init).forEach(function (k) { tau[k] = init[k]; });
    var mode = 'max', ant = 1, tour = [start], iter = 1, log = [], lastTour = null, pendingUpdate = false;
    var F = frame(root, { log: true, buttons: [
      { key: 'next', label: 'Next move →', fn: function () { step(); } },
      { key: 'reset', cls: 'alt', label: 'Reset', fn: function () { reset(); } }
    ] });
    var selM = h('select');
    selM.innerHTML = '<option value="max">Choose most probable city (as in CS#6 slides)</option><option value="rand">Choose by roulette probability</option>';
    selM.onchange = function () { mode = selM.value; reset(); };
    F.extra.appendChild(selM);
    F.extra.appendChild(h('span', 'muted', ' α=0.5 β=0.75 ρ=0.1 Q=100 · start city 4 · η = 1/distance'));
    var rng = mulberry32(11);
    function probs(from, visited) {
      var w = {}, sum = 0;
      CITIES.forEach(function (j) {
        if (visited.indexOf(j) > -1) return;
        var key = Math.min(from, j) + '-' + Math.max(from, j);
        var val = Math.pow(tau[key], alpha) * Math.pow(1 / dist(from, j), beta);
        w[j] = val; sum += val;
      });
      var p = {};
      Object.keys(w).forEach(function (j) { p[j] = w[j] / sum; });
      return p;
    }
    function reset() {
      tau = {}; Object.keys(init).forEach(function (k) { tau[k] = init[k]; });
      ant = 1; tour = [start]; log = []; pendingUpdate = false; rng = mulberry32(11);
      F.log.textContent = '';
      F.out.textContent = 'Ant ' + ant + ' starts at city ' + start + '. Press "Next move".';
    }
    function step() {
      if (pendingUpdate) return;
      var cur = tour[tour.length - 1];
      var unv = CITIES.filter(function (c) { return tour.indexOf(c) === -1; });
      if (!unv.length) {
        // return to start, complete tour
        var back = start, L = 0;
        var full = tour.concat([back]);
        for (var i = 0; i + 1 < full.length; i++) L += dist(full[i], full[i + 1]);
        var txt = 'Ant ' + ant + ' tour complete: ' + full.join(' → ') + '  length = ' + L + '\n';
        // evaporate then deposit (tau = (1-rho) tau + delta tau)
        Object.keys(tau).forEach(function (k) { tau[k] = (1 - rho) * tau[k]; });
        for (var j = 0; j + 1 < full.length; j++) {
          var key = Math.min(full[j], full[j + 1]) + '-' + Math.max(full[j], full[j + 1]);
          tau[key] += Q / L;
        }
        txt += 'Pheromone update: evaporate all by ρ, deposit Q/L = ' + (Q / L).toFixed(4) + ' on each edge of this tour.\n';
        Object.keys(tau).sort().forEach(function (k) { txt += '  τ' + k + ' = ' + tau[k].toFixed(4) + '\n'; });
        F.log.textContent += txt + '\n';
        ant++; tour = [start];
        F.out.textContent = txt + '\nNext: ant ' + ant + ' starts at city ' + start + '.';
        if (ant > 5) { ant = 1; iter++; F.out.textContent += '\n(iteration ' + iter + ' begins)'; }
        return;
      }
      var p = probs(cur, tour);
      var lines = 'Ant ' + ant + ' at city ' + cur + ', unvisited ' + unv.join(', ') + '\n';
      unv.forEach(function (j) { lines += '  P(' + cur + '→' + j + ') = ' + p[j].toFixed(4) + '\n'; });
      var pick;
      if (mode === 'max') { pick = unv.reduce(function (a, b) { return p[b] > p[a] ? b : a; }); }
      else { var r = rng(), acc = 0; pick = unv[unv.length - 1]; for (var q = 0; q < unv.length; q++) { acc += p[unv[q]]; if (r <= acc) { pick = unv[q]; break; } } }
      lines += '  → move to city ' + pick;
      tour.push(pick);
      F.out.textContent = lines;
    }
    reset();
  }

  // =====================================================================
  // 6) MCTS on a small game: take 1 or 2 stones, taking the last stone wins
  // =====================================================================
  function initMCTS(root) {
    var rng = mulberry32(3), c = Math.SQRT2, iters = 0;
    var rootNode;
    function other(p) { return p === 'A' ? 'B' : 'A'; }
    function moves(s) { return [1, 2].filter(function (m) { return m <= s; }); }
    function mkNode(s, mover, move, parent) {
      return { s: s, mover: mover, move: move, parent: parent, children: [], untried: moves(s).slice(), n: 0, w: 0 };
    }
    function reset() { rng = mulberry32(3); iters = 0; rootNode = mkNode(5, 'A', null, null); draw('Tree reset. Root: 5 stones, player A to move.'); }
    var F = frame(root, { log: true, buttons: [
      { key: 'next', label: 'One iteration →', fn: function () { iterate(); } },
      { key: 'ten', label: '+10 iterations', fn: function () { for (var i = 0; i < 10; i++) iterate(); } },
      { key: 'reset', cls: 'alt', label: 'Reset', fn: reset }
    ] });
    F.extra.appendChild(h('span', 'muted', ' Player A is the root mover. UCB1 constant c = √2 (supplementary formula).'));
    function ucb(child, parent) {
      return child.w / child.n + c * Math.sqrt(Math.log(parent.n) / child.n);
    }
    function iterate() {
      iters++;
      var node = rootNode, path = [rootNode], phase = [];
      // 1 Selection
      while (node.untried.length === 0 && node.children.length > 0) {
        var best = node.children.reduce(function (a, b) { return ucb(b, node) > ucb(a, node) ? b : a; });
        node = best; path.push(node);
      }
      phase.push('Selection: reached node with ' + node.s + ' stones' + (node.move ? ' (move ' + node.move + ' by ' + node.parent.mover + ')' : ' (root)'));
      // 2 Expansion
      var winner;
      if (node.s > 0 && node.untried.length) {
        var k = Math.floor(rng() * node.untried.length);
        var m = node.untried.splice(k, 1)[0];
        var child = mkNode(node.s - m, other(node.mover), m, node);
        node.children.push(child); node = child; path.push(node);
        phase.push('Expansion: added child after move ' + m + ' (' + node.s + ' stones left)');
      }
      // 3 Simulation (random playout)
      if (node.s === 0) {
        winner = node.parent.mover;
        phase.push('Simulation: terminal, no playout needed. ' + winner + ' took the last stone');
      } else {
        var s = node.s, mover = node.mover, last = null;
        while (s > 0) {
          var ms = moves(s), mm = ms[Math.floor(rng() * ms.length)];
          last = mover; s -= mm; mover = other(mover);
        }
        winner = last;
        phase.push('Simulation: random playout, ' + winner + ' takes the last stone');
      }
      // 4 Backpropagation
      path.forEach(function (x) {
        x.n++;
        if (x.parent && x.parent.mover === winner) x.w++;
      });
      phase.push('Backpropagation: updated ' + path.length + ' node(s) on the path');
      draw(phase.join('\n'));
    }
    function draw(detail) {
      var rows = rootNode.children.map(function (ch) {
        return '  move ' + ch.move + ': visits = ' + ch.n + ', wins for A-side mover = ' + ch.w + ', win rate = ' + (ch.n ? (ch.w / ch.n).toFixed(2) : '—');
      });
      var best = rootNode.children.length ? rootNode.children.reduce(function (a, b) { return b.n > a.n ? b : a; }) : null;
      F.out.textContent = 'Iterations: ' + iters + ' · root visits: ' + rootNode.n + '\n' +
        (rows.length ? rows.join('\n') : '  (no children yet)') +
        (best ? '\nMost visited move from the root (what MCTS would play): ' + best.move : '');
      F.log.textContent = detail + '\n';
    }
    reset();
  }

  // ---------- Registry ----------
  var TYPES = {
    astar: initAstar,
    hill: initHill,
    minimax: function (r) { initTree(r, 'minimax'); },
    alphabeta: function (r) { initTree(r, 'alphabeta'); },
    ga: initGA,
    aco: initACO,
    mcts: initMCTS
  };
  function initAll() {
    document.querySelectorAll('.lab[data-lab]').forEach(function (r) {
      var fn = TYPES[r.getAttribute('data-lab')];
      if (fn && !r.getAttribute('data-ready')) { fn(r); r.setAttribute('data-ready', '1'); }
    });
  }
  window.initLabs = initAll;
  document.addEventListener('DOMContentLoaded', initAll);
  if (document.readyState !== 'loading') initAll();
})();
