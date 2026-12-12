const Dial = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const STEP = 360 / NOTCHES;
  let svg, rotor, readout;
  let stepHandler = () => {};
  let pos = 0;
  let acc = 0;
  let dragging = false;
  let lastAngle = 0;

  function make(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    parent.appendChild(node);
    return node;
  }

  function angleOf(e) {
    const r = svg.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  }

  function render() {
    rotor.setAttribute('transform', `rotate(${(pos + acc) * STEP})`);
    readout.textContent = pos;
  }

  function advance(count) {
    acc += count;
    while (Math.abs(acc) >= 1) {
      const s = Math.sign(acc);
      acc -= s;
      pos = (pos + s + NOTCHES) % NOTCHES;
      stepHandler(s, pos);
    }
    render();
  }

  function build(target, handler) {
    svg = target;
    stepHandler = handler;
    svg.setAttribute('viewBox', '-124 -124 248 248');
    make('circle', { r: 116, class: 'dial-rim' }, svg);
    rotor = make('g', {}, svg);
    make('circle', { r: 104, class: 'dial-face' }, rotor);
    for (let i = 0; i < NOTCHES; i++) {
      const major = i % 5 === 0;
      const g = make('g', { transform: `rotate(${-i * STEP})` }, rotor);
      make('line', { y1: -104, y2: major ? -90 : -97, class: major ? 'tick major' : 'tick' }, g);
      if (major) make('text', { y: -78, class: 'num' }, g).textContent = i;
    }
    make('circle', { r: 26, class: 'hub' }, svg);
    readout = make('text', { class: 'readout' }, svg);
    make('polygon', { points: '-7,-124 7,-124 0,-107', class: 'index' }, svg);

    svg.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastAngle = angleOf(e);
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const a = angleOf(e);
      let d = a - lastAngle;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      lastAngle = a;
      advance((d * 180) / Math.PI / STEP);
    });
    const release = () => {
      dragging = false;
      acc = 0;
      render();
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    render();
  }

  return {
    build,
    step(s) { advance(s); },
    reset() {
      pos = 0;
      acc = 0;
      svg.classList.remove('open', 'pulse');
      render();
    },
    setLabels(show) { svg.classList.toggle('labels-off', !show); },
    setOpen() { svg.classList.add('open'); },
    flash() {
      svg.classList.add('pulse');
      setTimeout(() => svg.classList.remove('pulse'), 220);
    }
  };
})();
