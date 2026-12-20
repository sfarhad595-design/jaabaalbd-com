/* Dining-space studio plan. 1 unit = 1 ft. X = long axis (0..20 ft = 12 tiles x 20in), Z = width, Y = up.
   Fixture positions are estimates read from the photos. */
(function () {
  const $ = (id) => document.getElementById(id);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { $('err').style.display = 'flex'; return; }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  $('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0a09);

  const TILE = 20 / 12, L = 20, H = 9.5;
  let W = 7 * TILE;
  const DEV = [
    { n: 'ফোন 0.5x (আলট্রা-ওয়াইড) · 13mm eq', eq: 13, ap: 0.1, mm: 13 }, { n: 'ফোন 1x (মেইন) · 24mm eq', eq: 24, ap: 0.1, mm: 16 },
    { n: 'ফোন 2x · 48mm eq', eq: 48, ap: 0.12, mm: 32 }, { n: 'FX30 + 16mm (≈24mm eq)', eq: 24, ap: 0.8, mm: 16 },
    { n: 'FX30 + 24mm (≈36mm eq)', eq: 36, ap: 0.8, mm: 24 }, { n: 'FX30 + 35mm (≈52mm eq)', eq: 52, ap: 0.8, mm: 35 },
    { n: 'FX30 + 50mm (≈75mm eq)', eq: 75, ap: 0.8, mm: 50 }, { n: 'FX30 + 85mm (≈127mm eq)', eq: 127, ap: 0.8, mm: 85 },
  ];
  const state = { mode: 'after', st: 1, view: 'over', dev: 5, ori: 'v', frame: 'full', cine: true, win: 'sheer', black: false, guides: true, labels: true, wt: 7, ceil: true, only: false };
  DEV.forEach((d, i) => { const o = document.createElement('option'); o.value = i; o.textContent = d.n; $('dev').appendChild(o); }); $('dev').value = state.dev;

  /* ---------- helpers ---------- */
  const std = (c, r = 0.85, m = 0, x = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, x));
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true, recv = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const box = (w, h, d, m, x, y, z, cast = true) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, cast, true);
  const cyl = (rt, rb, h, m, x, y, z, seg = 16) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, false, false);
  function disposeGroup(g) { while (g.children.length) { const c = g.children.pop(); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.keep) o.material.dispose && o.material.dispose(); }); } }
  const world = new THREE.Group(), curt = new THREE.Group(), clutter = new THREE.Group(), props = new THREE.Group(), rig = new THREE.Group(), guides = new THREE.Group();
  scene.add(world, curt, clutter, props, rig, guides);

  /* ---------- shell + fixtures ---------- */
  function buildWorld() {
    disposeGroup(world);
    const wall = std(0xece3d2, 0.95);
    const wl = (w, h, x, y, z, ry) => { const m = mesh(new THREE.PlaneGeometry(w, h), wall, x, y, z, false, true); m.rotation.y = ry; world.add(m); };
    wl(L, H, L / 2, H / 2, 0, 0);                 // R wall (z=0) faces +z
    wl(L, H, L / 2, H / 2, W, Math.PI);           // L wall (z=W) faces -z
    const ea = mesh(new THREE.PlaneGeometry(W, H), wall, 0, H / 2, W / 2, false, true); ea.rotation.y = Math.PI / 2; world.add(ea); // End A
    const e = mesh(new THREE.PlaneGeometry(W, H), wall, L, H / 2, W / 2, false, true); e.rotation.y = -Math.PI / 2; world.add(e); // End B (bedroom-door wall)
    const ceil = mesh(new THREE.PlaneGeometry(L, W), std(0xf4efe6, 1), L / 2, H, W / 2, false, true); ceil.rotation.x = Math.PI / 2; world.add(ceil);
    // 20-inch tile floor
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#e8eaed'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#a9aeb7'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(L / TILE, W / TILE); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8;
    const fl = mesh(new THREE.PlaneGeometry(L, W), std(0xffffff, 0.14, 0.05, { map: tx }), L / 2, 0, W / 2, false, true); fl.rotation.x = -Math.PI / 2; world.add(fl);
    world.add(box(L, 0.3, 0.05, std(0xf3f1ec), L / 2, 0.15, 0.03, false), box(L, 0.3, 0.05, std(0xf3f1ec), L / 2, 0.15, W - 0.03, false));
    const wood = std(0x7a4a22, 0.5), dark = std(0x3a1f14, 0.5), brass = std(0xb9a98a, 0.4, 0.5);
    // sliding window on R wall x 1..7 + balcony glow
    world.add(box(6.2, 0.15, 0.2, std(0xcfd3d6, 0.4, 0.5), 4, 2.4, 0.1, false), box(6.2, 0.15, 0.2, std(0xcfd3d6, 0.4, 0.5), 4, 7.6, 0.1, false), box(0.15, 5.2, 0.2, std(0xcfd3d6, 0.4, 0.5), 0.95, 5, 0.1, false), box(0.15, 5.2, 0.2, std(0xcfd3d6, 0.4, 0.5), 7.05, 5, 0.1, false), box(0.12, 5.2, 0.2, std(0xcfd3d6, 0.4, 0.5), 4, 5, 0.1, false));
    winPane = mesh(new THREE.PlaneGeometry(6, 5.2), new THREE.MeshBasicMaterial({ color: 0xdfe8ee }), 4, 5, 0.02, false, false); winPane.rotation.y = 0; world.add(winPane);
    // bathroom door + attic cabinet + gray tile block with basin & mirror (R wall)
    world.add(box(2.6, 7, 0.14, dark, 10.3, 3.5, 0.07), box(3.0, 1.6, 0.14, std(0x5a3523, 0.6), 10.3, 8.2, 0.07));
    world.add(box(2.6, 9.5, 2.0, std(0x6c6e72, 0.4), 13.4, H / 2, 1.0), box(0.9, 0.9, 0.5, std(0xe9e6df, 0.4), 11.95, 2.7, 1.3));
    world.add(box(1.7, 2.2, 0.05, std(0xb8c4cc, 0.12, 0.8), 11.93, 4.6, 1.6));
    // entrance door on L wall x 4.5..7.5
    world.add(box(3.0, 7, 0.14, std(0x9a6a2a, 0.5), 6, 3.5, W - 0.07), box(1.0, 0.4, 0.05, brass, 3.3, 4.6, W - 0.03, false));
    // bedroom door (End B, L side) + rod + switchboard + bulb holder (original shoot wall)
    const dz = W - 1.9;
    world.add(box(0.14, 7, 2.6, wood, L - 0.07, 3.5, dz), box(0.05, 0.4, 1.2, brass, L - 0.03, 4.7, dz - 2.4, false), cyl(0.03, 0.03, 3.4, std(0xc8c8c8, 0.3, 0.8), L - 0.15, 7.3, dz).rotateX(Math.PI / 2));
    world.add(cyl(0.2, 0.22, 0.14, std(0xf2f2f2, 0.4), L - 0.07, 7.8, W / 2 - 0.5).rotateZ(Math.PI / 2));
    world.userData.dz = dz;
  }
  let winPane;

  /* ---------- clutter (BEFORE) ---------- */
  function buildClutter() {
    disposeGroup(clutter);
    const wh = std(0xdedcd6, 0.9);
    clutter.add(box(1.4, 3.0, 1.3, std(0xb08a58, 0.9), 12.2, 1.5, 3.4), box(1.0, 1.0, 0.9, std(0xe9e9eb, 0.5), 18.8, 2.2, W - 1.8), box(1.2, 0.12, 1.2, std(0x5b2f25, 0.5), 18.8, 1.5, W - 1.8));
    for (const s of [[19, 1.3, 1], [18.2, 0.9, 0.85], [17.3, 1.4, 0.7]]) { const m = mesh(new THREE.SphereGeometry(1, 16, 12), wh, s[0], 1.3 * s[2], s[1]); m.scale.set(0.95 * s[2], 1.5 * s[2], 0.9 * s[2]); clutter.add(m); }
    clutter.add(box(1.3, 1.5, 1.2, std(0xdfe3e8, 0.4), 16.6, 0.75, 0.9));
    clutter.add(cyl(0.7, 0.55, 0.9, std(0xd33a2c, 0.7), 5.0, 0.5, W - 0.9), cyl(0.6, 0.5, 0.8, std(0xd33a2c, 0.7), 3.8, 0.45, W - 1.1));
    clutter.add(box(2.2, 0.05, 1.3, std(0x2a2a2d, 1), 2.0, 0.03, W - 1.8), box(0.9, 0.1, 1.2, std(0x6f7f8f, 0.9), 18.0, 0.06, 0.9));
    const sb = new THREE.Group(); sb.add(box(1.6, 1.4, 0.6, std(0x151515, 0.6), 0, 5.6, 0), cyl(0.03, 0.03, 6, std(0x111111), 0, 3, 0)); sb.position.set(17.2, 0, 1.9); clutter.add(sb);
  }

  /* ---------- curtains (AFTER) ---------- */
  const CURT = [];   // for labels
  function curtain(o) {
    const segs = Math.max(20, Math.round(o.len * 6)), g = new THREE.PlaneGeometry(o.len, o.h, segs, 1);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / o.len) * Math.PI * 2 * (o.len / 0.5)) * 0.1);
    g.computeVertexNormals();
    const m = std(o.col, 0.95, 0, { side: THREE.DoubleSide, transparent: o.op < 1, opacity: o.op });
    const c = mesh(g, m, 0, o.h / 2 + 0.02, 0, false, true); const grp = new THREE.Group(); grp.add(c);
    const rod = cyl(0.03, 0.03, o.len, std(0xcfcfcf, 0.3, 0.8), 0, o.h + 0.05, 0); rod.rotation.z = Math.PI / 2; grp.add(rod);
    if (o.axis === 'x') { grp.position.set((o.a0 + o.a1) / 2, 0, o.fixed); } else { grp.rotation.y = Math.PI / 2; grp.position.set(o.fixed, 0, (o.a0 + o.a1) / 2); }
    curt.add(grp); return grp;
  }
  let winCurtain;
  function buildCurtains() {
    disposeGroup(curt); CURT.length = 0;
    const dz = W - 1.9, zc = (0.35 + dz - 1.7) / 2, zw = dz - 1.7 - 0.35;
    const def = [
      { id: 'c1', axis: 'z', fixed: 19.1, a0: 0.35, a1: dz - 1.7, h: 9.2, col: 0xf1dde3, op: 1, t: 'পর্দা ১ · ব্যাকড্রপ (ব্লাশ-ক্রিম)', at: [19.1, 7.8, zc] },
      { id: 'c2a', axis: 'z', fixed: 0.5, a0: 5.0, a1: W - 0.25, h: 9.2, col: 0xd9c3a5, op: 1, t: 'পর্দা ২ক · কর্নার (বেইজ)', at: [0.5, 8.3, (5 + W) / 2] },
      { id: 'c2b', axis: 'x', fixed: W - 0.5, a0: 0.3, a1: 4.1, h: 9.2, col: 0xd9c3a5, op: 1, t: 'পর্দা ২খ · কর্নার', at: [2.2, 8.3, W - 0.5] },
      { id: 'c3', axis: 'x', fixed: 0.5, a0: 8.0, a1: 12.0, h: 9.2, col: 0xcfc6b8, op: 1, t: 'পর্দা ৩ · বাথরুম দরজা ঢাকা (মিরর রিফ্লেকশন ক্লিন)', at: [10, 8.4, 0.5] },
      { id: 'c5', axis: 'x', fixed: W - 0.45, a0: 14.4, a1: 18.9, h: 9.2, col: 0xe9cfd0, op: 1, t: 'পর্দা ৫ · লাইভ টেবিলের ব্যাকগ্রাউন্ড', at: [16.6, 8.3, W - 0.45] },
      { id: 'c6a', axis: 'z', fixed: L - 0.35, a0: dz - 1.75, a1: dz - 1.3, h: 7.6, col: 0xcdbfa5, op: 1, t: '', at: null },
      { id: 'c6b', axis: 'z', fixed: L - 0.35, a0: dz + 1.3, a1: W - 0.05, h: 7.6, col: 0xcdbfa5, op: 1, t: 'পর্দা ৬ · দরজার দুই পাশে লিনেন', at: [L - 0.35, 7.9, W - 0.5] },
    ];
    def.forEach((d) => { d.len = d.a1 - d.a0; if (d.len > 0.2) { const g = curtain(d); CURT.push(d); } });
    // window curtain (sheer / dark)
    const wd = { axis: 'x', fixed: 0.45, a0: 0.4, a1: 7.6, h: 8.4, col: 0xffffff, op: 0.55, len: 7.2 }; winCurtain = curtain(wd); CURT.push({ t: 'পর্দা ৪ · জানালা (শিয়ার/ডার্ক)', at: [4, 8.6, 0.45] });
  }
  function applyWindow() {
    const sheer = state.win === 'sheer';
    const m = winCurtain.children[0].material; m.color.set(sheer ? 0xffffff : 0x2f2f34); m.opacity = sheer ? 0.55 : 1; m.transparent = sheer; m.needsUpdate = true;
    winPane.material.color.set(sheer ? 0xe4edf3 : 0x1a1d20);
  }

  /* ---------- model (stylised, abaya + khimar) ---------- */
  function makeModel() {
    const g = new THREE.Group(); const mk = () => new THREE.MeshPhysicalMaterial({ color: 0x3b1c36, roughness: 0.65, side: THREE.DoubleSide, sheen: new THREE.Color(0x886688) });
    const a = mk(), b = mk(); g.userData.mats = [a, b];
    const lathe = (pts, sx, sz, fold) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.35); const geo = new THREE.LatheGeometry(cv.getPoints(70).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 72); const ps = geo.attributes.position; for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), z = ps.getZ(i), k = 1 + fold * Math.sin(Math.atan2(z, x) * 7 + y * 1.4) * (1 - Math.min(1, y / 4.5)); ps.setXYZ(i, x * k * sx, y, z * k * sz); } geo.computeVertexNormals(); return geo; };
    g.add(mesh(lathe([[0, 0], [0.98, 0], [0.92, 0.7], [0.76, 1.7], [0.62, 2.6], [0.58, 3.2], [0.6, 3.7], [0.55, 4.05], [0.34, 4.3], [0, 4.35]], 1.12, 0.78, 0.03), a));
    g.add(mesh(lathe([[0, 5.3], [0.30, 5.26], [0.40, 5.05], [0.43, 4.72], [0.56, 4.35], [0.84, 3.85], [0.98, 3.35], [0.92, 3.0]], 1.0, 0.8, 0.02), b));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0x0b0807 }), 0, 4.98, 0.36, false, false));
    return g;
  }
  const model = makeModel(); scene.add(model);

  /* ---------- stations ---------- */
  let ST = {}, cur = null, rigLights = [];
  const rot = (v, deg) => { const t = THREE.MathUtils.degToRad(deg), c = Math.cos(t), s = Math.sin(t); return new THREE.Vector3(v.x * c + v.z * s, 0, -v.x * s + v.z * c); };
  function defStations() {
    const dz = W - 1.9, zc = (0.35 + dz - 1.7) / 2;
    ST = {
      1: { name: 'S১ · ফুল-বডি ব্যাকড্রপ (প্রোডাক্ট/লুকবুক ভিডিও)', M: [13.0, zc], dir: [-1, 0, 0], dev: 5, frame: 'full', bgGap: 6.1, bgW: dz - 1.7 - 0.35, note: 'পেছনের দেয়ালের সুইচবোর্ড, বাল্ব হোল্ডার, কোণার জিনিসপত্র পর্দায় ঢাকা। মেঝেতে সাদা শিট। রেফারেন্স ভিডিওর মতো হাই-কি।', light: [['box', 38, 5, 5.9, 1.0], ['box', -40, 5, 4.6, 0.45], ['hair', 180, 4, 7.6, 1.0], ['bg', 0, 0, 0, 0, [17.4, 5.4, 0.9]], ['bg', 0, 0, 0, 0, [17.4, 5.4, dz - 2.0]]] },
      2: { name: 'S২ · কোনাকুনি কর্নার (মুড/লাইফস্টাইল ভিডিও)', M: [3.1, W - 3.0], dir: [0.7, 0, -0.7], dev: 5, frame: 'full', bgGap: 3.2, bgW: 6, note: 'দুই দেয়ালের কোণে বেইজ পর্দা, ফ্লোর ল্যাম্প, প্ল্যান্ট। জানালার নরম আলো ক্যামেরার ডানে (ফ্রি কি-লাইট)। উল্টো দিকে ফোমবোর্ড।', light: [['box', 55, 5, 5.8, 1.4, null, true], ['board', -50, 4.5, 3.2], ['lamp', 0, 0, 0, 0, [1.0, 3.2, W - 1.0]]] },
      3: { name: 'S৩ · মিরর শট (ফিটিং/আউটফিট রিভিউ)', M: [12.6, W - 3.3], dir: [-0.8, 0, -0.6], dev: 2, frame: 'full', faceMirror: true, bgGap: 5.5, bgW: 6.6, note: 'লম্বা আয়না এল-ওয়ালে। ক্যামেরা পাশ থেকে প্রায় ৩৫° কোণে, যাতে আয়নায় ক্যামেরা না আসে। মডেলের পেছনে পর্দা ৫, আয়নায় ডান কোণের ক্লিন পর্দা ১ দেখা যাবে। ফোন 2x নিলে মুখ বাঁকে না।', light: [['box', 40, 5, 5.8, 1.0], ['board', -55, 4.5, 3.2]] },
      4: { name: 'S৪ · লাইভ প্রেজেন্টেশন টেবিল (ফোনে লাইভ/শর্ট)', M: [16.4, W - 2.7], dir: [-0.9, 0, -0.45], dev: 2, frame: 'waist', table: true, bgGap: 2.2, bgW: 4.5, note: 'টেবিলে প্রোডাক্ট, পেছনে কাপড়ের র‍্যাক ও ব্লাশ পর্দা। রিং লাইট ফোনের পেছনে, ডানে সফটবক্স।', light: [['ring', 0, 0, 0, 1.3], ['box', 50, 5, 5.6, 1.1]] },
    };
  }
  const camState = { pos: new THREE.Vector3(), tY: 3, vfov: 30, asp: 9 / 16, d: 8, fh: 6, ok: true, inRoom: true, margin: 0 };
  function computeCam() {
    const s = cur, M = new THREE.Vector3(s.M[0], 0, s.M[1]), dev = DEV[state.dev], v = state.ori === 'v', k = v ? 18 : 10.125, fh = { full: 7.0, waist: 3.9, tight: 2.5 }[state.frame];
    const d = (fh * dev.eq) / (2 * k), dirN = new THREE.Vector3(...s.dir).normalize();
    const pos = M.clone().addScaledVector(dirN, d); pos.y = 4.2;
    const tY = Math.max(5.75 - fh / 2, fh / 2 - 0.35);
    const inRoom = pos.x > 0.4 && pos.x < L - 0.4 && pos.z > 0.4 && pos.z < W - 0.4;
    // free room behind the camera along dir
    let t = 99; ['x', 'z'].forEach((ax) => { const dv = dirN[ax]; if (Math.abs(dv) > 0.01) { const lim = ax === 'x' ? L : W; const tt = dv > 0 ? (lim - M[ax]) / dv : (0 - M[ax]) / dv; t = Math.min(t, tt); } });
    Object.assign(camState, { pos, tY, d, fh, vfov: THREE.MathUtils.radToDeg(2 * Math.atan(k / dev.eq)), asp: v ? 9 / 16 : 16 / 9, inRoom, margin: t - d });
  }
  const shootCam = new THREE.PerspectiveCamera(30, 9 / 16, 0.4, 80);
  const orbitCam = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
  const controls = new THREE.OrbitControls(orbitCam, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.6; controls.minDistance = 3; controls.maxDistance = 70;
  let active = orbitCam;

  /* ---------- rig: lights, props, mirror ---------- */
  let keyShadowDone = false, mirrorObj = null;
  function lightMesh(kind, size) {
    const g = new THREE.Group();
    if (kind === 'box') { g.add(box(2.4 * size, 3.0 * size, 0.45, std(0x181818, 0.6), 0, 0, -0.1, false), mesh(new THREE.PlaneGeometry(2.2 * size, 2.8 * size), new THREE.MeshBasicMaterial({ color: 0xfff6ea }), 0, 0, 0.14, false, false)); }
    else if (kind === 'panel') { g.add(box(1.1, 0.8, 0.12, std(0x181818, 0.5), 0, 0, 0, false), mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0.07, false, false)); }
    else if (kind === 'ring') { g.add(mesh(new THREE.TorusGeometry(0.75, 0.07, 10, 40), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, false, false)); }
    else if (kind === 'board') { g.add(box(2.6, 3.6, 0.06, std(0xfafafa, 0.9), 0, 0, 0, false)); }
    return g;
  }
  function buildRig() {
    rigLights.forEach((l) => { scene.remove(l); if (l.target) scene.remove(l.target); }); rigLights = []; disposeGroup(rig);
    const s = cur, M = new THREE.Vector3(s.M[0], 0, s.M[1]), dirN = new THREE.Vector3(...s.dir).normalize(), aim = M.clone().setY(3.9);
    const sheer = state.win === 'sheer'; let shadowDone = false;
    s.light.forEach((c) => {
      const [k, ang, dist, y, I, abs, onlyDark] = c; if (onlyDark && sheer) return;
      if (state.only && k !== 'lamp' && k !== 'board') return;
      let P;
      if (k === 'ring') { P = camState.pos.clone().add(new THREE.Vector3(0, 0.2, 0)).addScaledVector(dirN, 0.6); }
      else if (abs) P = new THREE.Vector3(...abs); else P = M.clone().addScaledVector(rot(dirN, ang), dist).setY(y);
      if (k === 'bg') { const sp = new THREE.SpotLight(0xffffff, 1.0, 20, 0.8, 1, 1.4); sp.position.copy(P); sp.target.position.set(19.1, 4.6, s.M[1] + (c[5][2] < 3 ? -1.8 : 1.8)); scene.add(sp, sp.target); rigLights.push(sp); const pm = lightMesh('panel', 1); pm.position.copy(P); pm.lookAt(sp.target.position); rig.add(pm, cyl(0.03, 0.03, P.y, std(0x111111), P.x, P.y / 2, P.z)); return; }
      if (k === 'lamp') { const pl = new THREE.PointLight(0xffb060, 0.9, 7, 1.5); pl.position.copy(P); scene.add(pl); rigLights.push(pl); return; }
      if (k === 'board') { const bm = lightMesh('board', 1); bm.position.set(P.x, 2.0, P.z); bm.lookAt(aim.x, 2.2, aim.z); rig.add(bm); const sp = new THREE.SpotLight(0xffffff, 0.35, 25, 0.7, 1, 1.4); sp.position.set(P.x, 3.3, P.z); sp.target.position.copy(aim); scene.add(sp, sp.target); rigLights.push(sp); return; }
      const sp = new THREE.SpotLight(k === 'hair' ? 0xdde9ff : 0xfff0dc, I, 30, k === 'ring' ? 0.8 : 0.45, 0.9, 1.4); sp.position.copy(P); sp.target.position.copy(aim); scene.add(sp, sp.target); rigLights.push(sp);
      if (k === 'box' && !shadowDone) { shadowDone = true; sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0006; sp.shadow.normalBias = 0.03; sp.shadow.radius = 5; }
      const lm = lightMesh(k === 'hair' ? 'panel' : k, 1); lm.position.copy(P); if (k === 'ring') lm.lookAt(aim); else lm.lookAt(aim);
      rig.add(lm); if (k !== 'ring') rig.add(cyl(0.035, 0.035, P.y, std(0x111111), P.x, P.y / 2, P.z));
      // beam cone
      const len = P.distanceTo(aim), cg = new THREE.ConeGeometry(1.4, len, 24, 1, true); cg.translate(0, -len / 2, 0); cg.rotateX(-Math.PI / 2);
      const cn = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: k === 'hair' ? 0x7bb8ff : 0xffb347, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); cn.position.copy(P); cn.lookAt(aim); cn.userData.beam = true; rig.add(cn);
    });
    // window as light
    winLights.forEach((l) => (l.visible = sheer && state.mode === 'after'));
    buildCeil(s, M, dirN, aim);
  }
  // ছাদের ব্যাটেন লাইট: ৬০W×২ সামনে, ৪০W×২ ব্যাকড্রপে, ৪০W×১ রিম
  function buildCeil(s, M, dirN, aim) {
    const info = $('ceilInfo'); if (!state.ceil) { info.innerHTML = 'সিলিং ব্যাটেন বন্ধ'; return; }
    const perp = new THREE.Vector3(-dirN.z, 0, dirN.x), Y = H - 0.14, bg = M.clone().addScaledVector(dirN, -s.bgGap);
    const bgAim = bg.clone().setY(4.4);
    const L = [
      ['f', 60, M.clone().addScaledVector(dirN, 3.2).addScaledVector(perp, 1.9), aim, 0.5, perp],
      ['f', 60, M.clone().addScaledVector(dirN, 3.2).addScaledVector(perp, -1.9), aim, 0.5, perp],
      ['b', 40, bg.clone().addScaledVector(dirN, 2.2).addScaledVector(perp, 2.3), bgAim.clone().addScaledVector(perp, 1.2), 0.4, perp],
      ['b', 40, bg.clone().addScaledVector(dirN, 2.2).addScaledVector(perp, -2.3), bgAim.clone().addScaledVector(perp, -1.2), 0.4, perp],
      ['r', 40, M.clone().addScaledVector(dirN, -1.6).addScaledVector(perp, 2.4), aim.clone().setY(4.6), 0.4, dirN]
    ];
    L.forEach(([k, w, P, T, I, ax]) => {
      P.y = Y; const th = Math.atan2(-ax.z, ax.x);
      const body = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 0.3), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, emissive: k === 'r' ? 0xcfe0ff : 0xfff6e6, emissiveIntensity: 0.9 }));
      body.position.copy(P); body.rotation.y = th; rig.add(body);
      const sp = new THREE.SpotLight(k === 'r' ? 0xe4edff : 0xfff3e2, I, 30, k === 'f' ? 0.75 : 0.9, 0.95, 1.2); sp.position.copy(P); sp.target.position.copy(T); scene.add(sp, sp.target); rigLights.push(sp);
    });
    info.innerHTML = '<b>ছাদের ব্যাটেন (এই স্টেশনের জন্য)</b><br>• ৬০W ×২: মডেলের সামনে ৩.২ ফিট, দুই পাশে ১.৯ ফিট করে। মুখের মূল আলো<br>• ৪০W ×২: ব্যাকড্রপের ২.২ ফিট সামনে, পর্দায় সমান আলো<br>• ৪০W ×১: মডেলের পেছনে-পাশে, কাঁধ/চুলের রিম আলো<br>• ব্যাটেন ৪ ফিট ধরা, মডেলের দিকে লম্বালম্বি নয়, পাশাপাশি।';
  }
  const winLights = [new THREE.PointLight(0xdfeaff, 1.6, 18, 1.3), new THREE.PointLight(0xdfeaff, 1.6, 18, 1.3)];
  winLights[0].position.set(2.5, 5, -1.5); winLights[1].position.set(5.8, 5, -1.5); winLights.forEach((l) => scene.add(l));
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x30302c, 0.35); scene.add(hemi);
  const roomL = new THREE.PointLight(0xfff1df, 0.9, 80, 1.1); roomL.position.set(10, 9, W / 2); scene.add(roomL);

  function buildProps() {
    disposeGroup(props); mirrorObj = null;
    const s = cur, M = new THREE.Vector3(s.M[0], 0, s.M[1]), wood = std(0xb9722e, 0.55);
    const plant = (x, z, h = 3.4) => { const g = new THREE.Group(); g.add(cyl(0.4, 0.32, 0.8, std(0x2c2928, 0.6), 0, 0.4, 0)); for (let i = 0; i < 12; i++) { const a = i * 2.3, l = mesh(new THREE.SphereGeometry(0.3, 10, 8), std(0x256b3c, 0.6), Math.cos(a) * 0.45, 1.0 + i * (h - 1) / 12, Math.sin(a) * 0.45, false, false); l.scale.set(1.2, 0.2, 0.8); l.rotation.y = a; g.add(l); } g.add(cyl(0.04, 0.04, h, std(0x4a3b25), 0, h / 2, 0)); g.position.set(x, 0, z); props.add(g); };
    if (state.st === 1) {
      const sh = mesh(new THREE.PlaneGeometry(9.5, 8.6), std(0xf3ecee, 1), 14.7, 0.02, (0.35 + W - 3.6) / 2, false, true); sh.rotation.x = -Math.PI / 2; props.add(sh);
      const zc = M.z, ch = new THREE.Group(); ch.add(cyl(0.7, 0.65, 0.12, std(0x8a52c2, 0.45), 0, 1.5, 0, 24), box(1.3, 1.1, 0.1, std(0x8a52c2, 0.45), 0.0, 2.3, -0.65));
      for (const a of [0.8, 2.4, 3.9, 5.5]) ch.add(cyl(0.04, 0.035, 1.5, wood, Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.5, 8)); ch.position.set(17.2, 0, zc + 2.4); ch.rotation.y = 2.2; props.add(ch);
      plant(17.4, zc - 2.5);
    }
    if (state.st === 2) {
      const r = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 40), std(0xd8c9ad, 1), 2.6, 0.02, W - 2.6, false, true); props.add(r);
      const lamp = new THREE.Group(); lamp.add(cyl(0.03, 0.03, 5, wood, 0, 2.5, 0), cyl(0.35, 0.35, 0.05, wood, 0, 0.03, 0), mesh(new THREE.CylinderGeometry(0.4, 0.6, 0.8, 20, 1, true), std(0xfff1e8, 0.9, 0, { side: THREE.DoubleSide, emissive: 0xffd9b0, emissiveIntensity: 0.7 }), 0, 5.0, 0, false, false)); lamp.position.set(0.9, 0, W - 0.9); props.add(lamp);
      plant(0.9, W - 3.2, 4); const tb = new THREE.Group(); tb.add(cyl(0.7, 0.7, 0.08, wood, 0, 1.8, 0, 24), cyl(0.05, 0.05, 1.8, wood, 0, 0.9, 0)); tb.position.set(1.4, 0, W - 5.4); props.add(tb);
    }
    if (state.st === 3) {
      const mz = W - 0.03, mx = 12.6;
      mirrorObj = new THREE.Reflector(new THREE.PlaneGeometry(2.6, 6.4), { color: 0xdddddd, textureWidth: 1024, textureHeight: 1024, clipBias: 0.003 }); mirrorObj.position.set(mx, 3.4, mz); mirrorObj.rotation.y = Math.PI; props.add(mirrorObj);
      props.add(box(2.8, 0.14, 0.12, wood, mx, 6.67, mz - 0.05, false), box(2.8, 0.14, 0.12, wood, mx, 0.13, mz - 0.05, false), box(0.14, 6.6, 0.12, wood, mx - 1.35, 3.4, mz - 0.05, false), box(0.14, 6.6, 0.12, wood, mx + 1.35, 3.4, mz - 0.05, false));
      plant(mx + 2.4, W - 1.0, 3.2);
    }
    if (state.st === 4) {
      const dirN = new THREE.Vector3(...s.dir).normalize(), tp = M.clone().addScaledVector(dirN, 2.2);
      const tb = new THREE.Group(); tb.add(box(3.4, 0.12, 1.8, std(0xf1ece4, 0.5), 0, 3.0, 0), ...[[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]].map((p) => box(0.1, 3, 0.1, std(0xcfc8bd, 0.4, 0.5), p[0], 1.5, p[1], false)));
      [[-1, 0x2a4d69], [-0.2, 0xc15b4d], [0.6, 0xe6dccb], [1.2, 0x4a6b52]].forEach((q) => tb.add(box(0.5, 0.18, 0.5, std(q[1], 0.8), q[0], 3.15, 0.1)));
      tb.position.set(tp.x, 0, tp.z); tb.rotation.y = Math.atan2(dirN.x, dirN.z) + Math.PI / 2; props.add(tb);
      const rack = new THREE.Group(); rack.add(cyl(0.025, 0.025, 4.5, std(0xcfcfcf, 0.3, 0.8), -1.4, 2.25, 0), cyl(0.025, 0.025, 4.5, std(0xcfcfcf, 0.3, 0.8), 1.4, 2.25, 0)); const bar = cyl(0.025, 0.025, 2.8, std(0xcfcfcf, 0.3, 0.8), 0, 4.5, 0); bar.rotation.z = Math.PI / 2; rack.add(bar);
      for (let i = 0; i < 6; i++) rack.add(box(0.12, 2.4, 0.5, std([0x3b1c36, 0xc9a085, 0x1d1d20, 0xe0d4c3, 0x4a6b52, 0x7b3b3b][i], 0.9), -1.1 + i * 0.44, 3.2, 0, false));
      rack.position.set(M.x + 0.2, 0, M.z - 3.3); rack.rotation.y = 0.2; props.add(rack);
      plant(18.3, W - 1.0, 3.6);
    }
  }

  /* ---------- labels ---------- */
  const lbls = []; const lblBox = $('labels');
  function addLbl(txt, pos, cls, show) { const el = document.createElement('div'); el.className = 'lbl ' + (cls || ''); el.textContent = txt; lblBox.appendChild(el); lbls.push({ el, pos: new THREE.Vector3(...pos), show }); }
  function buildLabels() {
    lbls.forEach((l) => l.el.remove()); lbls.length = 0;
    const aft = () => state.mode === 'after';
    [1, 2, 3, 4].forEach((i) => { const s = ST[i]; addLbl('S' + ['১', '২', '৩', '৪'][i - 1] + (state.st === i ? ' ★' : ''), [s.M[0], 6.3, s.M[1]], '', () => aft() && state.view === 'over'); });
    CURT.forEach((c) => { if (c.t && c.at) addLbl(c.t, c.at, '', () => aft() && state.view === 'over' && state.labels); });
    addLbl('📷 ক্যামেরা', [camState.pos.x, 5.2, camState.pos.z], '', () => state.view !== 'cam' && state.labels);
    for (let i = 1; i <= Math.round(L / TILE); i++) addLbl(String(i), [(i - 0.5) * TILE, 0.02, -0.7], 'tile', () => state.view === 'plan');
    for (let j = 1; j <= Math.round(W / TILE); j++) addLbl(String(j), [-0.8, 0.02, (j - 0.5) * TILE], 'tile', () => state.view === 'plan');
    addLbl('20 ফিট = 12 টাইল × 20″', [L / 2, 0.02, -2.2], 'dim', () => state.view === 'plan');
    addLbl(W.toFixed(1) + ' ফিট = ' + Math.round(W / TILE) + ' টাইল', [-2.7, 0.02, W / 2], 'dim', () => state.view === 'plan');
    [['জানালা (স্লাইডিং)', [4, 7.8, 0.3]], ['বাথরুম দরজা', [10.3, 7.3, 0.3]], ['বাথরুম ব্লক + বেসিন', [13.4, 9.6, 1.0]], ['প্রবেশদ্বার', [6, 7.3, W - 0.3]], ['বেডরুম দরজা', [L - 0.3, 7.3, W - 1.9]]].forEach((a) => addLbl(a[0], a[1], 'dim', () => state.view !== 'cam' && state.labels && (state.view === 'plan' || state.view === 'over')));
  }
  function updateLabels() {
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    lbls.forEach((l) => { if (!l.show() ) { l.el.style.display = 'none'; return; } const v = l.pos.clone().project(active); if (v.z > 1) { l.el.style.display = 'none'; return; } l.el.style.display = 'block'; l.el.style.left = ((v.x + 1) / 2 * w) + 'px'; l.el.style.top = ((1 - v.y) / 2 * h) + 'px'; });
  }

  /* ---------- camera frustum + marker ---------- */
  const camG = new THREE.Group(); guides.add(camG);
  function buildCamViz() {
    disposeGroup(camG);
    const P = camState.pos, dirN = new THREE.Vector3(...cur.dir).normalize(), tgt = new THREE.Vector3(cur.M[0], camState.tY, cur.M[1]);
    const body = new THREE.Group(); body.add(box(0.5, 0.4, 0.6, std(0x141414), 0, 0, 0, false)); const ln = cyl(0.17, 0.2, 0.5, std(0x0b0b0b, 0.3, 0.3), 0, 0, 0.5); ln.rotation.x = Math.PI / 2; body.add(ln); body.position.copy(P); body.position.y -= 0.1; body.lookAt(cur.M[0], P.y - 0.1, cur.M[1]); camG.add(body, cyl(0.03, 0.03, P.y, std(0x111111), P.x, P.y / 2, P.z));
    shootCam.position.copy(P); shootCam.fov = camState.vfov; shootCam.aspect = camState.asp; shootCam.lookAt(tgt.x, tgt.y, tgt.z); shootCam.updateProjectionMatrix(); shootCam.updateMatrixWorld(true);
    const pts = [], cr = [];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c) => { const d = new THREE.Vector3(c[0], c[1], 0.5).unproject(shootCam).sub(P).normalize(); let t = 60; if (d.x > 1e-4) t = Math.min(t, (L - P.x) / d.x); else if (d.x < -1e-4) t = Math.min(t, -P.x / d.x); if (d.z > 1e-4) t = Math.min(t, (W - P.z) / d.z); else if (d.z < -1e-4) t = Math.min(t, -P.z / d.z); if (d.y < -1e-4) t = Math.min(t, -P.y / d.y); const q = P.clone().addScaledVector(d, t); cr.push(q); pts.push(P.clone(), q); });
    camG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf3c24a })), new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(cr), new THREE.LineBasicMaterial({ color: 0xff5a4d })));
  }

  /* ---------- DOF ---------- */
  let rt = null, dofMat, dofScene, dofCam, usePost = false;
  try {
    if (!renderer.capabilities.isWebGL2) throw 0;
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    dofMat = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 0.4 }, far: { value: 80 }, focus: { value: 10 }, aperture: { value: 0.05 }, maxR: { value: 0.035 }, aspect: { value: 0.56 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tColor,tDepth; uniform float near,far,focus,aperture,maxR,aspect;
      float vz(float d){ float z=d*2.0-1.0; return 2.0*near*far/(far+near-z*(far-near)); } float coc(float z){ return clamp(aperture*abs(z-focus)/z,0.0,maxR); } float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      void main(){ float z0=vz(texture2D(tDepth,vUv).r); float c0=coc(z0); vec3 acc=texture2D(tColor,vUv).rgb; float ws=1.0;
        for(int i=0;i<48;i++){ float r=sqrt((float(i)+.5)/48.0); float a=float(i)*2.39996323; vec2 uv=vUv+vec2(cos(a)/aspect,sin(a))*r*c0; float zt=vz(texture2D(tDepth,uv).r); float ct=coc(zt); if(ct+.0006<r*c0&&zt<z0) continue; vec3 c=texture2D(tColor,uv).rgb; float w=1.0+6.0*smoothstep(.5,1.,lum(c)); acc+=c*w; ws+=w; }
        vec3 col=acc/ws; col=col/(1.0+0.1*col); vec2 q=vUv-.5; col*=1.0-0.3*dot(q,q)*2.2; gl_FragColor=vec4(pow(max(col,0.),vec3(1./2.2)),1.); }`, depthTest: false, depthWrite: false });
    dofScene = new THREE.Scene(); dofCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat)); dofMat.userData.half = half; usePost = true;
  } catch (e) { usePost = false; }
  function resizePost() { if (!usePost) return; const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (rt) rt.dispose(); const dt = new THREE.DepthTexture(s.x, s.y); dt.type = THREE.UnsignedIntType; rt = new THREE.WebGLRenderTarget(s.x, s.y, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: dofMat.userData.half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthTexture: dt }); dofMat.uniforms.tColor.value = rt.texture; dofMat.uniforms.tDepth.value = rt.depthTexture; }

  /* ---------- apply state ---------- */
  function setView(v) {
    state.view = v; document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    $('rec').style.display = v === 'cam' ? 'block' : 'none';
    if (v === 'cam') { active = shootCam; controls.enabled = false; }
    else { active = orbitCam; controls.enabled = true; if (v === 'over') { orbitCam.position.set(9, 29, W + 11); controls.target.set(10, 1.5, W / 2 - 0.5); } else { orbitCam.position.set(L / 2, 44, W / 2 + 0.1); controls.target.set(L / 2, 0, W / 2); } controls.update(); }
    guides.visible = state.guides && v !== 'cam'; rig.visible = v !== 'cam' && state.mode === 'after'; resize(); refreshInfo();
  }
  function refresh() {
    cur = ST[state.st]; computeCam(); buildProps(); buildRig(); buildCamViz(); buildLabels();
    const s = cur; model.position.set(s.M[0], 0, s.M[1]);
    const face = s.faceMirror ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(camState.pos.x - s.M[0], 0, camState.pos.z - s.M[1]);
    model.rotation.y = Math.atan2(face.x, face.z);
    applyMode(); refreshInfo(); resize();
  }
  function applyMode() {
    const a = state.mode === 'after';
    curt.visible = a; props.visible = a; clutter.visible = !a; rig.visible = a && state.view !== 'cam'; guides.visible = state.guides && state.view !== 'cam';
    roomL.visible = !a; roomL.intensity = a ? 0 : 0.9; hemi.intensity = a ? 0.3 : 0.7; winLights.forEach((l) => (l.visible = a && state.win === 'sheer'));
    rigLights.forEach((l) => (l.visible = a)); rig.children.forEach((c) => { if (c.userData.beam) c.visible = state.guides; });
    const [m1, m2] = model.userData.mats;
    if (state.black) { m1.color.set(0x050506); m2.color.set(0x050506); m1.sheen.set(0x6a6f82); m2.sheen.set(0x6a6f82); m1.roughness = m2.roughness = 0.85; } else { m1.color.set(0x3b1c36); m2.color.set(0xc9a085); m1.sheen.set(0x886688); m2.sheen.set(0xffffff); m1.roughness = m2.roughness = 0.65; }
    applyWindow();
  }
  const BUD = [['পর্দার কাপড় ~৩৫ গজ (ভয়েল/ফোম, ব্লাশ-ক্রিম-বেইজ)', 4100], ['শিয়ার সাদা জানালার পর্দা ~৮ গজ', 700], ['ছাদ-হুক / টেনশন রড / ক্লিপ-রিং', 1200], ['মেঝের সাদা শিট (ভিনাইল/ব্যানার) ও ফোমবোর্ড ৪টা', 1500], ['২য় সফটবক্স কিট (স্ট্যান্ড + ৪ বাল্ব)', 3800], ['ছোট LED প্যানেল ×২ (ব্যাকগ্রাউন্ড)', 2400], ['রিং লাইট ১৮″ (লাইভের জন্য)', 1500]];
  function buildBudget() { const tot = BUD.reduce((s, r) => s + r[1], 0); $('bud').innerHTML = BUD.map((r) => `<tr><td>${r[0]}</td><td>৳${r[1].toLocaleString('en-US')}</td></tr>`).join('') + `<tr class="tot"><td>মোট (আনুমানিক)</td><td>৳${tot.toLocaleString('en-US')}</td></tr><tr><td colspan="2" style="color:var(--mut);font-size:12px;border:0">আপনাদের বর্তমান ১টা সফটবক্স, স্ট্যান্ড, প্ল্যান্ট, ফ্যান কাজে লাগছে। দাম বাজার ভেদে বদলায়। ১৫ হাজারের ওপরে গেলে LED প্যানেল ও রিং লাইট পরে কিনুন।</td></tr>`; $('curtainTips').innerHTML = ['পর্দা ১ (ব্লাশ-ক্রিম, ~৭ ফিট চওড়া) প্রধান ব্যাকড্রপ। ছাদের হুকে ঝুলান (ছবিতে ছাদে আগে থেকেই হুক আছে)।', 'পর্দা ২ কোণে দুই দেয়ালে, প্রবেশদ্বারের জায়গা খালি রেখে।', 'পর্দা ৩ বাথরুম দরজা ঢাকে, মিরর শটে আয়নায় পরিষ্কার ব্যাকগ্রাউন্ড দেয়।', 'পর্দা ৪ জানালায়: শিয়ার হলে দিনের নরম আলো, ডার্ক হলে LED দিয়ে নিয়ন্ত্রিত আলো।', 'পর্দা ৫ লাইভ টেবিলের পেছনে।', 'পর্দা ৬ বেডরুমের দরজার রডে দুই পাশে।', 'সব পর্দা স্টিম/ইস্ত্রি করে ঝুলান, কুঁচকানো পর্দা সস্তা দেখায়।'].map((t) => `<li>${t}</li>`).join(''); }
  function refreshInfo() {
    const s = cur, dev = DEV[state.dev], c = camState, tiles = (c.d / TILE).toFixed(1);
    $('dims').innerHTML = `লম্বা: <b>12 টাইল × 20″ = 20 ফিট (240″)</b><br>চওড়া: <b>${Math.round(W / TILE)} টাইল = ${W.toFixed(1)} ফিট (${Math.round(W * 12)}″)</b><br>উচ্চতা ≈ ${H} ফিট · মোট ≈ ${(L * W).toFixed(0)} বর্গফুট<br>প্রতি টাইল = ${TILE.toFixed(2)} ফিট।`;
    $('wtV').textContent = Math.round(W / TILE) + ' টাইল';
    const gapOk = s.bgW >= c.fh * c.asp * ((c.d + s.bgGap) / c.d) - 0.01;
    $('stInfo').innerHTML = `<b>${s.name}</b><br>${s.note}<br>মডেল দাঁড়াবে ${s.bgGap.toFixed(1)} ফিট ব্যাকগ্রাউন্ড থেকে সামনে।<br>ব্যাকগ্রাউন্ডে ফ্রেমের চওড়া ≈ ${(c.fh * c.asp * ((c.d + s.bgGap) / c.d)).toFixed(1)} ফিট, পর্দা ≈ ${s.bgW.toFixed(1)} ফিট ${gapOk ? '<span class="ok">✓ ঢেকে যাবে</span>' : '<span class="bad">✗ পর্দা আরও চওড়া দরকার বা লেন্স টাইট করুন</span>'}`;
    const frameName = { full: 'ফুল-বডি', waist: 'কোমর থেকে মাথা', tight: 'ক্লোজ' }[state.frame];
    $('camInfo').innerHTML = `<b>${dev.n}</b> · ${state.ori === 'v' ? 'ভার্টিক্যাল' : 'হরাইজন্টাল'}<br>শট: ${frameName} (ফ্রেমের উচ্চতা ≈ ${c.fh} ফিট)<br>ক্যামেরা মডেল থেকে <b>${c.d.toFixed(1)} ফিট</b> (≈ ${tiles} টাইল) দূরে<br>পেছনে ফাঁকা জায়গা ${c.margin > 0 ? c.margin.toFixed(1) + ' ফিট' : '০'} ${c.inRoom && c.margin > -0.2 ? '<span class="ok">✓ ঘরে হয়ে যাবে</span>' : '<span class="bad">✗ জায়গা কম, চওড়া লেন্স নিন বা শট টাইট করুন</span>'}` + (state.dev === 0 ? '<br><span class="bad">আলট্রা-ওয়াইডে মুখ বাঁকা/লম্বা হয়, শুধু ছোট জায়গার ব্যাকআপ</span>' : '');
    $('hud').textContent = state.view === 'cam' ? `${dev.n} · ${state.ori === 'v' ? '9:16' : '16:9'} · ${DEV[state.dev].ap < 0.2 ? 'ফোনে ব্যাকগ্রাউন্ড কম ঝাপসা হয়' : 'f/2.8–4 · 1/50'}` : 'মাউস/আঙুল দিয়ে ঘুরান · স্ক্রল/পিঞ্চে জুম';
  }
  function resize() {
    const wrap = $('stageWrap'); let w = wrap.clientWidth, h = wrap.clientHeight;
    if (state.view === 'cam') { const a = camState.asp; if (w / h > a) w = Math.round(h * a); else h = Math.round(w / a); }
    $('stage').style.width = w + 'px'; $('stage').style.height = h + 'px'; renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    orbitCam.aspect = w / h; orbitCam.updateProjectionMatrix();
    lblBox.style.width = w + 'px'; lblBox.style.height = h + 'px'; lblBox.style.left = ((wrap.clientWidth - w) / 2) + 'px'; lblBox.style.top = ((wrap.clientHeight - h) / 2) + 'px';
    resizePost();
  }
  function rebuildAll() { W = state.wt * TILE; buildWorld(); buildClutter(); buildCurtains(); defStations(); applyWindow(); refresh(); }
  addEventListener('resize', resize);

  /* ---------- UI ---------- */
  const seg = (id, key, attr, cb) => document.querySelectorAll('#' + id + ' button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#' + id + ' button').forEach((x) => x.classList.toggle('on', x === b)); cb(b.dataset[attr]); }));
  seg('modeSeg', 'mode', 'm', (v) => { state.mode = v; applyMode(); setView(state.view); });
  seg('stSeg', 'st', 's', (v) => { state.st = +v; const s = ST[state.st]; state.dev = s.dev; state.frame = s.frame; $('dev').value = state.dev; document.querySelectorAll('#frSeg button').forEach((x) => x.classList.toggle('on', x.dataset.f === state.frame)); refresh(); });
  seg('viewSeg', 'view', 'v', setView);
  seg('oriSeg', 'ori', 'o', (v) => { state.ori = v; refresh(); setView(state.view); });
  seg('frSeg', 'frame', 'f', (v) => { state.frame = v; refresh(); });
  seg('winSeg', 'win', 'w', (v) => { state.win = v; refresh(); });
  $('dev').addEventListener('change', (e) => { state.dev = +e.target.value; refresh(); });
  $('wt').addEventListener('input', (e) => { state.wt = +e.target.value; rebuildAll(); });
  $('cine').addEventListener('change', (e) => (state.cine = e.target.checked));
  $('outfit').addEventListener('change', (e) => { state.black = e.target.checked; applyMode(); });
  $('ceilCk').addEventListener('change', (e) => { state.ceil = e.target.checked; refresh(); });
  $('onlyCk').addEventListener('change', (e) => { state.only = e.target.checked; refresh(); });
  $('lights').addEventListener('change', (e) => { state.guides = e.target.checked; applyMode(); });
  $('lbls').addEventListener('change', (e) => { state.labels = e.target.checked; });

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame); const t = clock.getElapsedTime(); model.children[1].rotation.z = Math.sin(t * 0.9) * 0.008;
    if (state.view !== 'cam') controls.update();
    if (state.view === 'cam' && usePost && state.cine) {
      const dev = DEV[state.dev]; dofMat.uniforms.focus.value = camState.d; dofMat.uniforms.aspect.value = camState.asp; dofMat.uniforms.aperture.value = 0.07 * Math.pow(dev.mm / 85, 2) * (14 / camState.d) * dev.ap * 1.4;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, shootCam); renderer.setRenderTarget(null); renderer.render(dofScene, dofCam);
    } else renderer.render(scene, active);
    updateLabels();
  }
  buildBudget(); rebuildAll(); setView('over'); frame();
  window.__plan = { state, setView, refresh, rebuildAll, ST: () => ST, cam: camState };
})();
