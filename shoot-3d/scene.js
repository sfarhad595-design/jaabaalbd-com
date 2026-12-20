/* Shoot-corner 3D model. 1 unit = 1 foot. Back wall at z=0 (faces +z), room x -6..6, z 0..22, height 9. */
(function () {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { $('err').style.display = 'flex'; return; }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0a09);

  const ROOM_W = 12, ROOM_D = 22, ROOM_H = 9;
  const SUBJ_X = 1.0, CAM_X0 = 1.6, LIGHT_Y = 3.8, CAM_Y = 4.0;
  const state = { mode: 'after', view: 'orbit', lens: 85, dist: 14, wall: 6.5, cine: true, sway: true, labels: true, guides: true };

  /* ---------- helpers ---------- */
  const std = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m; };
  const box = (w, h, d, mat, x, y, z, cast = true, recv = true) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast, recv);
  const rnd = (a, b) => a + Math.random() * (b - a);
  let seed = 7; const srnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const design = new THREE.Group();   // "after" decor
  const before = new THREE.Group();   // "before" clutter
  const guides = new THREE.Group();   // helper visuals (softboxes beams, camera)
  const rig = new THREE.Group();      // light-rig physical objects (softbox etc.)
  scene.add(design, before, guides, rig);

  /* ---------- room ---------- */
  const wallMat = std(0xe8dfcd, 0.95);
  const back = mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), wallMat, 0, ROOM_H / 2, 0, false, true); scene.add(back);
  const rightW = mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat, ROOM_W / 2, ROOM_H / 2, ROOM_D / 2, false, true); rightW.rotation.y = -Math.PI / 2; scene.add(rightW);
  const leftW = mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), wallMat, -ROOM_W / 2, ROOM_H / 2, ROOM_D / 2, false, true); leftW.rotation.y = Math.PI / 2; scene.add(leftW);
  const ceil = mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), std(0xf1ece2, 1), 0, ROOM_H, ROOM_D / 2, false, true); ceil.rotation.x = Math.PI / 2; scene.add(ceil);

  // glossy tile floor (2 ft tiles)
  const tc = document.createElement('canvas'); tc.width = tc.height = 256;
  { const g = tc.getContext('2d'); g.fillStyle = '#e9ebee'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#b9bdc4'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }
  const tileTex = new THREE.CanvasTexture(tc); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(ROOM_W / 2, ROOM_D / 2); tileTex.encoding = THREE.sRGBEncoding; tileTex.anisotropy = 8;
  const floor = mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), std(0xffffff, 0.16, 0.05, { map: tileTex }), 0, 0, ROOM_D / 2, false, true); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // skirting
  scene.add(box(ROOM_W, 0.35, 0.06, std(0xf3f1ec, 0.7), 0, 0.175, 0.03, false, true));

  // existing fixtures: door, switchboard, bulb holder
  scene.add(box(1.7, 7.2, 0.12, std(0x2b1a12, 0.55), -5.15, 3.6, 0.06));
  scene.add(box(1.25, 0.36, 0.05, std(0xb9a98a, 0.4, 0.5), -4.6, 4.75, 0.025));
  const holder = mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 20), std(0xf2f2f2, 0.4), -0.8, 7.8, 0.07); holder.rotation.x = Math.PI / 2; scene.add(holder);

  /* ---------- the model (black abaya + niqab), stylised ---------- */
  function makeModel() {
    const g = new THREE.Group();
    const mk = () => new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, sheen: new THREE.Color(0x6a6f82) });
    const cloth = mk(), cloth2 = mk(); g.userData.mats = [cloth, cloth2];
    function lathe(pts, sx, sz, fold) {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.35);
      const geo = new THREE.LatheGeometry(curve.getPoints(70).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 96);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const th = Math.atan2(z, x);
        const k = 1 + fold * Math.sin(th * 7 + y * 1.4) * (1 - Math.min(1, y / 4.5));
        pos.setXYZ(i, x * k * sx, y, z * k * sz);
      }
      geo.computeVertexNormals();
      return geo;
    }
    const robe = lathe([[0.0, 0], [0.98, 0], [0.92, 0.7], [0.76, 1.7], [0.62, 2.6], [0.58, 3.2], [0.6, 3.7], [0.55, 4.05], [0.34, 4.3], [0, 4.35]], 1.12, 0.78, 0.03);
    g.add(mesh(robe, cloth, 0, 0, 0));
    const khimar = lathe([[0.0, 5.3], [0.30, 5.26], [0.40, 5.05], [0.43, 4.72], [0.56, 4.35], [0.84, 3.85], [0.98, 3.35], [0.92, 3.0]], 1.0, 0.8, 0.02);
    g.add(mesh(khimar, cloth2, 0, 0, 0));
    // niqab eye opening (very small, dark)
    const slit = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0x0b0807 }), 0, 4.98, 0.36, false, false);
    g.add(slit);
    return g;
  }
  const model = makeModel(); scene.add(model);

  /* ---------- AFTER: designed background ---------- */
  // slat panel behind subject
  const panel = new THREE.Group(); panel.name = 'panel';
  panel.add(box(3.4, 8.7, 0.05, std(0x1a120c, 0.9), 0, 4.45, 0.04, false, true));
  panel.position.x = 3.2;
  for (let i = 0; i < 13; i++) {
    const v = 0.85 + srnd() * 0.3;
    const c = new THREE.Color(0x9a6a42).multiplyScalar(v);
    panel.add(box(0.19, 8.6, 0.16, std(c, 0.55), -1.56 + i * 0.26, 4.5, 0.13));
  }
  design.add(panel);
  // floating shelf (on the panel) + books + pot + warm table lamp
  const shelf = new THREE.Group();
  shelf.add(box(2.4, 0.13, 0.75, std(0x5b3d26, 0.6), 0, 0, 0.375));
  [[0.16, 0.72, 0x1f4a64], [0.13, 0.6, 0xa7392f], [0.18, 0.8, 0xe6dccb], [0.15, 0.66, 0x262629]].reduce((x, b) => { shelf.add(box(b[0], b[1], 0.5, std(b[2], 0.7), -1.05 + x, 0.065 + b[1] / 2, 0.4)); return x + b[0] + 0.02; }, 0);
  shelf.add(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 16), std(0xd6c7ae, 0.7), -0.1, 0.3, 0.42));
  for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.15, 10, 8), std(0x2f8a4a, 0.6), -0.1 + Math.sin(i * 1.1) * 0.24, 0.62 + (i % 3) * 0.12, 0.42 + Math.cos(i * 1.1) * 0.1); l.scale.set(1, 0.55, 1); shelf.add(l); }
  shelf.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 16), std(0x222222, 0.4), 0.82, 0.1, 0.4));
  shelf.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), std(0x222222, 0.4), 0.82, 0.32, 0.4));
  const lampShade = mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.34, 24, 1, true), std(0xf1d9a8, 0.8, 0, { side: THREE.DoubleSide, emissive: 0xffb04a, emissiveIntensity: 0.9 }), 0.82, 0.68, 0.4, false, false);
  shelf.add(lampShade);
  shelf.position.set(3.0, 3.0, 0.21); design.add(shelf);
  // wall art on panel
  const art = new THREE.Group();
  art.add(box(0.95, 1.25, 0.06, std(0x1d1d1f, 0.5), 0, 0, 0));
  art.add(box(0.8, 1.1, 0.03, std(0xb78a60, 0.8), 0, 0, 0.035));
  art.add(mesh(new THREE.CircleGeometry(0.17, 24), std(0xe9d6ad, 0.9), 0, 0.17, 0.055, false, false));
  const mt = mesh(new THREE.ConeGeometry(0.47, 0.42, 3), std(0x6f5239, 0.9), 0, -0.22, 0.05, false, false); mt.scale.set(1, 1, 0.01); art.add(mt);
  art.position.set(3.0, 4.55, 0.27); design.add(art);
  // tall plant (covers switchboard side)
  const plant = new THREE.Group();
  plant.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.3, 8), std(0x4a3b25, 0.8), 0, 2.9, 0));
  plant.add(mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.85, 20), std(0x2c2928, 0.6), 0, 0.42, 0));
  for (let i = 0; i < 16; i++) { const y = 1.7 + i * 0.24, a = i * 2.3, r = 0.55 + srnd() * 0.25; const l = mesh(new THREE.SphereGeometry(0.34, 12, 10), std(new THREE.Color(0x256b3c).offsetHSL(0, 0, srnd() * 0.08), 0.55), Math.cos(a) * r, y, Math.sin(a) * r * 0.6); l.scale.set(1.2, 0.18, 0.8); l.rotation.y = a; l.rotation.z = 0.35 * Math.cos(a); plant.add(l); }
  plant.position.set(-4.3, 0, 0.9); design.add(plant);
  // rug (charcoal with border)
  const rug = new THREE.Group(); rug.name = 'rug';
  rug.add(box(9, 0.04, 8, std(0x3a3532, 1), 0, 0.02, 0, false, true));
  rug.add(box(8.4, 0.045, 7.4, std(0x2a2623, 1), 0, 0.025, 0, false, true));
  rug.add(box(7.4, 0.05, 6.4, std(0x3a3532, 1), 0, 0.03, 0, false, true));
  design.add(rug);
  // teal RGB tube
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0x7ffff2 });
  const tube = mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 14), tubeMat, 4.1, 3.9, 0.4, false, false); design.add(tube);
  design.add(box(0.12, 0.12, 0.1, std(0x222222, 0.5), 4.1, 5.75, 0.36)); design.add(box(0.12, 0.12, 0.1, std(0x222222, 0.5), 4.1, 2.05, 0.36));
  // pendant (hangs from old bulb holder)
  const pend = new THREE.Group();
  pend.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6), std(0x111111), 0, 0.5, 0, false, false));
  const shade = mesh(new THREE.CylinderGeometry(0.18, 0.55, 0.5, 28, 1, true), std(0xd3a86c, 0.8, 0, { side: THREE.DoubleSide, emissive: 0xffa43a, emissiveIntensity: 0.55 }), 0, 0, 0, false, false);
  pend.add(shade); pend.add(mesh(new THREE.SphereGeometry(0.17, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), 0, -0.12, 0, false, false));
  pend.position.set(-0.8, 6.95, 0.7); design.add(pend);
  const armP = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), std(0x111111), -0.8, 7.5, 0.42, false, false); armP.rotation.x = 1.05; design.add(armP);
  // fairy lights
  const fairyMat = new THREE.MeshBasicMaterial({ color: 0xffd48a });
  const fairy = new THREE.Group();
  const fpts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; fpts.push(new THREE.Vector3(-1.4 + t * 2.1, 5.2 - Math.sin(t * Math.PI) * 0.4, 0.1)); }
  fairy.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fpts), 60, 0.012, 5), std(0x111111), 0, 0, 0, false, false));
  for (let i = 1; i < fpts.length; i += 1) { const b = mesh(new THREE.SphereGeometry(0.055, 8, 8), fairyMat, fpts[i].x, fpts[i].y - 0.05, fpts[i].z + 0.03, false, false); fairy.add(b); }
  design.add(fairy);

  /* ---------- BEFORE: clutter from the original photo ---------- */
  const white = std(0xdedcd6, 0.9);
  function sack(x, z, s, rot) { const m = mesh(new THREE.SphereGeometry(1, 20, 16), white, x, 1.3 * s, z); m.scale.set(0.95 * s, 1.5 * s, 0.9 * s); m.rotation.y = rot; return m; }
  before.add(sack(4.1, 1.3, 1.1, 0.2), sack(5.2, 1.0, 0.85, 1), sack(3.3, 1.5, 0.7, 2));
  before.add(box(2.1, 3.1, 1.6, std(0xdfe3e8, 0.4), -1.0, 1.55, 1.2));
  before.add(box(0.9, 0.4, 0.4, std(0xb03a2e, 0.7), -2.9, 0.25, 1.2));
  const fanG = new THREE.Group();
  fanG.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.1, 18), std(0xdadada, 0.7), 0, 0.05, 0)); fanG.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), std(0xdadada, 0.6), 0, 1.3, 0));
  const fh = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 24), std(0xcfcfcf, 0.7, 0.2), 0, 2.7, 0); fh.rotation.x = Math.PI / 2; fanG.add(fh);
  fanG.position.set(0.7, 0, 1.4); before.add(fanG);
  const bp = new THREE.Group();
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.SphereGeometry(0.34, 10, 8), std(0x2c6a3a, 0.6), Math.cos(i * 2.2) * 0.4, 3.0 + i * 0.25, Math.sin(i * 2.2) * 0.3); l.scale.set(1.3, 0.2, 0.9); bp.add(l); }
  bp.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6), std(0x333333), 0, 1.8, 0)); bp.position.set(1.7, 0, 0.9); before.add(bp);
  const stool = new THREE.Group();
  stool.add(box(1.1, 0.12, 1.1, std(0x5b2f25, 0.5), 0, 1.2, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) stool.add(box(0.1, 1.2, 0.1, std(0x5b2f25, 0.5), sx * 0.45, 0.6, sz * 0.45));
  stool.add(box(1.0, 1.8, 0.85, std(0xe9e9eb, 0.4), 0, 2.15, 0)); stool.add(box(0.5, 0.7, 0.05, std(0x151517, 0.5), -0.15, 2.4, 0.43));
  stool.position.set(-3.1, 0, 1.3); before.add(stool);

  /* ---------- lights ---------- */
  const lights = {};
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x30302c, 0.2); scene.add(hemi); lights.hemi = hemi;
  // flat "room" light used in BEFORE mode
  const roomL = new THREE.PointLight(0xfff1df, 1.0, 60, 1.2); roomL.position.set(1, 8.4, 9); scene.add(roomL); lights.room = roomL;

  function spot(color, I, pos, target, angle, pen, dist, shadow) {
    const s = new THREE.SpotLight(color, I, dist, angle, pen, 1.4); s.position.copy(pos); s.target.position.copy(target); scene.add(s, s.target);
    if (shadow) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; s.shadow.radius = 5; s.shadow.camera.near = 1; s.shadow.camera.far = 30; }
    return s;
  }
  const subjPos = () => new THREE.Vector3(SUBJ_X, LIGHT_Y, state.wall);
  // KEY: camera-right, 45°, ~5 ft, slightly above eye
  const keyL = spot(0xfff0dc, 1.6, new THREE.Vector3(5.0, 5.9, 10), subjPos(), 0.42, 0.9, 40, true); lights.key = keyL;
  // FILL: weak bounce from foam board (camera-left)
  const fillL = spot(0xffffff, 0.3, new THREE.Vector3(-2.2, 3.3, 9.4), subjPos(), 0.6, 1, 40, false); lights.fill = fillL;
  // HAIR / RIM: behind-left, high
  const hairL = spot(0xdde9ff, 3.2, new THREE.Vector3(-1.6, 7.6, state.wall - 2.2), new THREE.Vector3(SUBJ_X, 4.2, state.wall), 0.3, 0.7, 30, false); lights.hair = hairL;
  // teal tube + warm practicals
  const tubeL = new THREE.PointLight(0x2fe3d2, 0.8, 9, 1.4); tubeL.position.set(4.1, 3.9, 1.1); scene.add(tubeL); lights.tube = tubeL;
  const tubeWall = spot(0x2fe3d2, 0.5, new THREE.Vector3(4.1, 3.9, 1.0), new THREE.Vector3(4.9, 3.9, 0), 0.7, 1, 8, false); lights.tubeWall = tubeWall;
  const pendL = new THREE.PointLight(0xffa850, 0.8, 9, 1.4); pendL.position.set(-0.8, 6.8, 1.0); scene.add(pendL); lights.pend = pendL;
  const fairyL = []; for (const t of [0.2, 0.5, 0.8]) { const p = fpts[Math.round(t * 24)]; const l = new THREE.PointLight(0xffc477, 0.3, 4, 1.6); l.position.set(p.x, p.y, 0.5); scene.add(l); fairyL.push(l); }
  // warm wall wash on panel top (grazing from above) for depth
  const lampL = new THREE.PointLight(0xffb060, 0.7, 5, 1.5); lampL.position.set(3.8, 3.7, 0.9); scene.add(lampL); lights.lamp = lampL;
  const washL = spot(0xffd8a8, 0.9, new THREE.Vector3(3.2, 8.6, 2.2), new THREE.Vector3(3.2, 3.5, 0), 0.45, 1, 14, false); lights.wash = washL;

  /* ---------- rig objects: softbox, foam board, hair LED, camera ---------- */
  function lookAtGroup(g, target) { g.lookAt(target); }
  function makeSoftbox() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(2.6, 3.2, 0.5), std(0x1a1a1a, 0.6), 0, 0, -0.1));
    g.add(mesh(new THREE.PlaneGeometry(2.4, 3.0), new THREE.MeshBasicMaterial({ color: 0xfff6ea }), 0, 0, 0.16, false, false));
    return g;
  }
  const softbox = makeSoftbox(); softbox.position.copy(keyL.position); rig.add(softbox);
  const keyStand = mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 8), std(0x111111), keyL.position.x, 3, keyL.position.z, false, false); rig.add(keyStand);
  const board = new THREE.Group(); board.add(box(2.6, 3.6, 0.06, std(0xfafafa, 0.9), 0, 0, 0)); board.position.set(-2.2, 1.9, 9.4); board.rotation.y = 0.55; board.rotation.x = -0.12; rig.add(board);
  const hairLed = new THREE.Group(); hairLed.add(box(1.3, 0.9, 0.12, std(0x181818, 0.5), 0, 0, 0)); hairLed.add(mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ color: 0xe6f0ff }), 0, 0, 0.07, false, false));
  rig.add(hairLed); const hairStand = mesh(new THREE.CylinderGeometry(0.035, 0.035, 7.6, 8), std(0x111111), hairL.position.x - 0.2, 3.8, 0, false, false); rig.add(hairStand);

  // camera body + tripod
  const camRig = new THREE.Group();
  camRig.add(box(0.55, 0.42, 0.65, std(0x141414, 0.5), 0, 0, 0));
  const lensM = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 20), std(0x0b0b0b, 0.35, 0.3), 0, 0, 0.62, true, false); lensM.rotation.x = Math.PI / 2; camRig.add(lensM);
  const tri = new THREE.Group();
  for (const a of [0, 2.094, 4.188]) { const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.1, 6), std(0x111111), Math.sin(a) * 0.65, -1.95, Math.cos(a) * 0.65, false, false); leg.rotation.z = -Math.sin(a) * 0.32; leg.rotation.x = Math.cos(a) * 0.32; tri.add(leg); }
  camRig.add(tri); guides.add(camRig);
  const camBeam = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf3c24a, transparent: true, opacity: 0.8 })); guides.add(camBeam);
  const frameLine = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff5a4d })); guides.add(frameLine);
  function beam(from, to, radius, color) {
    const len = from.distanceTo(to); const geo = new THREE.ConeGeometry(radius, len, 28, 1, true); geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(from); m.lookAt(to); return m;
  }
  let keyBeam, hairBeam;


  /* ---------- HIGH-KEY product set (reference style) ---------- */
  const hik = new THREE.Group(); scene.add(hik);
  const bdMat = std(0xf6e6ec, 1, 0, { emissive: 0xf6e6ec, emissiveIntensity: 0.3 });
  const backdrop = mesh(new THREE.PlaneGeometry(9, 9.5), bdMat, SUBJ_X, 4.75, 0.5, false, true); hik.add(backdrop);
  const sheet = mesh(new THREE.PlaneGeometry(9, 14), std(0xf3ecee, 1), SUBJ_X, 0.015, 7.5, false, true); sheet.rotation.x = -Math.PI / 2; hik.add(sheet);
  const wood = std(0xb9722e, 0.55);
  const chair = new THREE.Group();
  chair.add(mesh(new THREE.CylinderGeometry(0.75, 0.7, 0.14, 28), std(0x8a52c2, 0.45), 0, 1.5, 0));
  chair.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 28), std(0x4a1d55, 0.8), 0, 1.62, 0.05));
  const chBack = box(1.5, 1.3, 0.1, std(0x8a52c2, 0.45), 0, 2.4, -0.7); chBack.rotation.x = -0.18; chair.add(chBack);
  for (const a of [0.8, 2.4, 3.9, 5.5]) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.04, 1.5, 8), wood, Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55); l.rotation.z = Math.cos(a) * 0.18; l.rotation.x = -Math.sin(a) * 0.18; chair.add(l); }
  chair.position.set(SUBJ_X + 2.3, 0, 2.6); chair.rotation.y = -0.5; hik.add(chair);
  const stand = new THREE.Group();
  for (const a of [0, 2.1, 4.2]) { const l = mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.6, 8), wood, Math.cos(a) * 0.45, 2.3, Math.sin(a) * 0.45); l.rotation.z = -Math.cos(a) * 0.1; l.rotation.x = Math.sin(a) * 0.1; stand.add(l); }
  stand.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), wood, 0, 1.5, 0)); stand.add(mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.06, 20), wood, 0, 0.7, 0));
  stand.add(mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.8, 24, 1, true), std(0xfff1e8, 0.9, 0, { side: THREE.DoubleSide, emissive: 0xffe2c8, emissiveIntensity: 0.6 }), 0, 5.0, 0, false, false));
  const bonsai = new THREE.Group(); bonsai.add(mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.22, 16), std(0xe9e6df, 0.7), 0, 1.65, 0));
  for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.2, 10, 8), std(0x2f7f45, 0.6), Math.cos(i * 1.3) * 0.2, 1.95 + (i % 3) * 0.1, Math.sin(i * 1.3) * 0.2); l.scale.set(1.2, 0.7, 1); bonsai.add(l); }
  stand.add(bonsai); stand.position.set(SUBJ_X - 2.3, 0, 2.2); hik.add(stand);
  // two background lights + fill softbox (visual) ; key/fill/hair reuse the main spots
  const bgSpots = [-1, 1].map((s) => { const l = spot(0xffffff, 0.9, new THREE.Vector3(SUBJ_X + s * 4.6, 5.2, 3.0), new THREE.Vector3(SUBJ_X - s * 0.6, 4.5, 0.5), 0.75, 1, 20, false); const p = new THREE.Group(); p.add(box(1.1, 0.8, 0.12, std(0x181818, 0.5), 0, 0, 0)); p.add(mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0.07, false, false)); p.position.copy(l.position); p.lookAt(l.target.position); const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 8), std(0x111111), l.position.x, 2.6, l.position.z, false, false); hik.add(p, pole); return l; });
  const fillBox = makeSoftbox(); fillBox.scale.set(1.0, 1.0, 1.0); hik.add(fillBox);
  const fillPole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 8), std(0x111111), 0, 3, 0, false, false); hik.add(fillPole);

  /* ---------- cameras ---------- */
  const orbitCam = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const shootCam = new THREE.PerspectiveCamera(17.6, 16 / 9, 0.5, 80);
  const controls = new THREE.OrbitControls(orbitCam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.62; controls.minDistance = 3; controls.maxDistance = 45;
  let active = orbitCam;

  const SENSOR_W = 23.3, SENSOR_H_16x9 = SENSOR_W * 9 / 16;
  const vert = () => state.mode === 'hikey';
  const camAspect = () => (vert() ? 9 / 16 : 16 / 9);
  function vfov(f) { return THREE.MathUtils.radToDeg(2 * Math.atan(((vert() ? SENSOR_W : SENSOR_H_16x9) / 2) / f)); }
  function hfov(f) { return THREE.MathUtils.radToDeg(2 * Math.atan((SENSOR_W / 2) / f)); }

  /* ---------- placement & updates ---------- */
  const place = {}; let CAM_X = CAM_X0; let bokehRef = null;
  function layout() {
    const sz = state.wall;
    model.position.set(SUBJ_X, 0, sz);
    CAM_X = vert() ? SUBJ_X : CAM_X0;
    const camZ = Math.min(ROOM_D - 0.6, sz + state.dist);
    const actualDist = camZ - sz;
    const sp = new THREE.Vector3(SUBJ_X, LIGHT_Y, sz);
    keyL.position.set(SUBJ_X + 3.6, 5.9, sz + 3.7); keyL.target.position.copy(sp);
    softbox.position.copy(keyL.position); softbox.lookAt(sp);
    keyStand.position.set(keyL.position.x, 2.9, keyL.position.z);
    fillL.position.set(SUBJ_X - 3.4, vert() ? 5.0 : 3.3, sz + 3.0); fillL.target.position.copy(sp);
    fillBox.position.copy(fillL.position); fillBox.lookAt(sp); fillPole.position.set(fillL.position.x, 2.5, fillL.position.z);
    board.position.set(SUBJ_X - 3.6, 1.9, sz + 3.2); board.lookAt(sp.x, 2.2, sp.z);
    hairL.position.set(SUBJ_X - 2.3, 7.5, Math.max(1.8, sz - 2.3)); hairL.target.position.set(SUBJ_X, 4.4, sz);
    hairLed.position.copy(hairL.position); hairLed.lookAt(SUBJ_X, 4.4, sz);
    hairStand.position.set(hairL.position.x, 3.7, hairL.position.z);
    if (keyBeam) guides.remove(keyBeam); if (hairBeam) guides.remove(hairBeam);
    keyBeam = beam(keyL.position.clone(), sp, 1.7, 0xffb347); hairBeam = beam(hairL.position.clone(), new THREE.Vector3(SUBJ_X, 4.4, sz), 0.9, 0x7bb8ff); guides.add(keyBeam, hairBeam);
    // auto-framing: keep ~0.25 ft headroom above the head; if the frame is taller than the model, rest the floor on the bottom edge
    const fh = 2 * actualDist * Math.tan(THREE.MathUtils.degToRad(vfov(state.lens) / 2)), fw = fh * camAspect();
    shootCam.aspect = camAspect();
    const tY = Math.max(5.55 - fh / 2, fh / 2 - 0.15);
    shootCam.fov = vfov(state.lens); shootCam.position.set(CAM_X, CAM_Y, camZ); shootCam.lookAt(CAM_X, tY, sz - 8); shootCam.updateProjectionMatrix(); shootCam.updateMatrixWorld(true);
    camRig.position.set(CAM_X, CAM_Y, camZ + 0.35); camRig.lookAt(CAM_X, CAM_Y, 0);
    const ndc = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; const wallPts = ndc.map((c) => { const v = new THREE.Vector3(c[0], c[1], 0.5).unproject(shootCam); const d = v.sub(shootCam.position).normalize(); const tt = (0 - shootCam.position.z) / d.z; return shootCam.position.clone().add(d.multiplyScalar(tt)).setZ(0.2); });
    const seg = []; wallPts.forEach((p) => { seg.push(shootCam.position.clone(), p); }); camBeam.geometry.setFromPoints(seg); frameLine.geometry.setFromPoints(wallPts);
    if (dofMat) { dofMat.uniforms.focus.value = actualDist; dofMat.uniforms.aperture.value = 0.07 * Math.pow(state.lens / 85, 2) * (14 / actualDist) * (vert() ? 0.3 : 1); dofMat.uniforms.aspect.value = camAspect(); }
    // info
    const bottom = tY - fh / 2, top = tY + fh / 2;
    const wallH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(vfov(state.lens) / 2)), wallW = wallH * camAspect();
    let shot; if (top < 5.3) shot = 'ক্লোজ-আপ (মাথা কেটে যাবে)'; else if (bottom <= 0.6) shot = 'প্রায় ফুল-বডি (পা থেকে মাথা)'; else if (bottom < 1.5) shot = 'হাঁটু থেকে মাথা (৩/৪ শট)'; else if (bottom < 2.6) shot = 'কোমর থেকে মাথা (মিডিয়াম)'; else if (bottom < 3.5) shot = 'বুক থেকে মাথা (মিডিয়াম ক্লোজ-আপ)'; else shot = 'কাঁধ থেকে মাথা (টাইট ক্লোজ-আপ)';
    const roomSpace = sz + state.dist;
    $('info').innerHTML = `<b>${state.lens}mm</b> · মডেলের জায়গায় ফ্রেম <b>${fw.toFixed(1)} × ${fh.toFixed(1)} ft</b><br>শট: <b>${shot}</b><br>দেয়ালে ফ্রেম প্রায় ${wallW.toFixed(1)} ফিট চওড়া (${vert() ? 'ব্যাকড্রপ ৯' : 'দেয়াল ১২'} ফিট)<br>মোট জায়গা লাগছে ${roomSpace.toFixed(1)} ফিট` + (roomSpace > ROOM_D - 0.4 ? '<br><b style="color:#ff7a6b">⚠ রুমের গভীরতা (২২ ফিট) পার হয়ে যাচ্ছে, দূরত্ব কমানো হয়েছে</b>' : '');
    $('distV').textContent = state.dist + ' ft'; $('wallV').textContent = state.wall + ' ft';
    place.camZ = camZ; place.actualDist = actualDist;
    // wall visible area hint for wide lens
    place.wallW = wallW;
  }

  /* ---------- labels ---------- */
  const labelDefs = [
    ['১', 'স্ল্যাট প্যানেল', () => new THREE.Vector3(3.2, 8.8, 0.3)],
    ['২', 'শেলফ + বই + গরম ল্যাম্প', () => new THREE.Vector3(3.0, 4.0, 0.6)],
    ['৩', 'গরম পেন্ডেন্ট (বাল্ব হোল্ডারে, বড় ফ্রেমে)', () => new THREE.Vector3(-0.8, 7.5, 0.7)],
    ['৪', 'ফেয়ারি লাইট (বোকে)', () => new THREE.Vector3(-0.4, 5.3, 0.3)],
    ['৫', 'টিল RGB টিউব', () => new THREE.Vector3(4.1, 5.9, 0.4)],
    ['৬', 'ডার্ক কার্পেট', () => new THREE.Vector3(SUBJ_X + 3.6, 0.1, state.wall + 2.4)],
    ['A', 'Key সফটবক্স', () => keyL.position.clone().add(new THREE.Vector3(0, 2.0, 0))],
    ['B', 'Fill ফোমবোর্ড', () => board.position.clone().add(new THREE.Vector3(0, 2.2, 0))],
    ['C', 'Hair/Rim LED', () => hairL.position.clone().add(new THREE.Vector3(0, 0.9, 0))],
    ['📷', 'FX30 + লেন্স', () => camRig.position.clone().add(new THREE.Vector3(0, 0.6, 0))],
    ['⬜', 'সাদা/গোলাপি ব্যাকড্রপ', () => new THREE.Vector3(SUBJ_X, 8.4, 0.6)],
    ['💡', 'BG লাইট ×২', () => new THREE.Vector3(SUBJ_X + 4.6, 6.3, 3.0)],
    ['🪑', 'চেয়ার/প্ল্যান্ট প্রপ', () => new THREE.Vector3(SUBJ_X + 2.3, 3.4, 2.6)],
    ['👤', 'মডেল', () => new THREE.Vector3(SUBJ_X, 5.9, state.wall)],
    ['🌿', 'লম্বা প্ল্যান্ট (সুইচবোর্ড ঢাকে)', () => new THREE.Vector3(-4.3, 5.6, 0.9)],
  ].map(([n, t, fn]) => { const el = document.createElement('div'); el.className = 'lbl'; el.innerHTML = `<b>${n}</b>${t}`; $('labels').appendChild(el); return { el, fn, kind: /^[১-৬🌿]$/u.test(n) ? 'a' : /^[ABC]$/.test(n) ? 's' : /^[⬜💡🪑]$/u.test(n) ? 'h' : '' }; });
  function updateLabels() {
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    const show = state.labels && state.view !== 'cam';
    labelDefs.forEach((l) => {
      if (!show || (l.kind === 'a' && state.mode !== 'after') || (l.kind === 's' && state.mode === 'before') || (l.kind === 'h' && state.mode !== 'hikey')) { l.el.style.display = 'none'; return; }
      const v = l.fn().project(active);
      if (v.z > 1 || v.z < -1) { l.el.style.display = 'none'; return; }
      l.el.style.display = 'block'; l.el.style.left = ((v.x + 1) / 2 * w) + 'px'; l.el.style.top = ((1 - v.y) / 2 * h) + 'px';
    });
  }

  /* ---------- post processing: own depth-of-field + bokeh + grade ---------- */
  let rtScene = null, dofMat, dofScene, dofCam, usePost = false;
  try {
    if (!renderer.capabilities.isWebGL2) throw new Error('webgl2 needed');
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    dofMat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 0.5 }, far: { value: 80 }, focus: { value: 14 }, aperture: { value: 0.07 }, maxR: { value: 0.035 }, aspect: { value: 16 / 9 }, vig: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `
        precision highp float; varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float near, far, focus, aperture, maxR, aspect, vig;
        float vz(float d){ float z=d*2.0-1.0; return 2.0*near*far/(far+near-z*(far-near)); }
        float coc(float z){ return clamp(aperture*abs(z-focus)/z, 0.0, maxR); }
        float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
        void main(){
          float z0 = vz(texture2D(tDepth, vUv).r); float c0 = coc(z0);
          vec3 acc = texture2D(tColor, vUv).rgb; float ws = 1.0;
          const int N = 56;
          for(int i=0;i<N;i++){
            float r = sqrt((float(i)+0.5)/float(N)); float a = float(i)*2.39996323;
            vec2 off = vec2(cos(a)/aspect, sin(a)) * r * c0;
            vec2 uv = vUv + off;
            float zt = vz(texture2D(tDepth, uv).r); float ct = coc(zt);
            float dist = r * c0;
            if (ct + 0.0006 < dist && zt < z0) continue;   // do not let sharp foreground smear into the blur
            vec3 c = texture2D(tColor, uv).rgb;
            float w = 1.0 + 6.0*smoothstep(0.5, 1.0, lum(c));       // bright points become bokeh discs
            acc += c*w; ws += w;
          }
          vec3 col = acc/ws;
          col = col/(1.0+0.12*col);                                   // soft highlight roll-off
          col = mix(col, col*col*(3.0-2.0*col), 0.25);                // gentle contrast
          vec2 q = vUv-0.5; col *= 1.0 - vig*0.38*dot(q,q)*2.2;       // vignette
          gl_FragColor = vec4(pow(max(col,0.0), vec3(1.0/2.2)), 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    dofScene = new THREE.Scene(); dofCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat));
    dofMat.userData.half = half; usePost = true;
  } catch (e) { console.warn('post-processing unavailable', e); }
  function resizePost() {
    if (!usePost) return;
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (rtScene) rtScene.dispose();
    const dt = new THREE.DepthTexture(s.x, s.y); dt.type = THREE.UnsignedIntType;
    rtScene = new THREE.WebGLRenderTarget(s.x, s.y, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: dofMat.userData.half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthTexture: dt, depthBuffer: true });
    dofMat.uniforms.tColor.value = rtScene.texture; dofMat.uniforms.tDepth.value = rtScene.depthTexture;
  }
  function renderCine() {
    renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, shootCam);
    renderer.setRenderTarget(null); renderer.render(dofScene, dofCam);
  }

  /* ---------- modes / views ---------- */
  function applyMode() {
    const m = state.mode, after = m === 'after', hk = m === 'hikey', studio = after || hk;
    design.visible = after; before.visible = m === 'before'; hik.visible = hk;
    roomL.visible = m === 'before'; hemi.intensity = after ? 0.2 : hk ? 0.55 : 0.5; roomL.intensity = m === 'before' ? 0.7 : 0;
    const on = (id) => $(id).checked;
    keyL.visible = on('L_key') && studio; softbox.visible = studio; keyStand.visible = studio;
    fillL.visible = on('L_fill') && studio; board.visible = after; fillL.intensity = hk ? 0.55 : 0.3;
    hairL.visible = on('L_hair') && studio; hairLed.visible = studio; hairStand.visible = studio;
    tubeL.visible = tubeWall.visible = on('L_tube') && after; tubeMat.color.set(on('L_tube') ? 0x7ffff2 : 0x1b3b38);
    bgSpots.forEach((l) => (l.visible = on('L_tube') && hk));
    pendL.visible = on('L_warm') && after; lampL.visible = on('L_warm') && after; washL.visible = on('L_warm') && after; fairyL.forEach((l) => (l.visible = on('L_warm') && after));
    fairyMat.color.set(on('L_warm') ? 0xffd48a : 0x3a2f20);
    shade.material.emissiveIntensity = on('L_warm') ? 0.55 : 0; lampShade.material.emissiveIntensity = on('L_warm') ? 0.9 : 0;
    keyL.intensity = parseFloat($('keyI').value) * (hk ? 0.9 : 1.5);
    guides.visible = state.guides && state.view !== 'cam' && studio;
    rig.visible = studio && state.view !== 'cam';
    hik.children.forEach((c) => { if (c.userData.rig) c.visible = state.view !== 'cam'; });
    fillBox.visible = fillPole.visible = hk && state.view !== 'cam';
    if (keyBeam) { keyBeam.visible = keyL.visible; hairBeam.visible = hairL.visible; }
    // model clothing: black abaya normally, colour garment for product mode
    const [m1, m2] = model.userData.mats;
    if (hk) { m1.color.set(0x3b1c36); m2.color.set(0xc9a085); m1.sheen.set(0x886688); m2.sheen.set(0xffffff); m1.roughness = m2.roughness = 0.65; }
    else { m1.color.set(0x050506); m2.color.set(0x050506); m1.sheen.set(0x6a6f82); m2.sheen.set(0x6a6f82); m1.roughness = m2.roughness = 0.85; }
    $('lblTube').textContent = hk ? 'D · ব্যাকগ্রাউন্ড লাইট ×২' : 'D · টিল RGB টিউব';
    $('lblWarm').textContent = hk ? 'E · (এই মোডে বন্ধ)' : 'E · পেন্ডেন্ট + ফেয়ারি লাইট';
  }

  function setView(v) {
    state.view = v;
    document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    const cam = v === 'cam';
    $('rec').style.display = cam ? 'block' : 'none';
    if (cam) { active = shootCam; controls.enabled = false; }
    else {
      active = orbitCam; controls.enabled = true;
      const sz = state.wall;
      if (v === 'orbit') { orbitCam.position.set(-8.5, 6.2, 17.5); controls.target.set(1.5, 3.2, 4); }
      if (v === 'top') { orbitCam.position.set(0.3, 42, 11.4); controls.target.set(0.3, 0, 11.3); }
      if (v === 'side') { orbitCam.position.set(-24, 5.5, 10); controls.target.set(0, 3.5, 10); }
      controls.update();
    }
    resize(); applyMode();
  }

  function resize() {
    const wrap = $('stageWrap'); let w = wrap.clientWidth, h = wrap.clientHeight;
    if (state.view === 'cam') { const a = camAspect(); if (w / h > a) w = Math.round(h * a); else h = Math.round(w / a); }
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    orbitCam.aspect = w / h; orbitCam.updateProjectionMatrix();
    resizePost();
    $('labels').style.width = w + 'px'; $('labels').style.height = h + 'px'; $('labels').style.left = ((wrap.clientWidth - w) / 2) + 'px'; $('labels').style.top = ((wrap.clientHeight - h) / 2) + 'px'; $('labels').style.inset = 'auto'; $('labels').style.position = 'absolute';
  }
  window.addEventListener('resize', resize);

  /* ---------- UI wiring ---------- */
  document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { const was = state.mode; state.mode = b.dataset.m; document.querySelectorAll('#modeSeg button').forEach((x) => x.classList.toggle('on', x === b));
    if (state.mode === 'hikey') { state.lens = 35; state.dist = 10; } else if (was === 'hikey') { state.lens = 85; state.dist = 14; }
    document.querySelectorAll('#lensSeg button').forEach((x) => x.classList.toggle('on', +x.dataset.f === state.lens)); $('dist').value = state.dist;
    layout(); applyMode(); }));
  document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));
  document.querySelectorAll('#lensSeg button').forEach((b) => b.addEventListener('click', () => { state.lens = +b.dataset.f; document.querySelectorAll('#lensSeg button').forEach((x) => x.classList.toggle('on', x === b)); layout(); }));
  $('dist').addEventListener('input', (e) => { state.dist = +e.target.value; layout(); });
  $('wall').addEventListener('input', (e) => { state.wall = +e.target.value; layout(); });
  $('cine').addEventListener('change', (e) => { state.cine = e.target.checked; });
  ['L_key', 'L_fill', 'L_hair', 'L_tube', 'L_warm', 'keyI'].forEach((id) => $(id).addEventListener('input', applyMode));
  const tog = (id, key, onText, offText, after) => $(id).addEventListener('click', (e) => { state[key] = !state[key]; e.target.classList.toggle('on', state[key]); if (offText) e.target.textContent = state[key] ? onText : offText; after && after(); applyMode(); });
  tog('tgLabels', 'labels'); tog('tgGuides', 'guides');
  $('tgSway').addEventListener('click', (e) => { state.sway = !state.sway; e.target.textContent = state.sway ? 'মডেল স্থির' : 'মডেল নড়বে'; e.target.classList.toggle('on', !state.sway); });

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    if (state.sway) { model.rotation.y = Math.sin(t * 0.6) * 0.05; model.children[1].rotation.z = Math.sin(t * 0.9) * 0.008; model.scale.y = 1 + Math.sin(t * 1.4) * 0.004; } else { model.rotation.y = 0; }
    if (state.view !== 'cam') controls.update();
    const camView = state.view === 'cam';
    if (camView && usePost && state.cine) renderCine(); else renderer.render(scene, active);
    updateLabels();
    const hud = $('hud');
    hud.textContent = camView ? (vert() ? `FX30 · ${state.lens}mm · f/5.6 · 1/100 · 50p · ISO 800 · WB 5600K · 9:16` : `FX30 · ${state.lens}mm · f/2 · 1/50 · ISO 800 · S-Cinetone`) : 'মাউস/আঙুল দিয়ে ঘুরান · স্ক্রল/পিঞ্চে জুম';
  }
  layout(); applyMode(); resize(); setView('orbit'); layout();
  window.__shoot = { state, setView, layout, applyMode, setMode: (m) => { state.mode = m; applyMode(); layout(); }, scene, renderer, shootCam, orbitCam, usePost: () => usePost };
  frame();
})();
