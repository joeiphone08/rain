function createWorld(canvas) {
  const T = THREE,
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.08, 380);
  world.fog = new T.FogExp2(0x617d89, 0.013);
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
 col*=mix(1.32,.32,smoothstep(.25,.77,f));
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
 float d=length(fract(p)-.5+vec2(hash(i+.73)-.5,hash(i+2.4)-.5)*.46)-t*.27;
 return exp(-abs(d)*54.)*(1.-t);}
 void main(){
 vec2 p=pos*vec2(2.,8.);
 float r=rings(pos*1.8)+rings(pos*2.6+.37);
 float w=n(p+vec2(time,-time))+.5*n(p*2.6+time*1.7)+.25*n(p*6.-time*2.);
 vec2 uv=vUv.xy/vUv.w+vec2(.006,.058)*(w-.875+.28*r*amount)*clamp(20./vUv.w,.3,1.6);
 vec3 col=texture2D(tDiffuse,uv).rgb;
 float fresnel=pow(1.-clamp(cameraPosition.y/vUv.w,0.,1.),3.);
 col=mix(vec3(.006,.018,.024),col,.12+.78*fresnel);
 col+=vec3(.045,.07,.095)*r*amount*min(1.,18./vUv.w);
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
        (0.225 +
          0.095 * Math.sin(x * 0.047 + z * 0.08) +
          0.044 * Math.cos(z * 0.09 - x * 0.07)) +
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
  // Crossed, alpha-tested branch layers retain needle detail at lake distances.
  const needles = document.createElement("canvas");
  needles.width = 512;
  needles.height = 1024;
  const brush = needles.getContext("2d");
  function stroke(x, y, u, v, width) {
    brush.lineWidth = width;
    brush.beginPath();
    brush.moveTo(x, y);
    brush.lineTo(u, v);
    brush.stroke();
  }
  brush.strokeStyle = "#182020";
  stroke(256, 45, 256, 1024, 8);
  for (let i = 0; i < 165; i++) {
    const y = 910 - random() * 900,
      sign = random() < 0.5 ? -1 : 1;
    const span =
      sign * (2 + 202 * Math.pow(y / 940, 0.96)) * (0.21 + 0.79 * random());
    const fall = (0.2 + random() * 0.5) * Math.abs(span);
    brush.strokeStyle = ["#122324", "#192e2b", "#223b36", "#0b1719"][i % 4];
    stroke(256, y, 256 + span, y + fall, 2);
    for (let k = 0; k < 42; k++) {
      const t = k / 42,
        x = 256 + span * t,
        b = y + t * fall;
      const len = (6 + random() * 34) * (0.02 + y / 970);
      const end = x + sign * len,
        tip = b + len * (random() * 2.45 - 1.15);
      stroke(x, b, end, tip, 2);
      for (let j = 0; j < 6; j++) {
        const f = random(),
          a = x + f * (end - x),
          c = b + f * (tip - b);
        stroke(a, c, a + sign * random() * 9, c + random() * 16 - 8, 1.7);
      }
    }
  }
  const foliage = new T.CanvasTexture(needles);
  foliage.colorSpace = T.SRGBColorSpace;
  const pineGeometry = new T.PlaneGeometry(0.5, 1).translate(0, 0.5, 0);
  function forest(parent, count, place) {
    const trees = new T.InstancedMesh(
      pineGeometry,
      new T.MeshBasicMaterial({
        map: foliage,
        alphaTest: 0.43,
        side: T.DoubleSide,
      }),
      count * 2,
    );
    const dummy = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, y, z, size] = place();
      dummy.position.set(x, y, z);
      dummy.rotation.y = random() * 6;
      dummy.rotation.z = (random() - 0.5) * 0.085;
      dummy.scale.set(size * (0.54 + random() * 0.52), size, size);
      const col = new T.Color().setScalar(0.35 + random() * 0.85);
      for (let k = 0; k < 2; k++) {
        dummy.rotation.y += Math.PI / 2;
        dummy.updateMatrix();
        trees.setMatrixAt(i * 2 + k, dummy.matrix);
        trees.setColorAt(i * 2 + k, col);
      }
    }
    parent.add(trees);
  }
  // Slowly advected banks of low cloud between the wooded ridges.
  for (const [z, y, h, strength] of [
    [-73, 23, 68, 0.94],
    [-42, 9, 24, 0.64],
    [-23, 4, 10, 0.42],
    [-10, 1, 3, 0.17],
  ]) {
    const mist = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, tint, strength: { value: strength } },
      vertexShader: `
 varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float time,strength;uniform vec3 tint;
 ${noise}
 void main(){
 vec2 q=vec2(p.x*17.+time*.015,p.y*4.);
 float d=.53*n(q)+.26*n(q*2.3)+.14*n(q*5.2)+.07*n(q*12.);
 float density=smoothstep(.0,.84,d)*sin(p.y*3.14159);
 gl_FragColor=vec4(tint*.84,density*strength);
 #include <colorspace_fragment>
 }`,
    });
    mesh(world, new T.PlaneGeometry(300, h), mist, 0, y, z);
  }
  forest(world, 1250, () => {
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
  // Damp granite with fine mineral variation.
  stone.roughness = 0.37;
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 localRock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalRock=position;",
      );
    shader.fragmentShader =
      "varying vec3 localRock;\n" +
      noise +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
  #include <color_fragment>
  vec2 st=localRock.xy+localRock.z*vec2(.4,.7);
  diffuseColor.rgb*=.45+.68*n(st*9.)+.65*n(st*48.)+.78*n(st*163.);
  `,
      );
  };
  const rock = new T.DodecahedronGeometry(1, 1);
  for (let i = 0; i < 210; i++) {
    const x = random() * 29 - 4,
      z = -10 - random() * 10 - Math.max(0, 5 - x) * 0.8;
    const b = mesh(world, rock, stone, x, -0.5, z);
    b.scale.set(1 + random() * 3, 0.6 + random() * 1.7, 2);
    b.rotation.y = random() * 5;
  }
  forest(groups[0], 130, () => [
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
    opacity: 0.34,
  });
  function lamp(parent, x, y, z, size) {
    const sprite = new T.Sprite(halo);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
    const bulb = new T.PointLight(0xff8835, 4, 7);
    bulb.position.copy(sprite.position);
    parent.add(bulb);
  }
  const house = groups[0],
    wood = 0x38211b,
    black = 0x13191c;
  house.position.set(7, 0, -8);
  house.rotation.y = -0.125;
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
  // Warm interiors with visible pendants, drapes, furniture and glazing.
  for (const x of [-1.68, 0, 1.68]) {
    const pane = document.createElement("canvas");
    pane.width = 256;
    pane.height = 384;
    const pen = pane.getContext("2d");
    const fill = (color, a, b, w, h) => {
      pen.fillStyle = color;
      pen.fillRect(a, b, w, h);
    };
    const cx = x === 0 ? 95 : 162;
    const glow = pen.createRadialGradient(cx, 136, 4, cx, 148, 249);
    glow.addColorStop(0, "#fffbd1");
    glow.addColorStop(0.35, "#ffba60");
    glow.addColorStop(1, "#77320f");
    fill(glow, 0, 0, 256, 384);
    for (let i = 0; i < 25; i++) fill("#59251139", 0, i * 16, 256, 1);
    fill("#482510", cx, 0, 3, 115);
    fill("#fffad8", cx - 32, 112, 64, 30);
    if (x === 0) {
      fill("#482310", 0, 260, 255, 14);
      fill("#482310", 26, 270, 10, 120);
      fill("#482310", 197, 270, 10, 120);
    } else {
      fill("#5e2b14", 20, 279, 216, 109);
      fill("#853b1c", 29, 266, 89, 43);
      fill("#723018", 125, 266, 93, 43);
    }
    for (let j = 0; j < 62; j++) {
      const a = x > 0 ? 255 - j : j;
      fill(
        "rgba(72,26,9," + (0.46 + Math.sin(j * 0.52) * 0.19) + ")",
        a,
        0,
        1,
        384,
      );
    }
    const map = new T.CanvasTexture(pane);
    map.colorSpace = T.SRGBColorSpace;
    mesh(
      house,
      new T.PlaneGeometry(1.48, 2.19),
      new T.MeshBasicMaterial({ map }),
      x,
      2.03,
      1.802,
    );
    box(house, x, 2.03, 1.85, 0.046, 2.24, 0.07, black);
    box(house, x, 2.65, 1.85, 1.52, 0.055, 0.07, black);
    lamp(house, x, 2, 2, 3.6);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++)
      box(house, s * (1.08 + j * 0.24), 1.15, 2.88, 0.045, 0.84, 0.045, wood);
    box(house, s * 2.18, 1.58, 2.88, 2.42, 0.095, 0.12, wood);
    box(house, s * 3.32, 1.58, 0.34, 0.12, 0.095, 5.15, wood);
    for (let j = 0; j < 20; j++)
      box(house, s * 3.32, 1.15, 2.8 - j * 0.25, 0.05, 0.84, 0.05, wood);
    for (let j = 0; j < 3; j++) {
      box(
        house,
        s * 2.806,
        2.13,
        -1.75 + j * 1.25,
        0.04,
        1.28,
        0.75,
        0xd38a43,
        true,
      );
      box(house, s * 2.84, 2.13, -1.75 + j * 1.25, 0.045, 0.05, 0.76, black);
    }
    box(house, s * 0.45, 4.26, 1.776, 0.76, 0.83, 0.04, 0xf5a154, true);
    box(house, s * 0.45, 4.26, 1.812, 0.04, 0.84, 0.06, wood);
  }
  box(house, 0, 3.42, 2, 5.95, 0.15, 0.7, black);
  box(house, 1.6, 6.5, -1.7, 0.86, 0.13, 0.85, black);
  for (let i = 0; i < 3; i++)
    box(house, 0, 0.42 + i * 0.12, 3.44 - i * 0.24, 1.87, 0.13, 0.26, wood);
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
  // Lighthouse gallery, lantern frame and service entrance.
  mesh(
    cape,
    new T.CylinderGeometry(1.85, 1.76, 0.24, 48),
    mats.get(black),
    7,
    12,
    -10,
  );
  for (let k = 0; k < 20; k++) {
    const a = (k * Math.PI) / 10;
    box(
      cape,
      7 + 1.76 * Math.cos(a),
      12.52,
      -10 + 1.76 * Math.sin(a),
      0.045,
      0.89,
      0.045,
      black,
    );
  }
  for (const y of [12.5, 12.95])
    mesh(
      cape,
      new T.TorusGeometry(1.76, 0.04, 6, 48),
      mats.get(black),
      7,
      y,
      -10,
    ).rotation.x = Math.PI / 2;
  for (const x of [-1, 0, 1])
    box(cape, 7 + x, 12.8, -9, 0.08, 1.65, 0.1, black);
  box(cape, 7, 1.35, -8.13, 1.06, 2.48, 0.24, black);
  for (let j = 0; j < 3; j++)
    box(
      cape,
      7,
      4.2 + j * 2.7,
      -8.31 - j * 0.2,
      0.45,
      0.82,
      0.11,
      0xffb86a,
      true,
    );
  box(cape, 7, 15.55, -10, 0.08, 1.36, 0.08, black);
  const city = groups[2];
  for (let i = 0; i < 41; i++) {
    const x = random() * 67 - 33,
      z = -17 - random() * 19,
      h = 5 + random() * 19;
    box(city, x, h / 2, z, 4, h, 4, 0x202632);
    box(city, x, h + 0.46, z, 2.9, 0.92, 2.6, black);
    if (i % 3 === 0) {
      box(city, x, h + 1.8, z, 0.07, 3.4, 0.07, black);
      box(city, x, h + 3.5, z, 0.105, 0.11, 0.105, 0xff4433, true);
    }
    for (let y = 1; y < h; y += 0.89)
      box(city, x, y, z, 4.07, 0.075, 4.07, black);
    for (let v = -1.85; v <= 1.9; v += 0.46)
      box(city, x + v, h / 2, z + 2, 0.045, h, 0.09, 0x374355);
    for (let j = 1.46; j < h; j += 0.89)
      for (let k = -1.4; k < 1.6; k += 0.46)
        if (random() < 0.38)
          box(
            city,
            x + k,
            j,
            z + 2.03,
            0.35,
            0.46,
            0.04,
            [0xffcc88, 0x91c6dc, 0x526179, 0xbb9160, 0x708098][
              Math.floor(random() * 5)
            ],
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
      1.76 + 0.08 * Math.cos(t * 0.19),
      14 + 0.56 * Math.sin(t * 0.13),
    );
    camera.rotation.order = "YXZ";
    camera.rotation.set(
      (index === 0 ? 0.081 : 0.155) + pitch,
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
      tint.value.set([0xb5cbd2, 0xf6bd97, 0x867faf][i]);
      world.fog.color.set([0x617d89, 0xa48d95, 0x505574][i]);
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
