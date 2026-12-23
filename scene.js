// Paint the landscape only when the viewport or the scene changes.
function landscape(canvas, index) {
  const w = (canvas.width = Math.min(2400, innerWidth * devicePixelRatio));
  const h = (canvas.height = Math.round((w * innerHeight) / innerWidth));
  const c = canvas.getContext("2d"),
    water = Math.floor(h * 0.665),
    unit = Math.min(w, h * 1.55);
  let seed = 458 + index;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rect(x, y, a, b, color) {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  }
  function gradient(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    rect(0, y, w, end - y, g);
  }
  function poly(color, ...points) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.fill();
  }
  const palettes = [
    ["#203c50", "#88afb3", "#d6dccc"],
    ["#322e4d", "#a88794", "#fbc198"],
    ["#141832", "#525781", "#d79485"],
  ];
  gradient(0, water, ...palettes[index]);
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    rect(x - r, y - r, 2 * r, 2 * r, g);
  }
  const X = w * (w < h ? 0.71 : 0.77);
  glow(X, h * 0.31, unit * 0.32, "#fff4cf66");
  if (index) {
    c.beginPath();
    c.arc(X, h * 0.295, unit * 0.036, 0, 7);
    c.fillStyle = "#fff2ce";
    c.fill();
  }
  for (let i = 0; i < 450; i++) {
    c.save();
    c.translate(w * rand(), water * rand());
    c.scale(1, 0.12);
    glow(
      0,
      0,
      unit * (0.05 + 0.26 * rand()),
      rand() < 0.5 ? "#fff8e612" : "#17233911",
    );
    c.restore();
  }
  function pine(x, y, s, color) {
    rect(x - s * 0.005, y - s * 0.93, s * 0.01, s * 0.93, color);
    poly(
      color,
      x,
      y - s,
      x - s * 0.036,
      y - s * 0.6,
      x + s * 0.036,
      y - s * 0.6,
    );
    for (let i = 0; i < 46; i++) {
      let t = 0.04 + rand() * 0.81,
        a =
          (rand() > 0.5 ? 1 : -1) *
          s *
          (0.02 + 0.15 * t) *
          (0.5 + rand() * 0.6);
      poly(
        color,
        x,
        y - s + t * s,
        a + x,
        y - s + (t + 0.13) * s,
        x,
        y - s + (t + 0.1) * s,
      );
    }
  }
  for (let j = 0; j < 5; j++) {
    const color = ["#708c97", "#526f80", "#335565", "#1b3e4c", "#0a2734"][j];
    let noise = 0;
    for (let x = 0; x < w; x += 2) {
      let u = x / w;
      noise = noise * 0.974 + (rand() - 0.5) * unit * 0.005;
      let y =
        water -
        Math.min(h, w * 1.4) *
          (0.31 -
            0.064 * j +
            (0.102 - 0.012 * j) * Math.sin(u * 8 + 2 * j) +
            0.024 * Math.sin(u * 23 + j) +
            0.01 * Math.cos(u * 49)) +
        noise;
      if (y >= water) continue;
      rect(x, y, 2, water - y, color);
      if (j > 1 && rand() < 0.48)
        pine(x, y + 2, unit * (0.002 + rand() * 0.007) * (j - 1), color);
    }
    gradient(
      water - h * (0.41 - j * 0.067),
      water,
      "#b8d0d000",
      index ? "#e7b0ab88" : "#accdcdcc",
    );
  }
  if (index === 2) {
    for (let i = 0; i < 95; i++) {
      let x = w * rand(),
        a = unit * (0.014 + 0.037 * rand()),
        s = unit * (0.04 + 0.18 * rand()) * (1 - i / 140);
      rect(x, water - s, a, s, i < 48 ? "#24324a" : "#122139");
      for (let k = 3; k < a - 3; k += 6)
        for (let z = 6; z < s; z += 9)
          if (rand() < 0.31)
            rect(
              x + k,
              water - z,
              2,
              4,
              rand() < 0.6 ? "#ffcd89aa" : "#adc9dd77",
            );
    }
  } else {
    const dark = "#071f29";
    for (let i = 0; i < 520; i++) {
      let x = w * rand(),
        d = Math.abs(x - X) / unit;
      if (x < X - unit * 0.19) continue;
      let s =
        (0.018 + rand() * 0.11) *
        unit *
        (d > 0.09
          ? 1.6 * Math.min(1, (x - X + unit * 0.19) / (unit * 0.07))
          : 0.51);
      pine(x, water, s, d > 0.09 ? dark : "#153540");
    }
    rect(X - unit * 0.2, water - 4, unit, 5, dark);
    c.save();
    c.translate(X, water);
    c.scale(unit / 1000, unit / 1000);
    if (index === 0) {
      rect(-57, -42, 115, 40, "#271e1d");
      poly("#14232a", -74, -39, -37, -81, 35, -81, 70, -39);
      poly("#48332b", -63, -40, -32, -76, 0, -40);
      rect(23, -95, 10, 26, dark);
      for (let x of [-50, -32, 9, 27, 45]) {
        rect(x, -35, 12, 24, "#ffb74e");
        rect(x + 5, -35, 1, 24, "#704226");
        rect(x, -25, 12, 1, "#704226");
        glow(x, -24, 45, "#ff9c3544");
      }
      rect(-74, -6, 147, 6, dark);
    } else {
      poly("#ecd9c3", -22, 0, -11, -120, 11, -120, 22, 0);
      rect(-14, -142, 28, 22, "#ffdf84");
      poly(dark, -21, -142, 0, -162, 21, -142);
      rect(-21, -123, 42, 7, dark);
      glow(0, -132, 98, "#ffcc6788");
    }
    c.restore();
  }
  c.save();
  c.translate(0, 2 * water);
  c.scale(1, -1);
  c.drawImage(canvas, 0, 0);
  c.restore();
  for (let y = water; y < h; y++) {
    let t = (y - water) / h;
    c.drawImage(
      canvas,
      0,
      y,
      w,
      1,
      (rand() - 0.5) * unit * (0.008 + t * 0.23),
      y,
      w,
      1,
    );
    rect(0, y, w, 1, "rgba(4,29,43," + (0.22 + t + rand() * 0.16) + ")");
  }
  for (let i = 0; i < 2800; i++)
    rect(
      rand() * w,
      water + rand() * (h - water),
      rand() * unit * 0.038,
      1,
      "#d6ebf027",
    );
  for (let i = 0; i < 96; i++)
    rect(
      X + (rand() - 0.6) * unit * 0.11,
      water + rand() ** 2 * h * 0.18,
      rand() * unit * 0.024,
      1.4,
      "#ffc16c66",
    );
  for (let i = 0; i < 55; i++)
    pine(
      w - rand() ** 3 * unit * 0.142,
      h * 1.02,
      unit * (0.18 + rand() * 0.52),
      "#041822",
    );
}
