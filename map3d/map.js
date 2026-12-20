(function () {
  const H = 114, T = 9, DH = 84, SK = 5, $ = (i) => document.getElementById(i);
  // মাপ ইঞ্চিতে: x = ডান-দিকে (ছবির), z = নিচে (ছবির y)। উচ্চতা y।
  const POLY = [[0, 161], [0, 46], [24, 46], [24, 0], [324, 0], [324, 143], [179, 143], [179, 110], [123, 110], [123, 161]];
  const WALLS = [ // [x1,z1,x2,z2, খোলা[[শুরু,দৈর্ঘ্য,ধরন,নাম]], নাম]
    [0, 161, 0, 46, [[79, 36, 'door', 'অফিস ১ দরজা']], 'বাম দেয়াল'],
    [0, 46, 24, 46, [], 'ভেতরে ঢোকা দেয়াল'],
    [24, 46, 24, 0, [[10, 36, 'door', 'অফিস ২ দরজা']], 'অফিস ২ দেয়াল'],
    [24, 0, 324, 0, [[106, 42, 'door', 'মেইন দরজা']], 'উপরের দেয়াল'],
    [324, 0, 324, 143, [[0, 36, 'door', 'বেডরুম দরজা']], 'ডান দেয়াল'],
    [324, 143, 179, 143, [[112, 29, 'door', 'কিচেন দরজা']], 'কিচেন দেয়াল'],
    [123, 161, 0, 161, [[0, 88, 'glass', 'থাই গ্লাস']], 'থাইয়ের পাশের দেয়াল']
  ];
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
  const stage = $('stage'); stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x15161a);
  const cam = new THREE.PerspectiveCamera(45, 1, 1, 6000);
  const ctl = new THREE.OrbitControls(cam, renderer.domElement); ctl.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x7a7468, 0.35));
  const sun = new THREE.DirectionalLight(0xfff1dd, 0.75); sun.position.set(-150, 520, 380); sun.target.position.set(162, 0, 80); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -260; sc.right = 260; sc.top = 220; sc.bottom = -220; sc.near = 50; sc.far = 1400; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; scene.add(sun, sun.target);
  [[70, 0.18], [162, 0.18], [255, 0.18]].forEach(([x, i]) => { const l = new THREE.PointLight(0xfff0dc, i, 260, 1.6); l.position.set(x, H - 12, 78); scene.add(l); });
  const mk = (c, r = 0.8, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, o));
  const nc = document.createElement('canvas'); nc.width = nc.height = 128; const ng = nc.getContext('2d'); ng.fillStyle = '#ebe6dc'; ng.fillRect(0, 0, 128, 128); for (let i = 0; i < 1800; i++) { const v = 200 + Math.random() * 40; ng.fillStyle = `rgba(${v},${v - 4},${v - 12},.35)`; ng.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  const wt = new THREE.CanvasTexture(nc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(0.03, 0.03); wt.encoding = THREE.sRGBEncoding;
  const mWall = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.92 }), mSk = mk(0xffffff, 0.25), mDoor = mk(0x7a4a22, 0.5), mTile = mk(0x6c7480, 0.28, { metalness: 0.1 }), mHead = mk(0xdcd6ca), mBeam = mk(0xd2ccbf);
  const walls = [], ceilG = new THREE.Group(), skirtG = new THREE.Group(), labG = new THREE.Group(), gridG = new THREE.Group();
  scene.add(ceilG, skirtG, labG, gridG);
  function box(w, h, d, m, x, y, z, ry = 0, g = scene) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; g.add(b); return b; }
  // মেঝে
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'); cx.fillStyle = '#f3f3f1'; cx.fillRect(0, 0, 256, 256); cx.strokeStyle = '#b9b9b4'; cx.lineWidth = 6; cx.strokeRect(0, 0, 256, 256);
  const ft = new THREE.CanvasTexture(cv); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(1 / 20, 1 / 20); ft.anisotropy = 8; ft.encoding = THREE.sRGBEncoding;
  const shp = new THREE.Shape(POLY.map((p) => new THREE.Vector2(p[0], p[1])));
  function flat(y, up = true) { const g = new THREE.ShapeGeometry(shp), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), y, p.getY(i)); const ix = g.index.array; if (up) for (let i = 0; i < ix.length; i += 3) { const b = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = b; } g.computeVertexNormals(); return g; }
  const floor = new THREE.Mesh(flat(0), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.14, metalness: 0.12 })); floor.receiveShadow = true; scene.add(floor);
  // ছাদ (শেপ উল্টো দিকে)
  const ceil = new THREE.Mesh(flat(H, false), mk(0xf5f5f2, 0.9)); ceilG.add(ceil);
  // বিম (আন্দাজ)
  WALLS.forEach(([x1, z1, x2, z2]) => { const L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L; box(L, 12, T, mBeam, (x1 + x2) / 2 + dz * T / 2, H - 6, (z1 + z2) / 2 - dx * T / 2, Math.atan2(-dz, dx), ceilG); });
  box(56, 12, 9, mBeam, 151, H - 6, 105.5, 0, ceilG); box(9, 12, 33, mBeam, 183.5, H - 6, 126.5, 0, ceilG); box(9, 12, 51, mBeam, 118.5, H - 6, 135.5, 0, ceilG);
  [[60, 20], [250, 70]].forEach(([x, z]) => { const dd = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1.5, 24), mk(0xffffff, 0.4)); dd.position.set(x, H - 0.8, z); ceilG.add(dd); const dk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.6, 12), mk(0x111111, 0.4)); dk.position.set(x, H - 1.1, z); ceilG.add(dk); });
  const lens = [];
  function addLabel(txt, x, y, z, col = '#fff', bg = 'rgba(20,20,20,.8)') {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; const w = g.measureText(txt).width + 24; c.width = w; c.height = 52;
    g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; g.fillStyle = bg; g.fillRect(0, 0, w, 52); g.fillStyle = col; g.textBaseline = 'middle'; g.fillText(txt, 12, 27);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(w * 0.19, 52 * 0.19, 1); s.position.set(x, y, z); s.renderOrder = 10; labG.add(s);
  }
  let skLen = 0, wallLen = 0, openArea = 0, doors = [];
  WALLS.forEach((w) => {
    const [x1, z1, x2, z2, ops, nm] = w, L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L, nx = -dz, nz = dx; // ভেতরের দিকের নরমাল
    const ry = Math.atan2(-dz, dx);
    const at = (s, o = 0, y = 0) => [x1 + dx * s - nx * o, y, z1 + dz * s - nz * o];
    const seg = (s0, s1, y0, y1, m, th = T, g = scene, arr = walls) => { const l = s1 - s0; if (l <= 0.01 || y1 <= y0) return; const p = at((s0 + s1) / 2, th / 2, (y0 + y1) / 2); const b = box(l, y1 - y0, th, m, p[0], p[1], p[2], ry, g); if (arr) arr.push(b); return b; };
    const sorted = ops.slice().sort((a, b) => a[0] - b[0]); let cur = 0; wallLen += L;
    sorted.forEach(([s, l, t, name]) => {
      seg(cur, s, 0, H, mWall); if (cur < s) { skLen += s - cur; const p = at((cur + s) / 2, -0.4, SK / 2); box(s - cur, SK, 0.8, mSk, p[0], p[1], p[2], ry, skirtG); }
      cur = s + l;
      if (t === 'door') { seg(s, s + l, DH, H, mHead); openArea += l * DH;
        [[s - 1.5], [s + l + 1.5]].forEach(([q]) => { const p = at(q, T / 2, DH / 2); box(3, DH, T + 1, mDoor, p[0], p[1], p[2], ry); });
        const p2 = at(s + l / 2, T / 2, DH + 1.5); box(l + 6, 3, T + 1, mDoor, p2[0], p2[1], p2[2], ry);
        { const pv = at(s + l, T / 2, 0), og = new THREE.Group(); og.position.set(pv[0], 0, pv[2]); og.rotation.y = ry; const ig = new THREE.Group(); ig.rotation.y = -1.15; const leaf = new THREE.Mesh(new THREE.BoxGeometry(l - 1, DH - 1, 2.2), mDoor); leaf.position.set(-(l - 1) / 2, (DH - 1) / 2, 1.1); leaf.castShadow = leaf.receiveShadow = true; ig.add(leaf); [[-l * 0.28, DH * 0.72], [-l * 0.72, DH * 0.72], [-l * 0.28, DH * 0.3], [-l * 0.72, DH * 0.3]].forEach(([a1, b1]) => { const pn = new THREE.Mesh(new THREE.BoxGeometry(l * 0.34, DH * 0.3, 0.6), mk(0x6a3f1c, 0.45)); pn.position.set(a1, b1, 2.4); ig.add(pn); }); og.add(ig); scene.add(og); }
        const p3 = at(s + l / 2, T + 18, 0.2); box(l, 0.4, 36, mk(0x888a8e, 0.5), p3[0], p3[1], p3[2], ry);
        doors.push([name, l]); const q = at(s + l / 2, -2, DH + 14); if (nm !== undefined) addLabel(name + ' ' + l + '″', q[0], q[1], q[2], '#ffd28a');
      } else if (t === 'glass') { seg(s, s + l, 96, H, mHead); openArea += l * 96;
        const p = at(s + l / 2, T / 2, 48); const gl = box(l, 96, 1.2, new THREE.MeshStandardMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.3, roughness: 0.1 }), p[0], p[1], p[2], ry);
        for (let i = 0; i <= 3; i++) { const pp = at(s + (l * i) / 3, T / 2, 48); box(2, 96, 2.5, mk(0xb0b4ba, 0.4), pp[0], pp[1], pp[2], ry); }
        doors.push([name, l]); const q = at(s + l / 2, -2, 110); addLabel(name + ' ' + l + '″', q[0], q[1], q[2], '#9fd4ff');
      }
    });
    seg(cur, L, 0, H, mWall); if (cur < L) { skLen += L - cur; const p = at((cur + L) / 2, -0.4, SK / 2); box(L - cur, SK, 0.8, mSk, p[0], p[1], p[2], ry, skirtG); }
    if (nm) { const q = at(L / 2, -22, 50); addLabel(nm + ' ' + Math.round(L) + '″', q[0], 6, q[2], '#fff'); }
  });
  // খাঁজ/থাম ১২″ চওড়া × ১৬″ গভীর (আন্দাজ)
  const pil = box(12, H, 16, mWall, 199, H / 2, 8); walls.push(pil); skLen += 12 + 32; [[199, 16.4, 12, 0.8, 0], [193.4, 8, 16, 0.8, 1], [204.6, 8, 16, 0.8, 1]].forEach(([x, z, l, th, r]) => box(r ? th : l, SK, r ? l : th, mSk, x, SK / 2, z, 0, skirtG));
  // ওয়াশরুম ব্লক: ৫৬″ চওড়া, ৬৫″ গভীর (z ১১০ থেকে ১৭৫), থাইয়ের লাইন ছাড়িয়ে ১৪″ বাইরে
  const wr = box(56, H, 65, mTile, 151, H / 2, 142.5); walls.push(wr); addLabel('ওয়াশরুম ৫৬″ × ৬৫″', 151, H + 6, 140, '#cfe3ff');
  skLen += 33 + 51; box(1, 4, 40, mk(0xddd, 0.3), 122, 33, 135); box(14, 3, 16, mk(0xf4f4f4, 0.2), 117, 32, 135); box(1, 28, 20, mk(0xaabbd0, 0.1, { metalness: 0.6 }), 122.4, 56, 135);
  addLabel('পূর্ব দিকের দেয়াল ৩৩″', 179.5, 70, 126, '#cfe3ff'); addLabel('থাই দিকের দেয়াল ৬৫″ (১৪″ বাইরে)', 123, 70, 170, '#cfe3ff');
  // তুলনা: ঢোকার দরজার সাজ
  addLabel('ঢোকার দিক ↓', 151, 140, -40, '#7fb2ff');
  // মেঝের মাপের রেখা ২৪০″
  const lm = new THREE.Mesh(new THREE.BoxGeometry(240, 0.6, 3), mk(0x2f6cf0, 0.5, { emissive: 0x2f6cf0, emissiveIntensity: 0.6 })); lm.position.set(120, 0.5, 150); scene.add(lm); addLabel('১২ টাইল = ২৪০″ (২০ ফিট)', 120, 6, 154, '#9ec1ff');
  // গ্রিড লাইন ২০″
  const gm = new THREE.LineBasicMaterial({ color: 0x9a9a95, transparent: true, opacity: 0.35 }); const pts = [];
  const zmax = (x) => (x < 123 ? 161 : x < 179 ? 110 : 143), xmin = (z) => (z < 46 ? 24 : 0);
  for (let x = 0; x <= 324; x += 20) pts.push(new THREE.Vector3(x, 0.3, x < 24 ? 46 : 0), new THREE.Vector3(x, 0.3, zmax(x)));
  for (let z = 0; z <= 161; z += 20) { const a1 = xmin(z), b1 = z <= 110 ? 324 : z <= 143 ? 324 : 123; if (z > 110 && z <= 143) { pts.push(new THREE.Vector3(a1, 0.3, z), new THREE.Vector3(123, 0.3, z), new THREE.Vector3(179, 0.3, z), new THREE.Vector3(324, 0.3, z)); } else pts.push(new THREE.Vector3(a1, 0.3, z), new THREE.Vector3(b1, 0.3, z)); }
  gridG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gm));
  // হিসাব
  let a = 0; for (let i = 0; i < POLY.length; i++) { const p = POLY[i], q = POLY[(i + 1) % POLY.length]; a += p[0] * q[1] - q[0] * p[1]; } a = Math.abs(a) / 2;
  const floorA = a - 12 * 16, sf = floorA / 144, tiles = floorA / 400, wallA = (wallLen * H - openArea) / 144;
  const f1 = (n, d = 1) => n.toLocaleString('bn-BD', { maximumFractionDigits: d });
  const inPoly = (x, z) => { let c = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, zi] = POLY[i], [xj, zj] = POLY[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  let aW = 0, aE = 0; for (let x = 0.5; x < 324; x++) for (let z = -17.5; z < 161; z++) if (inPoly(x, z)) { if (x < 241) aW++; else aE++; }
  $('areas').innerHTML = [['২৪০″ (১২ টাইল) পর্যন্ত অংশ', f1((aW - 0) / 144) + ' বর্গফুট'], ['কিচেন-বেডরুম দিকের অংশ (২৪১″ এর পর)', f1(aE / 144) + ' বর্গফুট'],['মোট মেঝে', f1(sf) + ' বর্গফুট'], ['২০″ টাইল লাগে', '≈ ' + f1(tiles, 0) + ' টা (+১০% = ' + f1(tiles * 1.1, 0) + ')'], ['ঘরের মাপ (প্রায়)', '২৭ ফিট × ১১.৯–১৩.৪ ফিট'], ['দেয়ালের মোট লম্বা', f1(wallLen / 12) + ' ফিট'], ['দেয়ালের ক্ষেত্রফল', f1(wallA, 0) + ' বর্গফুট'], ['৫″ স্কার্টিং লম্বা', f1(skLen / 12) + ' ফিট'], ['স্কার্টিং টাইল (২০″ লম্বা)', '≈ ' + f1(skLen / 20, 0) + ' টা']].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  $('walls').innerHTML = doors.map((d) => `<tr><td>${d[0]}</td><td>${d[1]}″</td></tr>`).join('') + `<tr><td>ছাদের উচ্চতা (আন্দাজ)</td><td>${f1(H / 12)} ফিট</td></tr><tr><td>দরজার উচ্চতা (আন্দাজ)</td><td>৭ ফিট</td></tr>`;
  $('guess').innerHTML = '✔ ডান দেয়াল ১৪৩″ = ৩৬ + ১০৭<br>✔ বাম দেয়াল ১৬১″ = ৭৯ + ৩৬ + ১০ + ৩৬ (থাইয়ের পাশ ১৮″ বেশি)<br>✔ ওয়াশরুম: পূর্ব দিক ৩৩″, থাই দিক ৬৫″ (১৪″ বাইরে)<br>✔ কিচেন দরজা ওয়াশরুমের গা ঘেঁষে (ফাঁক ~৪″)<br>✔ উপরের দেয়াল সোজা: ৭৭+২৯+৪২+২১+১২+২১+৯৮ = ৩০০″ (২৪″ থেকে শুরু)<br>• ১১০″ দেয়াল আঁকায় ৯৮″ (খাঁজ ১২″ বাদ দিয়ে মেলাতে)<br>• ছাদের বিম সব দেয়ালের ওপর ১২″ গভীর, ওয়াশরুম ঘিরেও (ছবি দেখে আন্দাজ)<br>• ওয়াশরুমের বেসিন, আয়না, দরজার জায়গা আন্দাজ<br>• খাঁজ ১২″ × ১৬″ আন্দাজ';

  // ===== স্টুডিও লেয়ার =====
  const studioG = new THREE.Group(); scene.add(studioG);
  function sLab(txt, x, y, z, col = '#fff', bg = 'rgba(20,20,20,.85)') {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; const w = g.measureText(txt).width + 24; c.width = w; c.height = 52;
    g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; g.fillStyle = bg; g.fillRect(0, 0, w, 52); g.fillStyle = col; g.textBaseline = 'middle'; g.fillText(txt, 12, 27);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(w * 0.19, 52 * 0.19, 1); s.position.set(x, y, z); s.renderOrder = 11; studioG.add(s);
  }
  function pleat(c1, c2) { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); gr.addColorStop(0, c1); gr.addColorStop(0.5, c2); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(i * 16, 0, 16, 8); } const tx = new THREE.CanvasTexture(c); tx.wrapS = THREE.RepeatWrapping; return tx; }
  // ১) ব্যাকড্রপ পর্দা — পূর্ব দেয়াল (বেডরুম দরজার পরের ১০৭″ খালি দেয়াল)
  box(1.5, 108, 107, new THREE.MeshStandardMaterial({ map: pleat('#e6dccb', '#f7f1e6'), roughness: 0.95 }), 322.2, 54, 89.5, 0, studioG);
  box(2, 2, 109, mk(0x888888, 0.4), 321.5, 109, 89.5, 0, studioG);
  // ২) থাই গ্লাসে ব্ল্যাকআউট পর্দা (আলো কন্ট্রোল)
  box(88, 100, 1.5, new THREE.MeshStandardMaterial({ map: pleat('#2b2b2e', '#3c3c40'), roughness: 0.95 }), 79, 50, 159.3, 0, studioG);
  box(90, 2, 2, mk(0x888888, 0.4), 79, 101, 158.5, 0, studioG);
  // ৩) মডেলের জায়গা
  const SX = 285, SZ = 89.5;
  const ring = new THREE.Mesh(new THREE.RingGeometry(14, 18, 40), new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(SX, 0.4, SZ); studioG.add(ring);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(8, 11, 54, 20), mk(0x222222, 0.9)); body.position.set(SX, 27, SZ); body.castShadow = true; studioG.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(6.5, 20, 16), mk(0x222222, 0.9)); head.position.set(SX, 60.5, SZ); head.castShadow = true; studioG.add(head);
  sLab('মডেল দাঁড়াবে', SX, 76, SZ, '#111', 'rgba(255,200,120,.95)');
  // ৪) ক্যামেরা জায়গা (লেন্স অনুযায়ী)
  [['৫০mm ফুল-বডি', 175, 0xff4d4d], ['৮৫mm কোমর-থেকে-উপর', 166, 0x4da6ff], ['১৬mm ফুল-বডি', 77, 0x55d96a]].forEach(([n, d, col], i) => {
    const x = SX - d, z = SZ + (i - 1) * 0; const g = new THREE.Group(); g.position.set(x, 48, z + (i - 1) * 14);
    const b = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), mk(0x111111, 0.5)); const l = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5, 14), mk(col, 0.4)); l.rotation.z = Math.PI / 2; l.position.x = 5.5; g.add(b, l); studioG.add(g);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 48, 6), mk(0x333333, 0.5)); st.position.set(x, 24, z + (i - 1) * 14); studioG.add(st);
    const pts = [new THREE.Vector3(x, 0.6, z + (i - 1) * 14), new THREE.Vector3(SX, 0.6, SZ)]; studioG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col })));
    sLab(n + ' · ' + (d / 12).toFixed(1) + ' ফিট', x, 66 - i * 0, z + (i - 1) * 14, '#fff', 'rgba(' + [[160, 30, 30], [20, 90, 170], [20, 120, 50]][i] + ',.92)');
  });
  // ৫) ছাদের ব্যাটেন লাইট (৪ ফিট)
  const mLed = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 1.4 });
  [['সামনে ৬০W', 232, 55], ['সামনে ৬০W', 232, 124], ['ব্যাকড্রপ ৪০W', 311, 50], ['ব্যাকড্রপ ৪০W', 311, 129], ['রিম ৪০W', 297, 89.5]].forEach(([n, x, z]) => {
    box(3, 2.5, 46, mLed, x, H - 1.3, z, 0, studioG); sLab(n, x, H - 14, z, '#222', 'rgba(255,235,150,.95)');
    const p = new THREE.PointLight(0xfff2d8, 0.12, 200); p.position.set(x, H - 6, z); studioG.add(p);
  });
  // ৬) ক্যামেরার পেছনের ফাঁকা জায়গা
  sLab('পেছনে ফাঁকা: আসবাব/সরঞ্জাম', 70, 20, 70, '#fff', 'rgba(60,60,60,.85)');
  window.__studio = studioG;
  // ভিউ
  const V = { studio: [[200, 430, 330], [190, 0, 70]], orbit: [[-190, 340, 360], [162, 0, 80]], top: [[162, 540, 82], [162, 0, 81.6]], in: [[151, 64, 8], [162, 44, 130]], west: [[250, 70, 90], [0, 50, 70]], east: [[60, 70, 70], [324, 50, 60]] };
  let cur = 'orbit';
  function setView(v) { cur = v; const [p, t] = V[v]; cam.position.set(...p); ctl.target.set(...t); cam.fov = v === 'in' ? 70 : 45; cam.updateProjectionMatrix(); ctl.update(); $('cCeil').checked = v !== 'top' && v !== 'studio'; apply(); document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
  function apply() { ceilG.visible = $('cCeil').checked; ceilG.children.forEach((c, i) => { if (i > 0) c.visible = $('cBeam').checked; }); skirtG.visible = $('cSkirt').checked; labG.visible = $('cLab').checked; gridG.visible = $('cGrid').checked; studioG.visible = $('cStudio').checked; const g = $('cGlass').checked; walls.forEach((b) => { b.material = b.material.clone(); b.material.transparent = g; b.material.opacity = g ? 0.25 : 1; b.material.depthWrite = !g; }); }
  document.querySelectorAll('#views button').forEach((b) => b.onclick = () => setView(b.dataset.v));
  ['cCeil', 'cBeam', 'cSkirt', 'cLab', 'cGlass', 'cGrid', 'cStudio'].forEach((i) => $(i).onchange = apply);
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); resize(); setView('orbit');
  (function loop() { requestAnimationFrame(loop); ctl.update(); renderer.render(scene, cam); })();
  window.__map = { setView, apply, cam, ctl, scene };
})();
