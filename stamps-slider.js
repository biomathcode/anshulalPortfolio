// Three.js port of illustrator_design 2's home panel shaders (at / Ir).
// Bend in camera space so the crest stays in the centre as sheets pass through it.
const stampVertexShader = `
  uniform float uIndex, uFold, uHover, uSpeed;
  uniform vec2 uHit;
  varying vec2 vUv;
  varying float vLight;

  void main() {
    vUv = uv;
    vec3 p = position;
    float x = clamp((modelViewMatrix * vec4(p, 1.)).x, -1., 1.);
    float arch = 1. - x * x;
    float press = max(0., 1. - distance(uv, uHit) / .35) * uHover;
    p.z += arch * .4 - min(uSpeed * .7, .1);
    p.z -= sin(uv.y * 10. + uIndex) * .01 + press * .05;
    p.y -= cos(uv.x * 10. + uIndex + 100.) * .0035;

    float curl = cos(uv.x * .4 + uv.y * 6.2831853 + uIndex * .05);
    p.z += (.4 - curl * .15) * uFold;
    p.y -= curl * .35 * uFold;
    vLight = .92 + .08 * arch - .15 * curl * uFold;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const stampFragmentShader = `
  uniform sampler2D uPreview, uNormal;
  uniform float uIndex, uFold, uHover;
  uniform vec2 uHit;
  varying vec2 vUv;
  varying float vLight;

  void main() {
    if (vUv.y - vUv.x * .04 * uFold < uFold) discard;
    float a = uIndex * 1.5707963;
    mat2 rotate = mat2(cos(a), sin(a), -sin(a), cos(a));
    vec3 paper = texture2D(uNormal, rotate * (vUv - .5) + .5).rgb;
    float press = max(0., 1. - distance(vUv, uHit) / .35) * uHover;
    vec2 sampleUv = vUv - paper.g * .008 * (1. - press);
    vec4 ink = texture2D(uPreview, sampleUv);
    ink.rgb += (1. - ink.rgb) * paper * .2;
    ink.rgb += press * paper.g * .1 - .05 * (1. - clamp(paper.g * 10., 0., 1.));
    vec2 edge = smoothstep(vec2(0.), vec2(.004), min(vUv, 1. - vUv));
    gl_FragColor = vec4(ink.rgb * vLight, ink.a * edge.x * edge.y);
  }
`;

function createStampsSlider(stage, sources, initialIndex, onIndexChange) {
  const T = window.THREE;
  const count = sources.length;
  const wrap = value => T.MathUtils.euclideanModulo(value, count);
  const distance = value => wrap(value + count / 2) - count / 2;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.z = 3;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  canvas.className = 'gallery-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const geometry = new T.PlaneGeometry(1, 1, 40, 40);
  const loader = new T.TextureLoader();
  const textures = [];
  const events = new AbortController();
  const speed = { value: 0 };
  let disposed = false;
  let progress = initialIndex;
  let target = initialIndex;
  let frame = 0;
  let lastTime = 0;
  let snapTimer;
  let pointer;
  let pressed;
  let visibleHeight;
  const height = 1.05;
  const width = height * 1122 / 1402;
  const stride = width * 1.2;
  const frontZ = .4;

  // The supplied DXT1 texture is decoded to PNG so it also works without S3TC.
  const paper = loader.load('./assets/stamps/paper-normals.png', invalidate);
  paper.flipY = false;
  const panels = sources.map((_, index) => {
    const material = new T.ShaderMaterial({
      uniforms: {
        uPreview: { value: null }, uNormal: { value: paper },
        uFold: { value: motion.matches ? 0 : 1 }, uIndex: { value: index },
        uSpeed: speed, uHover: { value: 0 }, uHit: { value: new T.Vector2(.5, .5) }
      },
      vertexShader: stampVertexShader,
      fragmentShader: stampFragmentShader,
      side: T.DoubleSide,
      transparent: true
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });

  // Only upload textures close to the viewport. Prioritise the selected artwork.
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  function load(index) {
    if (textures[index]) return;
    textures[index] = loader.load(sources[index], texture => {
      if (disposed) return;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      panels[index].material.uniforms.uPreview.value = texture;
      if (index === initialIndex) resolveReady();
      invalidate();
    }, undefined, () => {
      if (index === initialIndex) rejectReady(new Error('Stamp unavailable'));
    });
  }

  function reveal() {
    if (motion.matches) return;
    panels.forEach((panel, index) => {
      const fold = panel.material.uniforms.uFold;
      gsap.to(fold, {
        value: 0, duration: 1.1, ease: 'quart.inOut',
        delay: Math.min(.32, Math.abs(distance(index - initialIndex)) * .13),
        onUpdate: invalidate
      });
    });
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    camera.aspect = rect.width / rect.height;
    visibleHeight = Math.max(height / .81, width / (.74 * camera.aspect));
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(visibleHeight / (2 * (camera.position.z - frontZ))));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(rect.width, rect.height, false);
    invalidate();
  }

  function invalidate() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }

  // Exponential damping matches the source's 0.09 step at 60 Hz. Let the
  // renderer sleep when progress, hover and the paper deformation settle.
  function render(time) {
    frame = 0;
    if (!visibleHeight || disposed) return;
    const dt = lastTime ? Math.min(3, (time - lastTime) * .06) : 1;
    const velocity = target - progress;
    progress += velocity * (1 - Math.pow(.91, dt));
    if (motion.matches || Math.abs(target - progress) < .0002) progress = target;
    speed.value += (Math.abs(velocity) - speed.value) * (1 - Math.pow(.88, dt));
    if (motion.matches || speed.value < .0002) speed.value = 0;
    const scale = 1 + Math.min(.185, speed.value / 10);
    const halfSpan = visibleHeight * camera.aspect * .5 * camera.position.z / (camera.position.z - frontZ);
    let changing = progress !== target || speed.value > 0;
    const hit = pointer && !motion.matches ? locate(pointer) : null;
    panels.forEach((panel, index) => {
      const x = distance(index - progress) * stride;
      if (Math.abs(x) < halfSpan + stride * 1.5) load(index);
      const uniforms = panel.material.uniforms;
      panel.visible = !!uniforms.uPreview.value && Math.abs(x) < halfSpan + stride;
      if (!panel.visible) return;
      panel.position.x = x;
      panel.scale.set(width * scale, height * scale, 1);
      const over = hit?.index === index ? 1 : 0;
      if (over) uniforms.uHit.value.set(hit.u, hit.v);
      const hover = uniforms.uHover;
      hover.value += (over - hover.value) * (1 - Math.pow(.78, dt));
      if (Math.abs(over - hover.value) < .001) hover.value = over;
      else changing = true;
    });
    renderer.render(scene, camera);
    lastTime = changing ? time : 0;
    if (changing) invalidate();
  }

  function locate(event) {
    const rect = stage.getBoundingClientRect();
    const unit = visibleHeight / rect.height;
    const px = (event.clientX - rect.left - rect.width / 2) * unit;
    const py = (rect.top + rect.height / 2 - event.clientY) * unit;
    // Undo the curved sheet's perspective before converting to its local UVs.
    let factor = 1;
    for (let i = 0; i < 3; i++) {
      const z = frontZ * Math.max(0, 1 - (px * factor) ** 2);
      factor = (camera.position.z - z) / (camera.position.z - frontZ);
    }
    const sheet = Math.round(progress + px * factor / stride);
    const u = .5 + (px * factor - (sheet - progress) * stride) / width;
    const v = .5 + py * factor / height;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return { index: wrap(sheet), u, v };
  }

  function select(index) {
    clearTimeout(snapTimer);
    target += distance(index - target);
    target = Math.round(target);
    invalidate();
  }

  function scroll(delta, dragging) {
    const pxPerSlide = dragging ? stage.clientHeight * stride / visibleHeight : 520;
    target += delta / pxPerSlide;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => select(wrap(Math.round(target))), 140);
    invalidate();
    return wrap(Math.round(target));
  }

  const listen = (type, fn) => stage.addEventListener(type, fn, { signal: events.signal });
  listen('pointerdown', event => { pressed = event; });
  listen('pointermove', event => {
    if (pressed && Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) > 6) pressed = null;
    pointer = event.pointerType === 'mouse' && !event.buttons ? event : null;
    invalidate();
  });
  listen('pointerup', event => {
    const hit = pressed && locate(event);
    pressed = null;
    if (hit && hit.index !== wrap(Math.round(target))) onIndexChange(hit.index);
  });
  listen('pointerleave', () => { pointer = null; pressed = null; invalidate(); });
  listen('pointercancel', () => { pointer = null; pressed = null; invalidate(); });
  motion.addEventListener('change', () => {
    if (motion.matches) finishReveal();
    invalidate();
  }, { signal: events.signal });

  function finishReveal() {
    panels.forEach(panel => {
      const fold = panel.material.uniforms.uFold;
      gsap.killTweensOf(fold);
      fold.value = 0;
    });
  }

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  load(initialIndex);
  resize();
  return {
    ready, reveal, select, scroll,
    entryBounds() {
      const rect = stage.getBoundingClientRect();
      const w = width * rect.height / visibleHeight;
      const h = height * rect.height / visibleHeight;
      return { left: rect.left + (rect.width - w) / 2, top: rect.top + (rect.height - h) / 2, width: w, height: h };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      resolveReady();
      clearTimeout(snapTimer);
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      finishReveal();
      paper.dispose();
      textures.forEach(texture => texture.dispose());
      panels.forEach(panel => panel.material.dispose());
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
