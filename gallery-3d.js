// Curved image geometry adapted from the local cg-ashfall gallery.
let galleryThreePromise;
function loadGalleryThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!galleryThreePromise) {
    galleryThreePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      const timeout = setTimeout(() => script.onerror(), 8000);
      script.onload = () => { clearTimeout(timeout); resolve(window.THREE); };
      script.onerror = () => { clearTimeout(timeout); script.remove(); galleryThreePromise = null; reject(new Error('3D unavailable')); };
      document.head.appendChild(script);
    });
  }
  return galleryThreePromise;
}

function createBarapez3D(stage, sources, initialIndex) {
  const T = window.THREE;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 100);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.className = 'gallery-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.appendChild(renderer.domElement);
  const group = new T.Group();
  scene.add(group);
  const radius = 7;
  const width = 4.8;
  const height = 3.2;
  const positions = [], uvs = [], indices = [];
  const segments = 48;
  for (let y = 0; y <= 1; y++) {
    for (let x = 0; x <= segments; x++) {
      const angle = (x / segments - 0.5) * width / radius;
      positions.push(Math.sin(angle) * radius, (y - 0.5) * height, Math.cos(angle) * radius);
      uvs.push(x / segments, y);
    }
  }
  for (let x = 0; x < segments; x++) {
    const a = x, b = x + segments + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const materials = [], textures = [], images = [];
  let disposed = false;
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  let target = -initialIndex * Math.PI * 2 / sources.length;
  group.rotation.y = target;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  sources.forEach((source, index) => {
    const material = new T.MeshBasicMaterial({ color: 0xf1efe7, side: T.DoubleSide });
    materials.push(material);
    const mesh = new T.Mesh(geometry, material);
    mesh.rotation.y = index * Math.PI * 2 / sources.length;
    group.add(mesh);
    const image = new Image();
    images.push(image);
    image.onload = () => {
      if (disposed) return;
      // Fit the entire artwork inside each curved panel without cropping it.
      const canvas = document.createElement('canvas');
      canvas.width = 1200; canvas.height = 800;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f1efe7'; ctx.fillRect(0, 0, 1200, 800);
      const scale = Math.min(1200 / image.naturalWidth, 800 / image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      ctx.drawImage(image, (1200 - w) / 2, (800 - h) / 2, w, h);
      const texture = new T.CanvasTexture(canvas);
      texture.encoding = T.sRGBEncoding;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      textures.push(texture);
      material.map = texture; material.needsUpdate = true;
      draw();
      if (index === initialIndex) resolveReady();
    };
    image.onerror = () => { if (index === initialIndex) rejectReady(new Error('Image unavailable')); };
    image.src = source;
  });
  renderer.outputEncoding = T.sRGBEncoding;
  function draw() {
    if (!disposed) renderer.render(scene, camera);
  }
  function animate() {
    if (disposed) return;
    if (reducedMotion.matches) {
      group.rotation.y = target;
      draw();
      return;
    }
    gsap.to(group.rotation, {
      y: target,
      duration: 0.65,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: draw
    });
  }
  function resize() {
    const { width: w, height: h } = stage.getBoundingClientRect();
    if (!w || !h) return;
    camera.aspect = w / h;
    // Keep the front panel comfortably within narrow phone screens.
    camera.position.z = radius + Math.max(7, width / (2 * Math.tan(Math.PI / 6) * camera.aspect) * 1.15);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize(); animate();
  return {
    ready,
    entryBounds() {
      group.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const rect = stage.getBoundingClientRect();
      const points = [];
      for (let x = 0; x <= segments; x++) {
        const angle = (x / segments - 0.5) * width / radius;
        for (const y of [-height / 2, height / 2]) {
          const point = new T.Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
          point.applyMatrix4(group.matrixWorld).project(camera);
          points.push({ x: rect.left + (point.x + 1) / 2 * rect.width, y: rect.top + (1 - point.y) / 2 * rect.height });
        }
      }
      const left = Math.min(...points.map(p => p.x));
      const top = Math.min(...points.map(p => p.y));
      return { left, top, width: Math.max(...points.map(p => p.x)) - left, height: Math.max(...points.map(p => p.y)) - top };
    },
    select(index) {
      const angle = -index * Math.PI * 2 / sources.length;
      target = angle + Math.round((target - angle) / (Math.PI * 2)) * Math.PI * 2;
      animate();
    },
    scroll(delta) {
      target -= delta * 0.002;
      animate();
      const index = Math.round(-target / (Math.PI * 2 / sources.length));
      return ((index % sources.length) + sources.length) % sources.length;
    },
    dispose() {
      disposed = true;
      resolveReady();
      gsap.killTweensOf(group.rotation);
      observer.disconnect();
      images.forEach(image => { image.onload = null; image.onerror = null; image.src = ''; });
      textures.forEach(texture => texture.dispose());
      materials.forEach(material => material.dispose());
      geometry.dispose(); renderer.dispose(); renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}
