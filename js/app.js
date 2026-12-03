(function () {
  "use strict";

  var ROUNDS = 5;
  var CHOICES = 3;
  var HISTORY_LIMIT = 25;
  var STORE_KEY = "taglineTango.v1";

  var vendors = window.TT_VENDORS || [];
  var byName = {};
  vendors.forEach(function (v) { byName[v.name] = v; });

  // ---------- storage (localStorage, falls back to memory) ----------
  var memoryStore = null;
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) return sanitize(JSON.parse(raw));
    } catch (e) { /* private mode or blocked storage */ }
    return memoryStore || { history: [], current: null };
  }
  function save(state) {
    memoryStore = state;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function sanitize(s) {
    var out = { history: [], current: null };
    if (s && Array.isArray(s.history)) {
      out.history = s.history.filter(function (h) {
        return h && typeof h.score === "number" && typeof h.at === "number";
      }).slice(-HISTORY_LIMIT);
    }
    var c = s && s.current;
    if (c && Array.isArray(c.rounds) && c.rounds.length === ROUNDS && typeof c.index === "number" &&
        c.rounds.every(function (r) {
          return byName[r.vendor] && Array.isArray(r.choices) && r.choices.every(function (n) { return byName[n]; });
        })) {
      out.current = c;
    }
    return out;
  }

  var state = load();

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function show(screen) {
    ["start", "play", "result"].forEach(function (s) { $("screen-" + s).hidden = s !== screen; });
    $("scoreboard").hidden = screen === "play" || state.history.length === 0;
    if (!$("scoreboard").hidden) renderScoreboard();
  }

  // ---------- game setup ----------
  function newGame() {
    var picks = shuffle(vendors).slice(0, ROUNDS);
    var rounds = picks.map(function (v) {
      var decoys = shuffle(vendors.filter(function (o) { return o.name !== v.name && o.slogan !== v.slogan; }))
        .slice(0, CHOICES - 1);
      return {
        vendor: v.name,
        choices: shuffle([v].concat(decoys)).map(function (o) { return o.name; }),
        pick: null
      };
    });
    state.current = { rounds: rounds, index: 0, startedAt: Date.now() };
    save(state);
    renderRound();
    show("play");
  }

  function score(game) {
    return game.rounds.filter(function (r) { return r.pick === r.vendor; }).length;
  }

  // ---------- round ----------
  function renderPips(game) {
    var pips = $("pips");
    pips.textContent = "";
    game.rounds.forEach(function (r, i) {
      var li = el("li");
      if (r.pick != null) li.className = r.pick === r.vendor ? "right" : "wrong";
      else if (i === game.index) li.className = "current";
      pips.appendChild(li);
    });
  }

  function renderRound() {
    var game = state.current;
    var round = game.rounds[game.index];
    var v = byName[round.vendor];

    $("round-label").textContent = "Round " + (game.index + 1) + " of " + ROUNDS;
    $("score-label").textContent = "Score " + score(game);
    renderPips(game);

    var tile = $("logo-tile");
    tile.className = "logo-tile " + (v.tile === "dark" ? "dark" : "light");
    var img = $("vendor-logo");
    img.src = v.logo;
    img.alt = v.name + " logo";
    $("vendor-name").textContent = v.name;

    var box = $("choices");
    box.textContent = "";
    round.choices.forEach(function (name, i) {
      var b = el("button", "choice");
      b.type = "button";
      b.dataset.name = name;
      b.appendChild(el("span", "key", String(i + 1)));
      b.appendChild(el("span", "text", byName[name].slogan));
      b.addEventListener("click", function () { choose(name); });
      box.appendChild(b);
    });

    $("feedback").textContent = "";
    $("feedback").className = "feedback";
    $("btn-next").hidden = true;

    if (round.pick != null) {
      revealRound(round, false);
    } else {
      var first = box.querySelector(".choice");
      if (first && document.activeElement && document.activeElement.tagName === "BUTTON") first.focus();
    }
  }

  function choose(name) {
    var game = state.current;
    if (!game) return;
    var round = game.rounds[game.index];
    if (round.pick != null) return;
    round.pick = name;
    save(state);
    revealRound(round, true);
  }

  function revealRound(round, focusNext) {
    var game = state.current;
    var right = round.pick === round.vendor;
    Array.prototype.forEach.call($("choices").children, function (b) {
      var n = b.dataset.name;
      b.disabled = true;
      if (n === round.vendor) b.classList.add("correct");
      else if (n === round.pick) b.classList.add("wrong");
      else b.classList.add("dim");
      if (n !== round.vendor) b.appendChild(el("span", "owner", byName[n].name));
    });
    var fb = $("feedback");
    fb.className = "feedback " + (right ? "good" : "bad");
    fb.textContent = right ? "Nailed it. +1 point" : "Not quite. That was " + byName[round.pick].name + "'s slogan.";
    $("score-label").textContent = "Score " + score(game);
    renderPips(game);

    var next = $("btn-next");
    next.textContent = game.index === ROUNDS - 1 ? "See my score" : "Next vendor";
    next.hidden = false;
    if (focusNext) next.focus();
  }

  function nextRound() {
    var game = state.current;
    if (!game) return;
    if (game.rounds[game.index].pick == null) return;
    if (game.index < ROUNDS - 1) {
      game.index += 1;
      save(state);
      renderRound();
    } else {
      finish();
    }
  }

  // ---------- results ----------
  var MESSAGES = [
    "Two left feet. The expo floor awaits your return.",
    "One good step. Time for another lap of the booths.",
    "Finding the rhythm. Keep swiping those badges.",
    "Solid moves. You clearly visited a few booths.",
    "Smooth! Almost a perfect routine.",
    "Perfect tango. You read every booth on the floor."
  ];

  function finish() {
    var game = state.current;
    var s = score(game);
    state.history.push({
      at: Date.now(),
      score: s,
      total: ROUNDS,
      rounds: game.rounds.map(function (r) { return { vendor: r.vendor, right: r.pick === r.vendor }; })
    });
    state.history = state.history.slice(-HISTORY_LIMIT);
    state.current = null;
    save(state);
    renderResult(state.history[state.history.length - 1], game);
    show("result");
    $("btn-again").focus();
  }

  function renderResult(entry, game) {
    $("final-score").textContent = entry.score;
    $("result-message").textContent = MESSAGES[Math.max(0, Math.min(MESSAGES.length - 1, entry.score))];
    var recap = $("recap");
    recap.textContent = "";
    game.rounds.forEach(function (r) {
      var right = r.pick === r.vendor;
      var li = el("li");
      li.appendChild(el("span", "mark " + (right ? "right" : "wrong"), right ? "✓" : "✗"));
      var body = el("div");
      body.appendChild(el("div", "who", r.vendor));
      body.appendChild(el("div", "said", "“" + byName[r.vendor].slogan + "”"));
      li.appendChild(body);
      recap.appendChild(li);
    });
  }

  // ---------- scoreboard ----------
  function fmtWhen(ts) {
    var d = new Date(ts);
    try {
      return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    } catch (e) { return d.toISOString().slice(0, 16).replace("T", " "); }
  }

  function renderScoreboard() {
    var h = state.history;
    if (!h.length) return;
    var scores = h.map(function (x) { return x.score; });
    var best = Math.max.apply(null, scores);
    var avg = scores.reduce(function (a, b) { return a + b; }, 0) / scores.length;
    $("sb-last").textContent = scores[scores.length - 1] + "/" + ROUNDS;
    $("sb-best").textContent = best + "/" + ROUNDS;
    $("sb-avg").textContent = avg.toFixed(1);
    $("sb-games").textContent = String(h.length);

    var list = $("sb-history");
    list.textContent = "";
    var bestMarked = false;
    h.slice(-10).reverse().forEach(function (g) {
      var li = el("li");
      if (!bestMarked && g.score === best) { li.className = "best"; bestMarked = true; }
      li.appendChild(el("span", "when", fmtWhen(g.at)));
      var dots = el("span", "dots");
      dots.setAttribute("aria-hidden", "true");
      for (var i = 0; i < (g.total || ROUNDS); i++) dots.appendChild(el("i", i < g.score ? "on" : ""));
      li.appendChild(dots);
      li.appendChild(el("span", "pts", g.score + "/" + (g.total || ROUNDS)));
      list.appendChild(li);
    });
  }

  // ---------- wiring ----------
  function goHome() {
    $("btn-resume").hidden = !state.current;
    $("btn-start").textContent = state.current ? "New game" : (state.history.length ? "Play again" : "Start dancing");
    show("start");
  }

  $("btn-start").addEventListener("click", newGame);
  $("btn-again").addEventListener("click", newGame);
  $("btn-resume").addEventListener("click", function () { renderRound(); show("play"); });
  $("btn-next").addEventListener("click", nextRound);
  $("btn-clear").addEventListener("click", function () {
    if (!window.confirm("Clear your Tagline Tango score history?")) return;
    state.history = [];
    save(state);
    $("scoreboard").hidden = true;
    if (!$("screen-start").hidden) goHome();
  });

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || $("screen-play").hidden || !state.current) return;
    var round = state.current.rounds[state.current.index];
    if (round.pick == null && /^[1-9]$/.test(e.key)) {
      var name = round.choices[Number(e.key) - 1];
      if (name) { e.preventDefault(); choose(name); }
    }
  });

  if (vendors.length < CHOICES || vendors.length < ROUNDS) {
    document.body.textContent = "Not enough vendors configured.";
    return;
  }
  goHome();
})();
