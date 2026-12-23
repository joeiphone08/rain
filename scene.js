function createWorld(canvas) {
  const T = THREE,
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.08, 380);
  world.fog = new T.FogExp2(0x7995a7, 0.017);
  const sun = new T.DirectionalLight(0xc9eaff, 1.6);
  sun.position.set(-35, 30, -18);
  world.add(sun, new T.HemisphereLight(0xcceaff, 0x597076, 1.55));
  const time = { value: 0 },
    light = { value: 0 },
    tint = { value: new T.Color() },
    amount = { value: 0.7 };
  const noise = `
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 `;
  const sky = new T.Mesh(
    new T.SphereGeometry(260, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { time, light, tint },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform float time,light;uniform vec3 tint;
 ${noise}
 void main(){
 vec3 d=normalize(dir);
 vec2 p=d.xz/(max(d.y,0.)+.085)*1.8;
 float f=0.,a=.54;
 for(int k=0;k<7;k++){f+=a*n(p+time*.018);p=mat2(1.6,-1.3,1.3,1.6)*p;a*=.5;}
 vec3 col=mix(tint,vec3(.023,.05,.081),smoothstep(.01,.55,d.y));
 col*=mix(1.48,.23,smoothstep(.25,.77,f));
 col+=vec3(.6,.8,1.)*light*(1.-f);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  world.add(sky);
  const shader = T.Reflector.ReflectorShader;
  const lake = new T.Reflector(new T.PlaneGeometry(310, 310), {
    textureWidth: 896,
    textureHeight: 576,
    multisample: 0,
    shader: {
      ...shader,
      vertexShader:
        "varying vec2 pos;" +
        shader.vertexShader.replace("vUv =", "pos=position.xy;vUv ="),
      fragmentShader: `uniform sampler2D tDiffuse;varying vec4 vUv;varying vec2 pos;uniform float time,amount;
 ${noise}
 float rings(vec2 p){
 vec2 i=floor(p);float t=fract(time*1.35+hash(i));
 float d=length(fract(p)-.5)-t*.45;
 return exp(-abs(d)*54.)*(1.-t);}
 void main(){
 vec2 p=pos*vec2(2.,8.);
 float r=rings(pos*1.8)+rings(pos*2.6+.37);
 float w=n(p+vec2(time,-time))+.5*n(p*2.6+time*1.7)+.25*n(p*6.-time*2.);
 vec2 uv=vUv.xy/vUv.w+vec2(.012,.044)*(w-.875+r*amount)*clamp(20./vUv.w,.3,1.6);
 vec3 col=texture2D(tDiffuse,uv).rgb;
 float fresnel=pow(1.-clamp(cameraPosition.y/vUv.w,0.,1.),3.);
 col=mix(vec3(.009,.032,.046),col,.24+.65*fresnel);
 col+=vec3(.09,.15,.19)*r*amount*min(1.,18./vUv.w);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    },
  });
  Object.assign(lake.material.uniforms, { time, amount });
  lake.rotation.x = -Math.PI / 2;
  world.add(lake);
  let seed = 82;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const groups = [new T.Group(), new T.Group(), new T.Group()];
  world.add(...groups);
  const cube = new T.BoxGeometry(),
    mats = new Map();
  function mesh(parent, geometry, material, x, y, z) {
    const obj = new T.Mesh(geometry, material);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function box(parent, x, y, z, w, h, d, color, lit = false) {
    if (!mats.has(color))
      mats.set(
        color,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: 0.68 }),
      );
    const obj = mesh(parent, cube, mats.get(color), x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  // A continuous mountain basin with ridges and forested slopes.
  function height(x, z) {
    const distance = Math.hypot(x * 0.85, z + 4);
    return (
      (distance - 37) *
        (0.31 +
          0.085 * Math.sin(x * 0.13 + z * 0.08) +
          0.09 * Math.cos(z * 0.23 - x * 0.07)) +
      Math.sin(x * 0.45 + z * 0.18) * 1.5
    );
  }
  const terrain = new T.PlaneGeometry(300, 200, 260, 175);
  terrain.rotateX(-Math.PI / 2);
  const vertices = terrain.attributes.position;
  for (let i = 0; i < vertices.count; i++)
    vertices.setY(
      i,
      height(vertices.getX(i), vertices.getZ(i) - 55) + random() * 1.85,
    );
  terrain.computeVertexNormals();
  mesh(
    world,
    terrain,
    new T.MeshStandardMaterial({ color: 0x263d44 }),
    0,
    0,
    -55,
  );
  // Instanced conifers with irregular whorls of drooping branches.
  const pineGeometry = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 175; i++) {
    const y = random() * 0.95 + 0.05,
      a = i * 2.4,
      r = (1 - y) * (0.076 + random() * 0.104),
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    points.push(
      0,
      y + 0.035,
      0,
      x,
      y - 0.07,
      z,
      -z * 0.32,
      y - 0.075,
      x * 0.32,
      0,
      y + 0.035,
      0,
      z * 0.32,
      y - 0.075,
      -x * 0.32,
      x,
      y - 0.07,
      z,
    );
  }
  pineGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(points, 3),
  );
  pineGeometry.computeVertexNormals();
  function forest(parent, count, place) {
    const trees = new T.InstancedMesh(
      pineGeometry,
      new T.MeshLambertMaterial({ color: 0x102b2b, side: T.DoubleSide }),
      count,
    );
    const dummy = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, y, z, size] = place();
      dummy.position.set(x, y, z);
      dummy.rotation.y = random() * 6;
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    parent.add(trees);
  }
  forest(world, 370, () => {
    const a = random() * 3.8 - 0.3,
      r = 38 + random() * 42,
      x = r * Math.cos(a) * 1.18,
      z = -4 - r * Math.sin(a);
    return [x, height(x, z) - 1, z, 4 + random() * 10];
  });
  const stone = new T.MeshStandardMaterial({
    color: 0x202c30,
    flatShading: true,
  });
  const rock = new T.DodecahedronGeometry(1, 1);
  for (let i = 0; i < 210; i++) {
    const x = random() * 29 - 4,
      z = -10 - random() * 10 - Math.max(0, 5 - x) * 0.8;
    const b = mesh(world, rock, stone, x, -0.5, z);
    b.scale.set(1 + random() * 3, 0.6 + random() * 1.7, 2);
    b.rotation.y = random() * 5;
  }
  forest(groups[0], 84, () => [
    random() * 23 - 1,
    0,
    -14 - random() * 6,
    4 + random() * 12,
  ]);
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.28, "#ffffff55");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const halo = new T.SpriteMaterial({
    map: new T.CanvasTexture(glowCanvas),
    color: 0xff923a,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  function lamp(parent, x, y, z, size) {
    const sprite = new T.Sprite(halo);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
    const bulb = new T.PointLight(0xff8835, 9, 7);
    bulb.position.copy(sprite.position);
    parent.add(bulb);
  }
  const house = groups[0],
    wood = 0x38211b,
    black = 0x13191c;
  house.position.set(7, 0, -8);
  house.rotation.y = -0.48;
  box(house, 0, 0.45, 0, 7, 0.6, 6, wood);
  for (let j = 0; j < 18; j++)
    box(
      house,
      0,
      0.8 + j * 0.16,
      -0.5,
      5.6,
      0.153,
      4.5,
      j % 2 ? wood : 0x432a21,
    );
  for (let j = 0; j < 17; j++)
    box(house, 0, 3.66 + j * 0.14, -0.5, 5.6 - j * 0.33, 0.14, 4.5, wood);
  for (const s of [-1, 1]) {
    box(house, s * 1.62, 4.58, -0.5, 4.32, 0.19, 5.7, black).rotation.z =
      -s * 0.72;
    for (let i = 0; i < 24; i++)
      box(
        house,
        s * 1.62,
        4.7,
        -3.28 + i * 0.24,
        4.32,
        0.06,
        0.044,
        0x354147,
      ).rotation.z = -s * 0.72;
    box(house, s * 3, 0.1, 2.8, 0.25, 1.3, 0.25, wood);
    box(house, s * 2.56, 2.02, 2.17, 0.16, 2.8, 0.16, wood);
  }
  box(house, 1.6, 5, -1.7, 0.65, 3, 0.66, black);
  for (const x of [-1.68, 0, 1.68]) {
    box(
      house,
      x,
      2.03,
      1.78,
      1.51,
      2.21,
      0.08,
      x === 0 ? 0xffae53 : 0xffd18a,
      true,
    );
    box(house, x, 2.03, 1.85, 0.065, 2.24, 0.09, black);
    box(house, x, 2.45, 1.85, 1.52, 0.075, 0.09, black);
    lamp(house, x, 2, 2, 4.7);
  }
  for (let i = 0; i < 24; i++)
    box(house, 0, 0.32, 3 + i * 0.31, 1.9, 0.16, 0.3, wood);
  for (const x of [-0.89, 0.89])
    for (let j = 0; j < 4; j++)
      box(house, x, 0.32, 3 + j * 2.4, 0.15, 1.42, 0.15, wood);
  const cape = groups[1];
  for (let i = 0; i < 6; i++)
    mesh(
      cape,
      new T.CylinderGeometry(1.84 - i * 0.15, 1.99 - i * 0.15, 2, 48),
      new T.MeshStandardMaterial({ color: i % 2 ? 0x923331 : 0xefe3d1 }),
      7,
      1 + i * 2,
      -10,
    );
  box(cape, 7, 12.8, -10, 1.9, 1.6, 1.9, 0xffedba, true);
  mesh(cape, new T.ConeGeometry(1.85, 1.6, 32), mats.get(black), 7, 14.35, -10);
  lamp(cape, 7, 12.8, -8.7, 9);
  const city = groups[2];
  for (let i = 0; i < 41; i++) {
    const x = random() * 67 - 33,
      z = -17 - random() * 19,
      h = 5 + random() * 19;
    box(city, x, h / 2, z, 4, h, 4, 0x202632);
    for (let j = 2; j < h; j += 1.2)
      for (let k = -1.4; k < 1.6; k += 0.92)
        if (random() < 0.38)
          box(
            city,
            x + k,
            j,
            z + 2.03,
            0.56,
            0.52,
            0.04,
            random() < 0.6 ? 0xffcc88 : 0x91c6dc,
            true,
          );
  }

  // Batch repeated building elements by material.
  for (const group of groups) {
    const batches = new Map();
    for (const child of group.children) {
      if (child.geometry !== cube) continue;
      if (!batches.has(child.material)) batches.set(child.material, []);
      batches.get(child.material).push(child);
    }
    for (const [material, objects] of batches) {
      if (objects.length < 3) continue;
      const batch = new T.InstancedMesh(cube, material, objects.length);
      objects.forEach((obj, i) => {
        obj.updateMatrix();
        batch.setMatrixAt(i, obj.matrix);
        group.remove(obj);
      });
      group.add(batch);
    }
  }
  const drops = new T.BufferGeometry(),
    coords = [];
  for (let i = 0; i < 7200; i++) {
    const x = random() * 42 - 21,
      y = random() * 19,
      z = random() * 35 - 18;
    coords.push(x, y, z, x + 0.028, y - 0.23, z);
  }
  drops.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const rainMesh = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float alpha;
 void main(){vec3 p=position;float tail=mod(float(gl_VertexID),2.);
 p.y=mod(p.y+tail*.23-time*12.,19.)-tail*.23;
 p.x=mod(p.x-tail*.028+time*1.45+21.,42.)-21.+tail*.028;
 vec4 v=modelViewMatrix*vec4(p,1.);
 alpha=.21*smoothstep(0.,4.,-v.z)*(1.-smoothstep(10.,31.,-v.z));
 gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.76,.88,1.,alpha);}`,
    }),
  );
  world.add(rainMesh);
  let index = 0,
    yaw = 0,
    pitch = 0,
    drag,
    frame,
    last = 0,
    active = false;
  function draw() {
    const t = time.value,
      portrait = camera.aspect < 1;
    camera.position.set(
      (portrait ? 4.3 : 0) + 0.76 * Math.sin(t * 0.086),
      2.55 + 0.08 * Math.cos(t * 0.19),
      14 + 0.56 * Math.sin(t * 0.13),
    );
    camera.rotation.order = "YXZ";
    camera.rotation.set(
      (index === 0 ? 0.065 : 0.155) + pitch,
      -yaw - (portrait ? 0.05 : 0) + 0.022 * Math.sin(t * 0.11),
      0,
    );
    amount.value = rain.valueAsNumber / 100;
    drops.setDrawRange(0, Math.floor(7200 * amount.value) * 2);
    light.value =
      active && flash ? Math.max(0, 1 - (performance.now() - flash) / 490) : 0;
    sun.intensity = 1.6 + light.value * 5;
    renderer.render(world, camera);
  }
  function tick(now) {
    if (now - last >= 30) {
      time.value += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    yaw = drag[2] - (e.clientX - drag[0]) * 0.003;
    pitch = Math.max(
      -0.69,
      Math.min(0.86, drag[3] + (e.clientY - drag[1]) * 0.003),
    );
    if (!active) draw();
  };
  canvas.onlostpointercapture = () => (drag = null);
  return {
    select(i) {
      index = i;
      yaw = pitch = 0;
      groups.forEach((obj, j) => (obj.visible = j === i));
      tint.value.set([0xb3ced6, 0xf6bd97, 0x867faf][i]);
      world.fog.color.set([0x7995a7, 0xa48d95, 0x505574][i]);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          1.5,
          Math.sqrt(2200000 / (innerWidth * innerHeight)),
        ),
      );
      renderer.setSize(innerWidth, innerHeight, false);
      draw();
    },
    motion(on) {
      active = rainMesh.visible = on;
      cancelAnimationFrame(frame);
      draw();
      if (on) frame = requestAnimationFrame(tick);
    },
  };
}
