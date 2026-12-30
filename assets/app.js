/* Shared app logic: navigation, search, progress, bookmarks, explain-again, quizzes */
(function () {
  var PAGES = [
    {f:'index.html', t:'Dashboard', g:'Start'},
    {f:'syllabus.html', t:'Complete Syllabus', g:'Start'},
    {f:'s1-foundations.html', t:'1. Foundations & Agents', g:'Chapters'},
    {f:'s2-search.html', t:'2. Problem Solving & Informed Search', g:'Chapters'},
    {f:'s3-heuristics.html', t:'3. Heuristic Functions', g:'Chapters'},
    {f:'s4-local-search.html', t:'4. Local Search', g:'Chapters'},
    {f:'s5-ga-aco.html', t:'5. Genetic Algorithm & ACO', g:'Chapters'},
    {f:'s6-nas-neat.html', t:'6. NAS & Neuroevolution', g:'Chapters'},
    {f:'s7-minimax.html', t:'7. Adversarial Search & Minimax', g:'Chapters'},
    {f:'s8-alphabeta-mcts.html', t:'8. Static Eval, Alpha-Beta & MCTS', g:'Chapters'},
    {f:'lab.html', t:'Algorithm Visual Lab', g:'Tools'},
    {f:'practice.html', t:'Practice Arena', g:'Tools'},
    {f:'mock.html', t:'Mock Examination', g:'Tools'},
    {f:'pyq.html', t:'Question Bank & PYQs', g:'Tools'},
    {f:'formulas.html', t:'Formula Sheet', g:'Tools'},
    {f:'revision.html', t:'Quick Revision', g:'Tools'}
  ];
  var CHAPTERS = PAGES.filter(function (p) { return /^s\d-/.test(p.f); });

  var SEARCH = [
    ['Agents, PEAS, environment types','s1-foundations.html'],['Four perspectives of AI, Turing test','s1-foundations.html'],
    ['Problem formulation, state space, 8-puzzle','s2-search.html'],['Uninformed vs informed search, BFS, DFS, UCS, IDS','s2-search.html'],
    ['Greedy best-first search, A*, f = g + h','s2-search.html'],['OPEN and CLOSED lists, optimality of A*','s2-search.html'],
    ['Admissible and consistent heuristics','s3-heuristics.html'],['Relaxed problems, pattern databases, effective branching factor','s3-heuristics.html'],
    ['Learning heuristics, neural network heuristic','s3-heuristics.html'],
    ['Hill climbing, random restart, stochastic hill climbing','s4-local-search.html'],['Local beam search, online search agents','s4-local-search.html'],
    ['Local maxima, plateaus, ridges','s4-local-search.html'],
    ['Genetic algorithm, selection, crossover, mutation','s5-ga-aco.html'],['Ant colony optimization, pheromone, TSP','s5-ga-aco.html'],
    ['Neural architecture search, NEAT, DeepNEAT, CoDeepNEAT','s6-nas-neat.html'],['Innovation numbers, speciation, blueprints and modules','s6-nas-neat.html'],
    ['Adversarial search, MAX, MIN, game tree, minimax','s7-minimax.html'],['Utility values, zero-sum games','s7-minimax.html'],
    ['Static evaluation function','s8-alphabeta-mcts.html'],['Alpha-beta pruning, move ordering','s8-alphabeta-mcts.html'],
    ['Monte Carlo tree search, UCB, selection, expansion, simulation, backpropagation','s8-alphabeta-mcts.html'],
    ['Sample paper questions','pyq.html'],['Quiz questions and practice tests','practice.html'],
    ['Formulas: A*, GA, ACO, minimax, UCB','formulas.html']
  ];

  var KEY = 'aci.progress', SCORES = 'aci.scores', WEAK = 'aci.weak', MARKS = 'aci.bookmarks';
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  window.ACI = { load: load, save: save };

  var here = (location.pathname.split('/').pop() || 'index.html');
  if (!PAGES.some(function (p) { return p.f === here; })) here = 'index.html';

  // ---------- Navigation ----------
  var progress = load(KEY, {});
  var nav = document.getElementById('nav');
  if (nav) {
    var html = '<h1>ACI Learning Platform</h1><div class="sub">AIMLCZG557 · Mid-sem EC2 (CS#1–8)</div>' +
      '<input id="q" placeholder="Search topics…" aria-label="Search">' +
      '<div id="search-results"></div>';
    var lastG = '';
    PAGES.forEach(function (p) {
      if (p.g !== lastG) { html += '<div class="group">' + p.g + '</div>'; lastG = p.g; }
      var tick = progress[p.f] && progress[p.f].done ? '<span class="tick">✓</span>' : '';
      html += '<a href="' + p.f + '" class="' + (p.f === here ? 'here' : '') + '">' + tick + p.t + '</a>';
    });
    nav.innerHTML = html;
    var inp = document.getElementById('q');
    inp.addEventListener('input', function () {
      var v = inp.value.trim().toLowerCase(), out = document.getElementById('search-results');
      if (!v) { out.innerHTML = ''; return; }
      var hits = SEARCH.filter(function (s) { return s[0].toLowerCase().indexOf(v) > -1; }).slice(0, 8);
      out.innerHTML = hits.map(function (h) { return '<a href="' + h[1] + '">' + h[0] + '</a>'; }).join('') || '<div class="muted">No match</div>';
    });
  }

  // ---------- Visit tracking and completion ----------
  progress[here] = progress[here] || { visited: false, done: false };
  progress[here].visited = true;
  save(KEY, progress);

  var cb = document.getElementById('complete-btn');
  if (cb) {
    var paint = function () {
      var done = progress[here] && progress[here].done;
      cb.textContent = done ? '✓ Chapter marked complete (click to undo)' : 'Mark chapter complete';
      cb.className = done ? 'good' : '';
    };
    cb.addEventListener('click', function () {
      progress[here].done = !progress[here].done; save(KEY, progress); paint();
      location.reload();
    });
    paint();
  }

  var pct = document.getElementById('overall-progress');
  if (pct) {
    var done = CHAPTERS.filter(function (c) { return progress[c.f] && progress[c.f].done; }).length;
    pct.style.width = Math.round(done / CHAPTERS.length * 100) + '%';
    var lbl = document.getElementById('overall-label');
    if (lbl) lbl.textContent = done + ' of ' + CHAPTERS.length + ' chapters marked complete';
  }

  // ---------- Bookmarks ----------
  var marks = load(MARKS, []);
  var bm = document.getElementById('bookmark-btn');
  if (bm) {
    var paintBm = function () {
      var on = marks.indexOf(here) > -1;
      bm.textContent = on ? '★ Bookmarked' : '☆ Bookmark this page';
      bm.className = 'bookmark';
    };
    bm.addEventListener('click', function () {
      var i = marks.indexOf(here);
      if (i > -1) marks.splice(i, 1); else marks.push(here);
      save(MARKS, marks); paintBm();
    });
    paintBm();
  }
  var bmList = document.getElementById('bookmark-list');
  if (bmList) {
    bmList.innerHTML = marks.length ? marks.map(function (m) {
      var p = PAGES.filter(function (x) { return x.f === m; })[0];
      return '<li><a href="' + m + '">' + (p ? p.t : m) + '</a></li>';
    }).join('') : '<li class="muted">No bookmarks yet.</li>';
  }

  // ---------- Previous / next ----------
  var pager = document.getElementById('pager');
  if (pager) {
    var idx = PAGES.map(function (p) { return p.f; }).indexOf(here);
    var prev = PAGES[idx - 1], next = PAGES[idx + 1];
    pager.innerHTML = (prev ? '<a href="' + prev.f + '">← ' + prev.t + '</a>' : '<span></span>') +
      (next ? '<a href="' + next.f + '" style="text-align:right">' + next.t + ' →</a>' : '<span></span>');
  }

  // ---------- Explain again ----------
  document.querySelectorAll('.explain-again > button').forEach(function (b) {
    b.addEventListener('click', function () {
      var box = b.parentElement;
      box.classList.toggle('open');
      b.textContent = box.classList.contains('open') ? 'Hide simpler explanation' : 'Explain again (simpler)';
    });
  });

  // ---------- Quizzes ----------
  var bank = window.QUIZ_BANK || {};
  function renderQuiz(root) {
    var key = root.getAttribute('data-quiz');
    var qs = bank[key];
    if (!qs || !qs.length) { root.innerHTML = '<div class="muted">No questions for this set yet.</div>'; return; }
    var answers = {};
    var html = '';
    qs.forEach(function (q, i) {
      var src = q.src ? '<span class="src src-' + (q.srcType || 'slide') + '">' + q.src + '</span>' : '';
      html += '<div class="qbox" data-i="' + i + '"><div class="q">' + (i + 1) + '. ' + src + q.q + '</div>';
      q.opts.forEach(function (o, j) {
        html += '<label><input type="radio" name="' + key + i + '" value="' + j + '"> ' + o + '</label>';
      });
      html += '<div class="fb hide"></div></div>';
    });
    html += '<button class="check-all">Check all answers</button><button class="alt reset">Reset</button><div class="score"></div>';
    root.innerHTML = html;

    root.querySelectorAll('.qbox').forEach(function (box) {
      box.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('change', function () { answers[box.getAttribute('data-i')] = +inp.value; });
      });
    });

    root.querySelector('.check-all').addEventListener('click', function () {
      var score = 0, weak = load(WEAK, {});
      qs.forEach(function (q, i) {
        var box = root.querySelector('.qbox[data-i="' + i + '"]');
        var fb = box.querySelector('.fb');
        var chosen = answers[i];
        if (chosen === undefined) { fb.className = 'fb no'; fb.innerHTML = 'Not answered.'; fb.classList.remove('hide'); return; }
        var ok = chosen === q.a;
        if (ok) score++; else if (q.sec) weak[q.sec] = (weak[q.sec] || 0) + 1;
        fb.className = 'fb ' + (ok ? 'ok' : 'no');
        fb.innerHTML = '<b>' + (ok ? 'Correct.' : 'Not quite.') + '</b> ' + q.why;
      });
      save(WEAK, weak);
      var s = root.querySelector('.score');
      s.textContent = 'Score: ' + score + ' / ' + qs.length + ' (' + Math.round(score / qs.length * 100) + '%)';
      var all = load(SCORES, {});
      all[key] = { score: score, total: qs.length, date: new Date().toISOString() };
      save(SCORES, all);
    });
    root.querySelector('.reset').addEventListener('click', function () { renderQuiz(root); });
  }
  document.querySelectorAll('.quiz[data-quiz]').forEach(renderQuiz);

  // Scores and weak topics panel (practice / mock pages)
  var sc = document.getElementById('score-summary');
  if (sc) {
    var all = load(SCORES, {}), weak = load(WEAK, {});
    var rows = Object.keys(all).map(function (k) {
      return '<tr><td>' + k + '</td><td>' + all[k].score + ' / ' + all[k].total + '</td><td>' + new Date(all[k].date).toLocaleString() + '</td></tr>';
    }).join('') || '<tr><td colspan="3" class="muted">No attempts yet.</td></tr>';
    var wk = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; }).map(function (k) {
      return '<li>' + k + ': ' + weak[k] + ' wrong</li>';
    }).join('') || '<li class="muted">No weak topics recorded yet.</li>';
    sc.innerHTML = '<table><tr><th>Quiz</th><th>Score</th><th>When</th></tr>' + rows + '</table><h3>Weak topics</h3><ul>' + wk + '</ul>' +
      '<button class="alt" id="reset-scores">Clear saved scores</button>';
    document.getElementById('reset-scores').addEventListener('click', function () {
      save(SCORES, {}); save(WEAK, {}); location.reload();
    });
  }
})();
