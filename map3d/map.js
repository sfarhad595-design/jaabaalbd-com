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
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.physicallyCorrectLights = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
  const stage = $('stage'); stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x15161a);
  const cam = new THREE.PerspectiveCamera(45, 1, 1, 6000);
  const ctl = new THREE.OrbitControls(cam, renderer.domElement); ctl.enableDamping = true;
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0x7a7468, 0.35); scene.add(hemi); const roomPts = [];
  const sun = new THREE.DirectionalLight(0xfff1dd, 0.75); sun.position.set(-150, 520, 380); sun.target.position.set(162, 0, 80); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -260; sc.right = 260; sc.top = 220; sc.bottom = -220; sc.near = 50; sc.far = 1400; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; scene.add(sun, sun.target);
  [[70, 0.18], [162, 0.18], [255, 0.18]].forEach(([x, i]) => { const l = new THREE.PointLight(0xfff0dc, i, 260, 1.6); l.position.set(x, H - 12, 78); scene.add(l); roomPts.push(l); });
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
  const studioG = new THREE.Group(); scene.add(studioG); const sLabG = new THREE.Group(); studioG.add(sLabG);
  function sLab(txt, x, y, z, col = '#fff', bg = 'rgba(20,20,20,.85)') {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; const w = g.measureText(txt).width + 24; c.width = w; c.height = 52;
    g.font = 'bold 34px "Noto Sans Bengali",sans-serif'; g.fillStyle = bg; g.fillRect(0, 0, w, 52); g.fillStyle = col; g.textBaseline = 'middle'; g.fillText(txt, 12, 27);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(w * 0.19, 52 * 0.19, 1); s.position.set(x, y, z); s.renderOrder = 11; sLabG.add(s);
  }
  function pleat(c1, c2) { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); gr.addColorStop(0, c1); gr.addColorStop(0.5, c2); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(i * 16, 0, 16, 8); } const tx = new THREE.CanvasTexture(c); tx.wrapS = THREE.RepeatWrapping; return tx; }
  // ১) ব্যাকড্রপ পর্দা — পূর্ব দেয়াল (বেডরুম দরজার পরের ১০৭″ খালি দেয়াল)
  box(1.5, 108, 107, new THREE.MeshStandardMaterial({ map: pleat('#e6dccb', '#f7f1e6'), roughness: 0.95 }), 322.2, 54, 89.5, 0, studioG);
  box(2, 2, 109, mk(0x888888, 0.4), 321.5, 109, 89.5, 0, studioG);
  // ২) থাই গ্লাসে ব্ল্যাকআউট পর্দা (আলো কন্ট্রোল)
  const thaiCur = box(88, 100, 1.5, new THREE.MeshStandardMaterial({ map: pleat('#2b2b2e', '#3c3c40'), roughness: 0.95 }), 79, 50, 159.3, 0, studioG);
  const thaiRod = box(90, 2, 2, mk(0x888888, 0.4), 79, 101, 158.5, 0, studioG);
  // ৩) মডেলের জায়গা
  const SX = 285, SZ = 89.5;
  const ring = new THREE.Mesh(new THREE.RingGeometry(14, 18, 40), new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(SX, 0.4, SZ); studioG.add(ring);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(8, 11, 54, 20), mk(0x222222, 0.9)); body.position.set(SX, 27, SZ); body.castShadow = true; studioG.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(6.5, 20, 16), mk(0x222222, 0.9)); head.position.set(SX, 60.5, SZ); head.castShadow = true; studioG.add(head);
  sLab('মডেল দাঁড়াবে', SX, 76, SZ, '#111', 'rgba(255,200,120,.95)');
  // ৪) ক্যামেরা জায়গা (লেন্স অনুযায়ী)
  [['৫০mm ফুল-বডি', 175, 0xff4d4d], ['৮৫mm কোমর-থেকে-উপর', 166, 0x4da6ff], ['১৬mm ফুল-বডি', 77, 0x55d96a]].forEach(([n, d, col], i) => {
    const x = SX - d, z = SZ + (i - 1) * 0; const g = new THREE.Group(); g.position.set(x, 48, z + (i - 1) * 14);
    const b = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), mk(0x111111, 0.5)); const l = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5, 14), mk(col, 0.4)); l.rotation.z = Math.PI / 2; l.position.x = 5.5; g.add(b, l); g.userData.cm = true; studioG.add(g);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 48, 6), mk(0x333333, 0.5)); st.position.set(x, 24, z + (i - 1) * 14); st.userData.cm = true; studioG.add(st);
    const pts = [new THREE.Vector3(x, 0.6, z + (i - 1) * 14), new THREE.Vector3(SX, 0.6, SZ)]; studioG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col })));
    sLab(n + ' · ' + (d / 12).toFixed(1) + ' ফিট', x, 66 - i * 0, z + (i - 1) * 14, '#fff', 'rgba(' + [[160, 30, 30], [20, 90, 170], [20, 120, 50]][i] + ',.92)');
  });

  // ===== ফিজিক্যাল লাইট সিস্টেম (লুমেন → লাক্স → ক্যামেরা এক্সপোজার) =====
  const M = 0.0254, KC = 1550, PI = Math.PI;
  THREE.RectAreaLightUniformsLib.init();
  const SZ0 = 89.5;
  const LIGHTS = [
    { id: 'key', n: 'কী লাইট — ২৪″ সফটবক্স ১০০W (কিনব)', k: 'box', p: [205, 66, 52], t: [285, 58, 89.5], w: 24, h: 24, lm: 4500, sh: true },
    { id: 'fill', n: 'ফিল — সাদা ফোমবোর্ড', k: 'board', p: [205, 42, 128], t: [285, 45, 89.5], w: 34, h: 44 },
    { id: 'f1', n: 'ছাদ সামনে ৬০W (১)', k: 'bat', p: [232, H - 2, 55], t: [232, 0, 55], lm: 5400 },
    { id: 'f2', n: 'ছাদ সামনে ৬০W (২)', k: 'bat', p: [232, H - 2, 124], t: [232, 0, 124], lm: 5400 },
    { id: 'b1', n: 'ছাদ ব্যাকড্রপ ৪০W (১)', k: 'bat', p: [311, H - 2, 50], t: [322, 40, 50], lm: 3600 },
    { id: 'b2', n: 'ছাদ ব্যাকড্রপ ৪০W (২)', k: 'bat', p: [311, H - 2, 129], t: [322, 40, 129], lm: 3600 },
    { id: 'rim', n: 'ছাদ রিম ৪০W (মডেলের পেছনে)', k: 'bat', p: [297, H - 2, 89.5], t: [284, 50, 89.5], lm: 3600 },
    { id: 'rack', n: 'র‍্যাক লাইট ৪০W', k: 'bat', ax: 'x', p: [62, H - 2, 40], t: [62, 40, 4], lm: 3600 },
    { id: 'win', n: 'থাই জানালা (পর্দা খোলা, দিনের আলো)', k: 'win', p: [79, 50, 160.5], t: [79, 50, 100], w: 88, h: 96 }
  ];
  let ambE = 0, shootOn = false, WIN_NITS = 1800;
  const lightsUI = $('lightsList');
  const area = (L) => (L.w * M) * (L.h * M);
  LIGHTS.forEach((L) => {
    L.on = L.id !== 'win' && L.id !== 'rack';
    if (L.k === 'bat') { L.w = L.ax === 'x' ? 46 : 4; L.h = L.ax === 'x' ? 4 : 46; }
    const ra = new THREE.RectAreaLight(0xfff3e0, 1, L.w, L.h); ra.position.set(...L.p);
    ra.up.set(...(L.k === 'bat' && L.ax !== 'x' ? [0, 0, 1] : [0, 1, 0])); studioG.add(ra); ra.lookAt(...L.t); L.ra = ra;
    if (L.k === 'win') ra.color.set(0xeaf2ff);
    if (L.k === 'box') {
      const sp = new THREE.SpotLight(0xfff3e0, 0.3 * L.lm / PI * KC, 0, 0.75, 0.9, 2); sp.position.set(...L.p); sp.target.position.set(...L.t); studioG.add(sp, sp.target);
      sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 10; sp.shadow.camera.far = 300; sp.shadow.bias = -0.0008; sp.shadow.radius = 6; L.sp = sp;
    }
    if (L.k !== 'win') {
      const mat = L.k === 'board' ? mk(0xf4f4f4, 0.8) : new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 3000 });
      const fx = new THREE.Mesh(new THREE.BoxGeometry(L.w, L.h, L.k === 'bat' ? 2 : 3), mat); fx.position.copy(ra.position); fx.quaternion.copy(ra.quaternion); studioG.add(fx); L.fx = fx; L.mat = mat;
      if (L.k === 'box' || L.k === 'board') { const pole = box(1.4, L.p[1] - 6, 1.4, mk(0x222222, 0.5), L.p[0], (L.p[1] - 6) / 2, L.p[2], 0, studioG); pole.castShadow = false; }
    }
    sLab((L.k === 'board' ? '⬜ ' : '💡 ') + L.n.split(' —')[0].split(' (')[0], L.p[0], Math.min(L.p[1] + 16, H - 8), L.p[2], '#222', 'rgba(255,235,150,.95)');
    const lb = document.createElement('label'); lb.innerHTML = '<input type="checkbox"' + (L.on ? ' checked' : '') + '> ' + L.n; lightsUI.appendChild(lb); L.cb = lb.firstChild;
    L.cb.onchange = () => { L.on = L.cb.checked; $('cShoot').checked = true; refresh(); };
  });
  const byId = (i) => LIGHTS.find((L) => L.id === i);
  const nitsOf = (L) => L.k === 'win' ? WIN_NITS : L.k === 'board' ? L.nits || 0 : L.lm / (PI * area(L));
  // একটি বিন্দুতে লাক্স (লুমেন/দূরত্ব²/কোণ হিসাব; আড়াল ধরা হয়নি)
  const _v = new THREE.Vector3(), _q = new THREE.Vector3();
  function phiOf(f) { let s = 0; LIGHTS.forEach((L) => { if (!L.on || (f && !f(L))) return; if (L.lm) s += L.lm; else if (L.k === 'win') s += PI * WIN_NITS * area(L); }); return s; }
  function luxAt(p, n, skip, flt) {
    if (!shootOn) return NaN; let E = flt ? ambE * phiOf(flt) / Math.max(phiOf(null), 1) : ambE;
    const P = new THREE.Vector3(...p), N = new THREE.Vector3(...n).normalize();
    LIGHTS.forEach((L) => {
      if (!L.on || L === skip || (flt && !flt(L))) return; const nits = nitsOf(L); if (!nits) return;
      const ra = L.ra, ex = new THREE.Vector3(1, 0, 0).applyQuaternion(ra.quaternion), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(ra.quaternion), ez = new THREE.Vector3(0, 0, -1).applyQuaternion(ra.quaternion);
      const nx = Math.min(6, Math.ceil(L.w / 12)), ny = Math.min(6, Math.ceil(L.h / 12)), As = area(L) / (nx * ny);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        _v.copy(ra.position).addScaledVector(ex, ((i + 0.5) / nx - 0.5) * L.w).addScaledVector(ey, ((j + 0.5) / ny - 0.5) * L.h);
        _q.subVectors(P, _v); const d = _q.length() * M; if (d < 0.05) continue; _q.normalize();
        const ce = ez.dot(_q), cr = -N.dot(_q); if (ce <= 0 || cr <= 0) continue;
        E += nits * As * ce * cr / (d * d);
      }
    });
    return E;
  }
  function fillUpdate() { const f = byId('fill'); const c = [f.p[0], f.p[1], f.p[2]]; const n = [f.t[0] - f.p[0], 0, f.t[2] - f.p[2]]; const E = luxAt(c, n, f); f.nits = shootOn && f.on ? 0.85 * (E || 0) / PI : 0; f.ra.intensity = f.nits; }
  // ক্যামেরা এক্সপোজার
  const ISOS = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400];
  $('exISO').innerHTML = ISOS.map((v) => '<option' + (v === 800 ? ' selected' : '') + '>' + v + '</option>').join('');
  const expM = () => 0.00804 * (1 / +$('exT').value) * +$('exISO').value / (Math.pow(+$('exF').value, 2));
  let curST = null; const camP = () => new THREE.Vector3(...(curST ? curST.cam : [110, 52, 89.5]));
  function facePt() { const m = curST && curST.mp ? curST.mp : [285, 89.5]; return m; }
  function faceInfo() {
    const m = facePt(), c = camP(); const dir = new THREE.Vector3(c.x - m[0], 0, c.z - m[1]).normalize(); const per = new THREE.Vector3(-dir.z, 0, dir.x);
    const pt = (o) => [m[0] + per.x * o, 59, m[1] + per.z * o];
    const n = [dir.x, 0, dir.z];
    return { face: luxAt(pt(0), n), l: luxAt(pt(-4), n), r: luxAt(pt(4), n), body: luxAt([m[0], 36, m[1]], n) };
  }
  function refresh() {
    shootOn = $('cShoot').checked;
    const win = byId('win'); WIN_NITS = +$('winSel').value; win.on = WIN_NITS > 0 && win.cb.checked;
    thaiCur.visible = !win.on; thaiRod.visible = true;
    let phi = 0; LIGHTS.forEach((L) => { if (L.on && L.lm) phi += L.lm; }); if (win.on) phi += PI * WIN_NITS * area(win);
    ambE = 0.5 * phi / 109 / (1 - 0.5) * 0.5 / 0.5 * 0.5;   // ঘরের ভেতরের বাউন্স (ρ≈০.৫, মোট পৃষ্ঠ ≈১০৯ m²)
    hemi.color.set(shootOn ? 0xfff1de : 0xfff6ea); hemi.groundColor.set(shootOn ? 0xfff1de : 0x7a7468);
    hemi.intensity = shootOn ? ambE : 250; sun.intensity = shootOn ? 0 : 300; sun.visible = !shootOn;
    LIGHTS.forEach((L) => { const v = shootOn && L.on; L.ra.visible = v; if (L.sp) L.sp.visible = v; if (L.mat && L.k !== 'board') L.mat.emissiveIntensity = L.on ? 3000 : 0; });
    fillUpdate();
    LIGHTS.forEach((L) => { if (L.k === 'box' || L.k === 'bat') L.ra.intensity = nitsOf(L) * (L.sh ? 0.7 : 1); if (L.k === 'win') L.ra.intensity = WIN_NITS; });
    renderer.toneMappingExposure = shootOn ? expM() : 0.0035;
    report(); drawHeat(); if (shootOn) srcTable(); else $('srcTable').innerHTML = '';
  }
  function report() {
    const el = $('readout'); if (!shootOn) { el.innerHTML = 'শুটিং মোড বন্ধ। চালু করলে লাক্স ও এক্সপোজার দেখাবে।'; return; }
    const f = faceInfo(), bk = luxAt([321, 54, SZ0], [-1, 0, 0]);
    const v = expM() * 0.35 * f.face / PI, ev = Math.log2(Math.max(v, 1e-6) / 0.38), st = Math.abs(Math.log2(Math.max(f.l, 1) / Math.max(f.r, 1)));
    const need = autoISO(true);
    el.innerHTML = 'মুখে আলো: <b>' + Math.round(f.face) + ' লাক্স</b><br>শরীরে: <b>' + Math.round(f.body) + '</b> · ব্যাকড্রপে: <b>' + Math.round(bk) + '</b> লাক্স<br>গালের দুই পাশের পার্থক্য: <b>' + st.toFixed(1) + ' স্টপ</b> ' + (st < 0.4 ? '(সমান, ফ্ল্যাট)' : st < 1.3 ? '(সুন্দর শেপ)' : '(কড়া ছায়া)') + '<br>এখনকার সেটিংয়ে মুখ: <b>' + (Math.abs(ev) < 0.4 ? 'ঠিক এক্সপোজার ✔' : ev > 0 ? ev.toFixed(1) + ' স্টপ ওভার (বেশি উজ্জ্বল)' : (-ev).toFixed(1) + ' স্টপ আন্ডার (অন্ধকার)') + '</b><br>ঠিক এক্সপোজারে ISO লাগবে ≈ <b>' + need + '</b> (FX30: ৮০০ ও ২৫০০ সবচেয়ে পরিষ্কার)';
  }
  function autoISO(dry) {
    const f = faceInfo(); if (!(f.face > 1)) return '—'; const m = 0.38 * PI / (0.35 * f.face); const S = m * Math.pow(+$('exF').value, 2) * (+$('exT').value) / 0.00804;
    let best = ISOS.reduce((a, b) => Math.abs(Math.log(b / S)) < Math.abs(Math.log(a / S)) ? b : a);
    if (dry) return best + (S > 6400 || S < 100 ? ' (সীমার বাইরে: ' + Math.round(S) + ')' : ''); $('exISO').value = best; refresh();
  }
  $('exAuto').onclick = () => autoISO(false);
  ['exISO', 'exF', 'exT', 'winSel'].forEach((i) => $(i).onchange = refresh);
  $('cShoot').onchange = refresh;
  window.setLights = (ids) => { LIGHTS.forEach((L) => { L.on = ids === 'all' ? L.id !== 'win' : ids === 'none' ? false : ids.indexOf(L.id) >= 0; L.cb.checked = L.on; }); refresh(); };
  const CEIL = ['f1', 'f2', 'b1', 'b2', 'rim', 'rack'];
  document.querySelectorAll('#lightPresets button').forEach((b) => b.onclick = () => {
    const m = b.dataset.p; $('cShoot').checked = true;
    if (m === 'all') setLights('all'); else if (m === 'none') setLights('none');
    else if (m === 'noceil') setLights(['key', 'fill']);
    else if (m === 'ceilonly') setLights(CEIL.filter((i) => i !== 'rack'));
    else if (m === 'recommend') setLights(['key', 'fill', 'b1', 'b2', 'rim']);
    autoISO(false);
  });
  // লাক্স ম্যাপ (মেঝে + দেয়াল, ব্যান্ড রঙ + সংখ্যা)
  const HC = 12, heatC = document.createElement('canvas'); heatC.width = 54 * HC; heatC.height = 30 * HC; const heatT = new THREE.CanvasTexture(heatC);
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(324, 180), new THREE.MeshBasicMaterial({ map: heatT, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false }));
  heat.rotation.x = -PI / 2; heat.renderOrder = 4; heat.visible = false; scene.add(heat);
  const BANDS = [[30, '#1b1b6b'], [60, '#2a4bd0'], [120, '#2aa3e0'], [250, '#1fbf8f'], [500, '#a6d93a'], [900, '#f2d21b'], [1500, '#ff8a1f'], [1e9, '#e8222a']];
  const bandCol = (E) => BANDS.find((b) => E <= b[0])[1];
  $('legend').innerHTML = '<div style="margin-bottom:3px"><b>লাক্স</b> (কত আলো পড়ছে)</div>' + BANDS.map((b, i) => '<span style="display:inline-block;margin-right:6px"><i style="display:inline-block;width:12px;height:12px;background:' + b[1] + ';vertical-align:middle"></i> ' + (i === 0 ? '≤30' : i === 7 ? '১৫০০+' : '≤' + b[0]) + '</span>').join('');
  const FL = { all: null, shoot: (L) => L.id === 'key' || L.id === 'fill', ceil: (L) => ['f1', 'f2', 'b1', 'b2', 'rim', 'rack'].indexOf(L.id) >= 0, win: (L) => L.id === 'win' };
  const curFlt = () => FL[$('heatSrc').value];
  const wallHeat = [];
  WALLS.forEach((w) => {
    const [x1, z1, x2, z2, doors] = w, L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L, nx = -dz, nz = dx, cols = Math.ceil(L / 4), rows = Math.ceil(H / 4);
    const c = document.createElement('canvas'); c.width = cols * 4; c.height = rows * 4; const tx = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(cols * 4, rows * 4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(x1 + dx * cols * 2 + nx * 2.6, rows * 2, z1 + dz * cols * 2 + nz * 2.6); m.rotation.y = Math.atan2(nx, nz); m.visible = false; m.renderOrder = 4; scene.add(m);
    wallHeat.push({ m, c, tx, x1, z1, dx, dz, nx, nz, cols, rows, doors: doors || [] });
  });
  function drawHeat() {
    const sh = shootOn, onF = $('cHeat').checked && sh, onW = $('cHeatW').checked && sh, flt = curFlt();
    heat.visible = onF; $('legend').style.display = (onF || onW) ? 'block' : 'none';
    wallHeat.forEach((w) => w.m.visible = onW);
    if (onW) wallHeat.forEach((w) => {
      const g = w.c.getContext('2d'); g.clearRect(0, 0, w.c.width, w.c.height);
      for (let j = 0; j < w.rows; j++) for (let i = 0; i < w.cols; i++) {
        const s = (i + 0.5) * 4, y = H - (j + 0.5) * 4; if (y < 0) continue; if (w.doors.some((d) => s >= d[0] && s <= d[0] + d[1] && y < 84)) continue;
        g.fillStyle = bandCol(luxAt([w.x1 + w.dx * s + w.nx * 2.6, y, w.z1 + w.dz * s + w.nz * 2.6], [w.nx, 0, w.nz], null, flt)); g.fillRect(i * 4, j * 4, 4, 4);
      }
      w.tx.needsUpdate = true;
    });
    if (!onF) return;
    const hh = +$('heatH').value; heat.position.set(162, hh + 0.4, 90);
    const g = heatC.getContext('2d'); g.clearRect(0, 0, heatC.width, heatC.height); g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = '#fff';
    for (let j = 0; j < 30; j++) for (let i = 0; i < 54; i++) {
      const x = (i + 0.5) * 6, z = (j + 0.5) * 6; if (!inPoly(x, z)) continue;
      const E = luxAt([x, hh, z], [0, 1, 0], null, flt); g.fillStyle = bandCol(E); g.fillRect(i * HC, j * HC, HC, HC);
      if (i % 4 === 2 && j % 4 === 2) { g.fillStyle = '#fff'; g.strokeText(Math.round(E), (i + 0.5) * HC, (j + 0.5) * HC); g.fillText(Math.round(E), (i + 0.5) * HC, (j + 0.5) * HC); }
    }
    heatT.needsUpdate = true;
  }
  function srcTable() {
    const sets = [['সব লাইট', null], ['শুধু শুটিং লাইট (কী+ফিল)', FL.shoot], ['শুধু ছাদ লাইট', FL.ceil], ['শুধু জানালা', FL.win]];
    let rows = ''; sets.forEach(([n, f]) => {
      const face = luxAt([285, 59, 89.5], [-1, 0, 0], null, f), bk = luxAt([321, 54, 89.5], [-1, 0, 0], null, f); let s = 0, c = 0;
      for (let x = 6; x < 324; x += 12) for (let z = 6; z < 160; z += 12) if (inPoly(x, z)) { s += luxAt([x, 60, z], [0, 1, 0], null, f); c++; }
      rows += '<tr><td>' + n + '</td><td>' + Math.round(face) + '</td><td>' + Math.round(bk) + '</td><td>' + Math.round(s / c) + '</td></tr>';
    });
    $('srcTable').innerHTML = '<tr style="color:#aaa;font-size:12px"><td>লাইট</td><td>মুখ</td><td>ব্যাকড্রপ</td><td>ঘরের গড়</td></tr>' + rows;
  }
  ['cHeat', 'cHeatW', 'heatH', 'heatSrc'].forEach((i) => $(i).onchange = drawHeat);
  // ক্লিক করে লাক্স মাপা
  const rc = new THREE.Raycaster(), mp = new THREE.Vector2(); let dn = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { dn = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 4 || !$('cProbe').checked || !shootOn) return;
    const r = renderer.domElement.getBoundingClientRect(); mp.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(mp, cam);
    const hit = rc.intersectObjects(scene.children, true).find((h) => h.face && h.object.type === 'Mesh' && h.object.visible && !h.object.isReflector);
    if (!hit) return; const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); if (n.dot(rc.ray.direction) > 0) n.negate();
    const E = luxAt(hit.point.toArray(), n.toArray()); $('probe').textContent = '📍 এই বিন্দুতে আলো ≈ ' + Math.round(E) + ' লাক্স'; $('probe').style.display = 'block';
  });

  // ===== মডেল, প্রপস, স্টেশন =====
  const propsG = new THREE.Group(); studioG.add(propsG);
  const MODELS = []; const fabric = mk(0xc9a0a0, 0.92), skin = mk(0xd8a98a, 0.55);
  function model(x, z, dx, dz) {
    const pr = [[0, 0], [15, 0], [14.5, 6], [12.5, 22], [9.5, 36], [9, 42], [10.5, 49], [8, 53], [4.5, 55.5], [0, 56]];
    const lg = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 56), pa = lg.attributes.position;
    for (let i = 0; i < pa.count; i++) { const X = pa.getX(i), Y = pa.getY(i), Z = pa.getZ(i), th = Math.atan2(Z, X), k = 1 + 0.045 * Math.sin(th * 9) * (1 - Y / 80); pa.setX(i, X * k); pa.setZ(i, Z * k); }
    lg.computeVertexNormals();
    const body = new THREE.Mesh(lg, fabric); const head = new THREE.Mesh(new THREE.SphereGeometry(6.6, 28, 20), fabric); head.scale.set(1, 1.18, 1.05); head.position.y = 62;
    const face = new THREE.Mesh(new THREE.SphereGeometry(4.3, 20, 16), skin); face.scale.set(0.95, 1.25, 0.5); face.position.set(0, 61.5, 5.2);
    const armG = new THREE.CylinderGeometry(2.6, 2.2, 28, 12); const a1 = new THREE.Mesh(armG, fabric), a2 = new THREE.Mesh(armG, fabric); a1.position.set(-11, 36, 1); a2.position.set(11, 36, 1); a1.rotation.z = 0.08; a2.rotation.z = -0.08;
    const g = new THREE.Group(); g.add(body, head, face, a1, a2); g.children.forEach((c) => { c.castShadow = true; c.receiveShadow = true; });
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(dx, dz); studioG.add(g); MODELS.push(g);
  }
  model(285, 89.5, -1, 0); model(262, 44, 0, -1); model(292, 112, -0.84, -0.54);
  [[285, 89.5], [262, 44], [292, 112]].forEach(([x, z]) => { const r = new THREE.Mesh(new THREE.RingGeometry(16, 19, 40), new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.4, z); studioG.add(r); });
  $('fabSel').onchange = () => { fabric.color.set($('fabSel').value); refresh(); };
  // S3 কর্নারের দ্বিতীয় পর্দা (কিচেন দেয়ালে)
  box(107, 108, 1.5, new THREE.MeshStandardMaterial({ map: pleat('#e6dccb', '#f7f1e6'), roughness: 0.95 }), 268.5, 54, 141.3, 0, studioG);
  // S2 আয়না (উত্তর দেয়ালে ঠেস দিয়ে)
  box(27, 69, 1.6, mk(0x7a5230, 0.6), 262, 38, 1.7, 0, studioG); { const rf = new THREE.Reflector(new THREE.PlaneGeometry(22, 64), { textureWidth: 512, textureHeight: 1024, color: 0xd8e4ea, clipBias: 0.003 }); const rt = rf.getRenderTarget(); rt.texture.type = THREE.HalfFloatType; rt.texture.format = THREE.RGBAFormat; rf.position.set(262, 38, 2.7); studioG.add(rf); }
  // S4 টেবিল + প্রোডাক্ট
  box(48, 1.6, 26, mk(0x9b7650, 0.7), 55, 30, 125, 0, propsG); [[-21, -10], [21, -10], [-21, 10], [21, 10]].forEach(([dx, dz]) => box(2, 30, 2, mk(0x5a4330, 0.7), 55 + dx, 15, 125 + dz, 0, propsG));
  box(18, 2.5, 14, mk(0xd9c3d0, 0.9), 48, 32, 125, 0.3, propsG); box(14, 2, 12, mk(0x3a3a46, 0.9), 62, 32, 126, -0.2, propsG);
  // S5 কাপড়ের র‍্যাক (উত্তর দেয়ালে)
  box(64, 1.4, 1.4, mk(0xb0b0b0, 0.3, { metalness: 0.8 }), 62, 68, 12, 0, propsG); [-30, 30].forEach((d) => box(1.4, 68, 1.4, mk(0xb0b0b0, 0.3, { metalness: 0.8 }), 62 + d, 34, 12, 0, propsG));
  [0xb98a8a, 0x2f3a55, 0x7b8f7a, 0x6b5b73, 0xc8b79a, 0x222222].forEach((c, i) => box(5, 44, 14, mk(c, 0.9), 40 + i * 8.5, 44, 12, 0, propsG));
  // ব্যাকগ্রাউন্ড প্রপস (ব্যাকড্রপের পাশে)
  box(70, 0.6, 70, mk(0xd8c9ae, 1), 285, 0.4, 89.5, 0, propsG);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(7, 5, 12, 14), mk(0xa0603c, 0.8)); pot.position.set(308, 6, 150 - 100 + 0); pot.position.set(308, 6, 50); propsG.add(pot);
  [[0, 20, 0, 9], [4, 30, 2, 8], [-4, 28, -2, 8]].forEach(([dx, y, dz, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mk(0x3f7d3f, 0.9)); s.position.set(308 + dx, 12 + y, 50 + dz); s.castShadow = true; propsG.add(s); });
  box(1.5, 36, 24, mk(0xefe6d4, 0.9), 318, 42, 120, 0, propsG).visible = false;
  sLab('S2 আয়না', 262, 80, 8, '#fff', 'rgba(150,60,150,.92)'); sLab('S3 কর্নার', 300, 80, 125, '#fff', 'rgba(20,120,120,.92)'); sLab('S4 টেবিল (জানালার আলো)', 55, 48, 125, '#fff', 'rgba(150,100,20,.92)'); sLab('S5 র‍্যাক', 62, 78, 12, '#fff', 'rgba(90,90,160,.92)');
  $('cProps').onchange = () => { propsG.visible = $('cProps').checked; };

  const ST = [
    { m: 0, mp: [285, 89.5], n: 'S1 ব্যাকড্রপ · ফুল-বডি (50mm)', mm: 50, cam: [110, 52, 89.5], tgt: [285, 36, 89.5], d: 'হিজাব/নিকাব পরা মডেল পুরো দেহ। ক্যামেরা ১৪.৬ ফিট দূরে, ট্রাইপডে বুকের উচ্চতায়।' },
    { m: 0, mp: [285, 89.5], n: 'S1 ব্যাকড্রপ · কোমর-থেকে-উপর (85mm)', mm: 85, cam: [119, 52, 89.5], tgt: [285, 50, 89.5], d: 'ফ্যাব্রিকের টেক্সচার/ডিটেইল ক্লোজ। ১৩.৮ ফিট দূরে। ব্যাকগ্রাউন্ড সুন্দর ঝাপসা হয়।' },
    { m: 0, mp: [285, 89.5], n: 'S1 ব্যাকড্রপ · ফুল-বডি (16mm)', mm: 16, cam: [208, 52, 89.5], tgt: [285, 36, 89.5], d: 'জায়গা কম হলে। ৬.৪ ফিটে ফুল-বডি, তবে প্রান্তে বিকৃতি, তাই মডেল মাঝখানে রাখুন।' },
    { m: 1, mp: [262, 44], n: 'S2 আয়না শট (16mm)', mm: 16, cam: [238, 52, 80], tgt: [262, 38, 20], d: 'আয়না উত্তর দেয়ালে ঠেস দেওয়া, মডেল আয়নার ৪০″ সামনে। ক্যামেরা পাশ থেকে ৪৫° কোণে, ১৬mm এ ৩.৫ ফিট দূরে। মডেল আর আয়নার প্রতিফলন একসাথে আসে।' },
    { m: 2, mp: [292, 112], n: 'S3 কর্নার শট (50mm)', mm: 50, cam: [160, 52, 30], tgt: [292, 40, 112], d: 'দুই পর্দার কোণে মডেল, ক্যামেরা ১২.৯ ফিট দূরে বিপরীত কোণ থেকে কোনাকুনি, ফুল-বডি। গভীরতা বেশি লাগে, প্রিমিয়াম দেখায়।' },
    { m: -1, need: ['win'], mp: [55, 125], n: 'S4 টেবিল · প্রোডাক্ট ক্লোজ (50mm)', mm: 50, cam: [117, 46, 125], tgt: [55, 32, 125], d: 'ভাঁজ করা হিজাব/স্কার্ফ টেবিলে। জানালার নরম দিনের আলো পাশ থেকে। ফোমবোর্ড দিয়ে অন্য পাশে ফিল।' },
    { m: -1, need: ['rack'], mp: [62, 12], n: 'S5 কাপড়ের র‍্যাক (16mm)', mm: 16, cam: [62, 52, 60], tgt: [62, 36, 8], d: 'র‍্যাকে ঝোলানো কালেকশন। সাদা দেয়ালে ৫ রঙের হ্যাঙ্গার সাজালে সুন্দর দেখায়।' }
  ];
  const stUI = $('stList');
  ST.forEach((s) => { const el = document.createElement('div'); el.className = 'st'; el.innerHTML = '<b>' + s.n + '</b><div class="note">' + s.d + '</div>'; const bt = document.createElement('button'); bt.textContent = '📷 এই ক্যামেরা থেকে দেখুন'; bt.onclick = () => pov(s); el.appendChild(bt); stUI.appendChild(el); });
  function pov(s) {
    curST = s; $('cShoot').checked = true; $('cStudio').checked = true; $('cCeil').checked = true; $('cLab').checked = false; apply();
    studioG.children.forEach((o) => { if (o.userData.cm) o.visible = false; }); MODELS.forEach((g, i) => g.visible = i === s.m);
    cam.position.set(...s.cam); ctl.target.set(...s.tgt); cam.fov = (2 * Math.atan(18 / (s.mm * 1.5)) * 180) / Math.PI; cam.updateProjectionMatrix(); ctl.update();
    const f = $('frame'); f.style.display = 'block'; const h = stage.clientHeight; f.firstElementChild.style.width = (h * 9 / 16) + 'px'; f.firstElementChild.style.height = h + 'px'; $('frameT').textContent = '📷 ' + s.n + ' · ৯:১৬ ফ্রেম';
    document.querySelectorAll('#views button').forEach((b) => b.classList.remove('on'));
    (s.need || []).forEach((id) => { const L = byId(id); L.on = true; L.cb.checked = true; });
    refresh(); autoISO(false);
  }
  window.__pov = (i) => pov(ST[i]);
  window.__studio = studioG;
  // ভিউ
  const V = { lm_top: [[162, 520, 90], [162, 0, 89.9]], lm_obl: [[162, 500, 330], [162, 0, 60]], studio: [[200, 430, 330], [190, 0, 70]], orbit: [[-190, 340, 360], [162, 0, 80]], top: [[162, 540, 82], [162, 0, 81.6]], in: [[151, 64, 8], [162, 44, 130]], west: [[250, 70, 90], [0, 50, 70]], east: [[60, 70, 70], [324, 50, 60]] };
  let cur = 'orbit';
  let lmFlag = false;
  function setView(v) { cur = v; if (v === 'lm_top' || v === 'lm_obl') { lmFlag = true; $('cShoot').checked = true; $('cHeat').checked = true; $('cHeatW').checked = true; $('cLab').checked = false; $('cStudio').checked = true; $('cGlass').checked = v === 'lm_obl'; refresh(); } else if (lmFlag) { lmFlag = false; $('cLab').checked = true; $('cGlass').checked = false; } studioG.children.forEach((o) => { if (o.userData.cm) o.visible = true; }); MODELS.forEach((g) => g.visible = true); $('frame').style.display = 'none'; const [p, t] = V[v]; cam.position.set(...p); ctl.target.set(...t); cam.fov = v === 'in' ? 70 : 45; cam.updateProjectionMatrix(); ctl.update(); $('cCeil').checked = v !== 'top' && v !== 'studio' && v.indexOf('lm_') !== 0; apply(); document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
  function apply() { ceilG.visible = $('cCeil').checked; ceilG.children.forEach((c, i) => { if (i > 0) c.visible = $('cBeam').checked; }); skirtG.visible = $('cSkirt').checked; labG.visible = sLabG.visible = $('cLab').checked; gridG.visible = $('cGrid').checked; studioG.visible = $('cStudio').checked; const g = $('cGlass').checked; walls.forEach((b) => { b.material = b.material.clone(); b.material.transparent = g; b.material.opacity = g ? 0.25 : 1; b.material.depthWrite = !g; }); }
  document.querySelectorAll('#views button').forEach((b) => b.onclick = () => setView(b.dataset.v));
  ['cCeil', 'cBeam', 'cSkirt', 'cLab', 'cGlass', 'cGrid', 'cStudio'].forEach((i) => $(i).onchange = apply);
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); resize(); setView('orbit');
  (function loop() { requestAnimationFrame(loop); ctl.update(); renderer.render(scene, cam); })();
  scene.traverse((o) => { const m = o.material; if (m && (m.isMeshBasicMaterial || m.isSpriteMaterial || m.isLineBasicMaterial)) m.toneMapped = false, m.needsUpdate = true; });
  refresh(); window.__refresh = refresh; window.__map = { setView, apply, cam, ctl, scene };
})();
