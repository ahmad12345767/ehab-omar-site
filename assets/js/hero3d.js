/* The hero compass, rendered live with WebGL (three.js).
   The model comes from Blender (tools/compass_scene.py --glb). Its motion is the same path the Blender scene
   used, but computed continuously from the scroll position and eased every frame, so it moves like butter.
   The DOM layers (the pencil line, the ink, the ring) are drawn from the same eased value, so they stay in sync. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const H = window.EOHero;
const canvas = document.querySelector('[data-compass3d]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (H && canvas) start();

/* a photo studio for the chrome to mirror: dark walls, a big overhead softbox and two strip lights */
function studio() {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: 0x8a8d94, side: THREE.BackSide })));
  // a soft gradient softbox above (bright in the middle, falling off to the edges), so flat chrome shows a band, not a flat white
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#000'); gr.addColorStop(.35, '#fff'); gr.addColorStop(.6, '#fff'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const box = new THREE.Mesh(new THREE.PlaneGeometry(7, 16), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(2.6, 2.6, 2.6), side: THREE.DoubleSide }));
  box.position.set(-7.5, 11.6, -1); box.lookAt(-7.5, 0, -1); box.rotation.z = .35; env.add(box);
  const panel = (w, h, pos, I) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(I, I, I), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(2.2, 14, [-11.6, 3, -4], 2.2);    // key strip, left
  panel(1.6, 14, [11.6, 4, 5], 1.4);      // fill strip, right
  panel(14, 1.6, [0, 3, -11.6], 1.0);     // back strip
  panel(5, 5, [6, 11.6, -6], .9);        // small top-right card for a second highlight
  return env;
}

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.02).texture;

  /* Blender space: Z up. The camera hangs 18 units above the page, looking straight down. */
  const space = new THREE.Group();
  space.rotation.x = -Math.PI / 2;
  scene.add(space);
  const rig = new THREE.Group();
  space.add(rig);
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 200);
  camera.position.set(0, 18, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  /* light: a soft key from the top left that throws the shadow onto the page, and a cool rim */
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-7, 16, -9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  key.shadow.radius = 22;
  key.shadow.blurSamples = 32;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdde6ff, .55);
  rim.position.set(9, 6, 8);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: .13 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  let ready = false;
  new GLTFLoader().load('assets/compass/compass.glb', g => {
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material;
      m.envMapIntensity = 1;
      if (m.anisotropy) m.anisotropy = 0;          // brushed effect needs tangents the model doesn't carry
      if (m.name === 'Satin') { m.roughness = .26; m.color.set(0xb9bec8); }
    });
    rig.add(g.scene);
    ready = true;
    canvas.classList.add('is-ready');
  });

  /* ---------------------------------------------------------------- the path (same as the Blender scene) */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const eo = t => 1 - Math.pow(1 - clamp(t), 3);
  const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const D = Math.PI / 180;
  const START = [3.4, -2.2, 7.6], PRESENT = [-1.5, -2.65, 6.0], OUT = [-15, 2.5, 9], LEAN = -34;

  function pose(f, time, px, py) {
    const tIn = eo((f - 1) / 33), tLand = eio((f - 44) / 14), tDraw = eio((f - 58) / 46), tOut = eio((f - 104) / 16);
    let x = lerp(START[0], PRESENT[0], tIn), y = lerp(START[1], PRESENT[1], tIn), z = lerp(START[2], PRESENT[2], tIn);
    const live = 1 - tLand;                                   // floating and following the mouse until it lands
    z += live * (.16 * Math.sin(time * 1.1) + .06 * Math.sin(time * 2.3));
    x = lerp(x, 0, tLand); y = lerp(y, 0, tLand); z = lerp(z, 0, tLand);
    let tilt = lerp(lerp(-62, -90, tIn), LEAN, tLand);
    let spin = lerp(lerp(38, 0, tIn), 0, tLand);
    let roll = lerp(lerp(-24, 0, tIn), 0, tLand);
    let theta = 360 * tDraw;
    tilt += live * (py * 6 + 1.5 * Math.sin(time * .9));
    roll += live * (px * 7);
    spin += live * (1.2 * Math.sin(time * .7));
    if (f > 104) {
      x = lerp(0, OUT[0], tOut); y = lerp(0, OUT[1], tOut); z = lerp(0, OUT[2], tOut);
      tilt = lerp(LEAN, -80, tOut); roll = lerp(0, 20, tOut); theta = 360 + 40 * tOut;
    }
    // phones: start lower, clear of the headline, and rise into place
    const drop = H.dropWorld ? H.dropWorld * (1 - ss((f - 1) / 39)) : 0;
    rig.position.set(x, y - drop, z);
    rig.rotation.set(tilt * D, roll * D, (spin + theta) * D, 'ZYX');     // Blender XYZ euler
    rig.visible = f < 119.5;
  }

  /* ---------------------------------------------------------------- size: the drawn circle lands where the page expects it */
  function resize() {
    const L = H.layout();
    renderer.setSize(L.vw, L.vh, false);
    camera.aspect = L.vw / L.vh;
    camera.fov = 2 * Math.atan((3 * L.vh / 2) / (L.r * 18)) / D;   // radius 3 at the page == L.r pixels
    camera.updateProjectionMatrix();
    H.dropWorld = L.portrait ? (0.34 * L.vh) * (3 / L.r) : 0;
  }
  resize();
  addEventListener('resize', resize);

  /* ---------------------------------------------------------------- loop */
  let cur = H.target, last = performance.now(), visible = true, mx = 0, my = 0, px = 0, py = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    cur += (H.target - cur) * (1 - Math.exp(-dt * (reduced ? 30 : 7)));
    if (Math.abs(H.target - cur) < 1e-5) cur = H.target;
    px += (mx - px) * (1 - Math.exp(-dt * 4)); py += (my - py) * (1 - Math.exp(-dt * 4));
    const f = 1 + 119 * clamp(cur / .5);
    if (ready) { pose(f, reduced ? 0 : now / 1000, px, py); renderer.render(scene, camera); }
    H.renderDOM(cur);
  }
  requestAnimationFrame(tick);
  H.engine = true;            // from now on this loop drives the page layers too (eased)
}
