(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = 'tumbler.v1';
  const defaults = { unlocked: 1, best: {}, muted: false, flash: false };
  const total = LEVELS.length;
  const store = load();
  let level = 0;
  let stage = 0;
  let lastDir = 0;
  let passed = false;
  let misses = 0;
  let startedAt = 0;
  let solved = false;

  function load() {
    try {
      return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return Object.assign({}, defaults);
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch (e) {
      return;
    }
  }

  const dist = (a, b) => {
    const d = Math.abs(a - b);
    return Math.min(d, NOTCHES - d);
  };
  const needDir = () => (stage % 2 === 0 ? 1 : -1);
  const fmt = (ms) => `${(ms / 1000).toFixed(1)} s`;

  function renderStatus() {
    const pins = LEVELS[level].pins;
    $('status').textContent = solved
      ? 'Open'
      : `Pin ${stage + 1} of ${pins.length} \u2014 turn ${needDir() === 1 ? 'right' : 'left'}`;
    const list = $('pins');
    list.innerHTML = '';
    pins.forEach((_, i) => {
      const li = document.createElement('li');
      if (i < stage) li.className = 'set';
      list.appendChild(li);
    });
  }

  function renderLevels() {
    const nav = $('levels');
    nav.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = i + 1;
      b.setAttribute('aria-label', L.name);
      b.title = i < store.unlocked ? L.name : 'Open the previous safe to unlock this one';
      b.disabled = i >= store.unlocked;
      if (i === level) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => loadLevel(i));
      nav.appendChild(b);
    });
  }

  function renderToggles() {
    $('mute').textContent = store.muted ? 'Sound off' : 'Sound on';
    $('mute').setAttribute('aria-pressed', String(store.muted));
    $('flash').textContent = store.flash ? 'Flash cue on' : 'Flash cue off';
    $('flash').setAttribute('aria-pressed', String(store.flash));
  }

  function loadLevel(i) {
    level = i;
    stage = 0;
    lastDir = 0;
    passed = false;
    misses = 0;
    startedAt = 0;
    solved = false;
    Dial.reset();
    Dial.setLabels(LEVELS[i].labels);
    $('result').hidden = true;
    const best = store.best[i];
    $('hint').textContent =
      `Drag the dial or use the arrow keys. Best on the ${LEVELS[i].name}: ${best ? fmt(best.ms) : 'none yet'}.`;
    renderStatus();
    renderLevels();
  }

  function finish() {
    solved = true;
    const ms = performance.now() - startedAt;
    const prev = store.best[level];
    if (!prev || ms < prev.ms) store.best[level] = { ms, misses };
    store.unlocked = Math.max(store.unlocked, Math.min(level + 2, total));
    save();
    Sound.open();
    Dial.setOpen();
    renderStatus();
    renderLevels();
    $('r-title').textContent = `${LEVELS[level].name} open`;
    $('r-time').textContent = fmt(ms);
    $('r-misses').textContent = misses;
    $('r-best').textContent = fmt(store.best[level].ms);
    $('next').hidden = level + 1 >= total;
    setTimeout(() => {
      if (!solved) return;
      $('result').hidden = false;
      $('replay').focus();
    }, 700);
  }

  function reverse(prevDir, from) {
    const pins = LEVELS[level].pins;
    const wasPassed = passed;
    passed = false;
    if (prevDir !== needDir() || !wasPassed) return false;
    if (dist(from, pins[stage]) <= 1) {
      stage++;
      if (stage === pins.length) {
        finish();
        return true;
      }
      Sound.set();
    } else {
      misses++;
      stage = 0;
      Sound.rattle();
    }
    renderStatus();
    return false;
  }

  function onStep(dir, n) {
    if (solved) return;
    if (!startedAt) startedAt = performance.now();
    if (lastDir && dir !== lastDir) {
      if (reverse(lastDir, (n - dir + NOTCHES) % NOTCHES)) return;
    }
    lastDir = dir;
    if (dir !== needDir()) {
      Sound.tick(0);
      return;
    }
    const L = LEVELS[level];
    const d = dist(n, L.pins[stage]);
    if (d === 0) {
      passed = true;
      Sound.thunk();
      if (navigator.vibrate) navigator.vibrate(25);
      if (store.flash) Dial.flash();
    } else if (L.cue && d <= L.cue) {
      Sound.tick(1 - d / (L.cue + 1));
    } else {
      Sound.tick(0);
    }
  }

  Dial.build($('dial'), onStep);
  renderToggles();

  $('begin').addEventListener('click', () => {
    $('start').hidden = true;
    Sound.setMuted(store.muted);
    loadLevel(Math.min(store.unlocked, total) - 1);
    if (!Sound.start()) {
      store.flash = true;
      save();
      renderToggles();
      $('hint').textContent = 'This browser cannot play audio, so the flash cue is on.';
    }
  });

  $('mute').addEventListener('click', () => {
    store.muted = !store.muted;
    Sound.setMuted(store.muted);
    save();
    renderToggles();
  });

  $('flash').addEventListener('click', () => {
    store.flash = !store.flash;
    save();
    renderToggles();
  });

  $('replay').addEventListener('click', () => loadLevel(level));
  $('next').addEventListener('click', () => loadLevel(level + 1));

  document.addEventListener('keydown', (e) => {
    if (!$('start').hidden || !$('result').hidden) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); Dial.step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); Dial.step(-1); }
  });

  loadLevel(0);
})();
