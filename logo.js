(() => {
  function initializeLogo() {
    const link = document.querySelector('.home-logo');
    const svg = link?.querySelector('.curious-logo');
    if (!svg) return;
    const character = svg.querySelector('.curious-logo-character');
    const anchor = svg.querySelector('.curious-logo-eye-anchor');
    const eye = svg.querySelector('.curious-logo-sclera');
    const blinkGroup = svg.querySelector('.curious-logo-blink');
    const pupil = svg.querySelector('.curious-logo-pupil');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const current = { x: 12, y: -2, lean: 0, shift: 0 };
    const target = { ...current };
    let frame = 0;
    let lastTime = 0;
    let idleTimer;
    let blinkTimer;
    let blinking = false;

    function draw(time) {
      frame = 0;
      const elapsed = lastTime ? Math.min(3, (time - lastTime) * 0.06) : 1;
      let moving = false;
      for (const key of ['x', 'y', 'lean', 'shift']) {
        const ease = key === 'x' || key === 'y' ? 0.16 : 0.08;
        current[key] += (target[key] - current[key]) * (1 - Math.pow(1 - ease, elapsed));
        if (Math.abs(target[key] - current[key]) < 0.01) current[key] = target[key];
        else moving = true;
      }
      pupil.setAttribute('cx', current.x.toFixed(2));
      pupil.setAttribute('cy', current.y.toFixed(2));
      character.setAttribute('transform', `translate(${current.shift.toFixed(2)} 0) rotate(${current.lean.toFixed(2)} 130 215)`);
      lastTime = moving ? time : 0;
      if (moving) frame = requestAnimationFrame(draw);
    }

    function animate() {
      if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
    }

    function track(event) {
      if (reduced.matches || document.hidden) return;
      const matrix = anchor.getScreenCTM();
      if (!matrix || !matrix.a || !matrix.d) return;
      const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const rect = eye.getBoundingClientRect();
      const dx = event.clientX - rect.left - rect.width / 2;
      const dy = event.clientY - rect.top - rect.height / 2;
      const sensitivity = Math.max(120, Math.min(innerWidth, innerHeight) * 0.32);
      const factor = Math.min(1, Math.hypot(dx, dy) / sensitivity);
      const angle = Math.atan2(local.y, local.x);
      const lean = Math.max(-1, Math.min(1, dx / (innerWidth * 0.45)));
      target.x = Math.cos(angle) * (33 - 10.2 - 1.6) * factor;
      target.y = Math.sin(angle) * (18.5 - 10.2 - 1.6) * factor;
      target.lean = lean * 2.8;
      target.shift = lean * 3.5;
      animate();
    }

    function blink() {
      if (blinking || reduced.matches || document.hidden) return;
      blinking = true;
      blinkGroup.classList.add('is-blinking');
      blinkTimer = setTimeout(() => {
        blinkGroup.classList.remove('is-blinking');
        blinkTimer = setTimeout(() => { blinking = false; }, 110);
      }, 125);
    }

    function scheduleBlink() {
      clearTimeout(idleTimer);
      if (reduced.matches || document.hidden) return;
      idleTimer = setTimeout(() => { blink(); scheduleBlink(); }, 3600 + Math.random() * 4200);
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      clearTimeout(idleTimer);
      clearTimeout(blinkTimer);
      blinking = false;
      blinkGroup.classList.remove('is-blinking');
    }

    window.addEventListener('pointermove', track, { passive: true });
    window.addEventListener('pointerdown', track, { passive: true });
    document.addEventListener('pointerout', event => {
      if (event.relatedTarget) return;
      Object.assign(target, { x: 12, y: -2, lean: 0, shift: 0 });
      animate();
    }, { passive: true });
    link.addEventListener('click', blink);
    link.addEventListener('keydown', event => {
      if (event.key === ' ') { event.preventDefault(); blink(); }
    });
    reduced.addEventListener('change', () => {
      pause();
      Object.assign(target, { x: 12, y: -2, lean: 0, shift: 0 });
      Object.assign(current, target);
      draw(0);
      scheduleBlink();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else { animate(); scheduleBlink(); }
    });
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', () => { animate(); scheduleBlink(); });
    scheduleBlink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeLogo, { once: true });
  else initializeLogo();
})();
