const canvas = document.querySelector("#robotScene");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let dpr = 1;
let pointer = { x: 0, y: 0 };

const colors = {
  graphite: "#26343c",
  graphiteDark: "#11191f",
  steel: "#aebbc0",
  steelDark: "#6f8188",
  cyan: "#39d5ff",
  cyanDark: "#147a92",
  amber: "#ffb13b",
  green: "#74e39a",
  red: "#ff6b5e",
  floor: "#0e1519",
  line: "rgba(57, 213, 255, 0.22)"
};

function resize() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function iso(x, y, z) {
  const scale = Math.min(width, height) * 0.055;
  const driftX = pointer.x * 22;
  const driftY = pointer.y * 12;
  return {
    x: width * 0.66 + (x - z) * scale * 0.86 + driftX,
    y: height * 0.58 + (x + z) * scale * 0.43 - y * scale + driftY
  };
}

function shade(hex, amount) {
  const value = hex.replace("#", "");
  const num = parseInt(value, 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function path(points, fill, stroke = "rgba(238,246,248,0.12)") {
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function cuboid(cx, cy, cz, sx, sy, sz, color) {
  const x0 = cx - sx / 2;
  const x1 = cx + sx / 2;
  const y0 = cy - sy / 2;
  const y1 = cy + sy / 2;
  const z0 = cz - sz / 2;
  const z1 = cz + sz / 2;

  const p000 = iso(x0, y0, z0);
  const p100 = iso(x1, y0, z0);
  const p010 = iso(x0, y1, z0);
  const p110 = iso(x1, y1, z0);
  const p001 = iso(x0, y0, z1);
  const p101 = iso(x1, y0, z1);
  const p011 = iso(x0, y1, z1);
  const p111 = iso(x1, y1, z1);

  path([p010, p110, p111, p011], shade(color, 20));
  path([p100, p101, p111, p110], shade(color, -16));
  path([p000, p001, p011, p010], shade(color, -38));
}

function cylinder(cx, cy, cz, rx, rz, h, color) {
  const top = iso(cx, cy + h / 2, cz);
  const bottom = iso(cx, cy - h / 2, cz);
  const sx = rx * Math.min(width, height) * 0.055 * 0.9;
  const sy = rz * Math.min(width, height) * 0.055 * 0.36;

  const gradient = ctx.createLinearGradient(bottom.x - sx, bottom.y, bottom.x + sx, top.y);
  gradient.addColorStop(0, shade(color, -42));
  gradient.addColorStop(0.5, color);
  gradient.addColorStop(1, shade(color, 26));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(bottom.x, bottom.y, sx, sy, 0, 0, Math.PI * 2);
  ctx.lineTo(top.x + sx, top.y);
  ctx.ellipse(top.x, top.y, sx, sy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(238,246,248,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = shade(color, 24);
  ctx.beginPath();
  ctx.ellipse(top.x, top.y, sx, sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function beam(x1, y1, z1, x2, y2, z2, thickness, color) {
  const a = iso(x1, y1, z1);
  const b = iso(x2, y2, z2);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * thickness;
  const ny = (dx / len) * thickness;

  const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  grad.addColorStop(0, shade(color, -28));
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, shade(color, 20));

  ctx.fillStyle = grad;
  ctx.strokeStyle = "rgba(238,246,248,0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.lineTo(a.x - nx, a.y - ny);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function glow(point, radius, color) {
  const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawFloor(time) {
  ctx.fillStyle = colors.floor;
  ctx.fillRect(0, 0, width, height);

  const background = ctx.createRadialGradient(width * 0.72, height * 0.42, 0, width * 0.72, height * 0.42, width * 0.55);
  background.addColorStop(0, "rgba(57, 213, 255, 0.18)");
  background.addColorStop(0.38, "rgba(116, 227, 154, 0.06)");
  background.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  for (let i = -12; i <= 12; i += 1) {
    const a = iso(i, 0, -8);
    const b = iso(i, 0, 9);
    const c = iso(-12, 0, i);
    const d = iso(12, 0, i);
    ctx.strokeStyle = i === 0 ? "rgba(255,177,59,0.34)" : colors.line;
    ctx.lineWidth = i === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
  }

  for (let i = 0; i < 12; i += 1) {
    const x = -5.5 + i;
    const p1 = iso(x, 0.02, 2.6);
    const p2 = iso(x, 0.02, 7);
    ctx.strokeStyle = `rgba(57, 213, 255, ${0.08 + Math.sin(time * 2 + i) * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
}

function drawRobot(time) {
  const shoulderSwing = Math.sin(time * 0.85) * 0.42;
  const elbowSwing = Math.cos(time * 1.05) * 0.54;
  const base = { x: 1.2 + Math.sin(time * 0.35) * 0.25, y: 0.75, z: 0 };
  const shoulder = { x: base.x, y: 1.35, z: base.z };
  const elbow = {
    x: shoulder.x + Math.cos(1.1 + shoulderSwing) * 1.65,
    y: shoulder.y + Math.sin(1.1 + shoulderSwing) * 1.65,
    z: shoulder.z - 0.18
  };
  const wrist = {
    x: elbow.x + Math.cos(0.55 + elbowSwing) * 1.62,
    y: elbow.y + Math.sin(0.55 + elbowSwing) * 1.16,
    z: elbow.z + 0.38
  };
  const tool = { x: wrist.x + 0.62, y: wrist.y - 0.18, z: wrist.z + Math.sin(time * 1.8) * 0.18 };

  glow(iso(wrist.x, wrist.y, wrist.z), 90, "rgba(57, 213, 255, 0.14)");
  cylinder(base.x, 0.28, base.z, 1.2, 0.8, 0.56, colors.graphite);
  cylinder(base.x, 0.62, base.z, 1.0, 0.65, 0.18, colors.cyan);
  cylinder(shoulder.x, shoulder.y, shoulder.z, 0.48, 0.34, 0.5, colors.steel);
  beam(shoulder.x, shoulder.y, shoulder.z, elbow.x, elbow.y, elbow.z, 20, colors.graphite);
  cylinder(elbow.x, elbow.y, elbow.z, 0.42, 0.3, 0.46, colors.steel);
  beam(elbow.x, elbow.y, elbow.z, wrist.x, wrist.y, wrist.z, 16, colors.graphiteDark);
  cylinder(wrist.x, wrist.y, wrist.z, 0.32, 0.24, 0.38, colors.cyan);
  beam(wrist.x, wrist.y, wrist.z, tool.x, tool.y, tool.z, 10, colors.steel);
  beam(tool.x, tool.y, tool.z, tool.x + 0.42, tool.y - 0.18, tool.z + 0.18, 5, colors.amber);
  beam(tool.x, tool.y, tool.z, tool.x + 0.42, tool.y - 0.18, tool.z - 0.18, 5, colors.amber);
}

function drawConveyor(time) {
  cuboid(-3.4, 0.42, 0.8, 5.8, 0.28, 1.2, colors.graphiteDark);
  for (let i = 0; i < 7; i += 1) {
    cylinder(-6.1 + i * 0.9, 0.58, 0.8, 0.17, 0.5, 0.08, colors.steel);
  }

  for (let i = 0; i < 6; i += 1) {
    const x = ((time * 0.75 + i * 1.08) % 5.8) - 6.15;
    cuboid(x, 0.86, 0.8, 0.45, 0.45, 0.45, i % 2 ? colors.green : colors.amber);
  }
}

function drawDelta(time) {
  const top = { x: 4.1, y: 4.0 + Math.sin(time * 1.7) * 0.08, z: -2.7 };
  const tool = { x: 4.25 + Math.sin(time * 2) * 0.22, y: 2.05 + Math.cos(time * 2.4) * 0.12, z: -2.55 };
  cylinder(top.x, top.y, top.z, 0.82, 0.52, 0.16, colors.steel);
  for (let i = 0; i < 3; i += 1) {
    const angle = (Math.PI * 2 * i) / 3 + 0.2;
    const anchor = {
      x: top.x + Math.cos(angle) * 0.82,
      y: top.y - 0.08,
      z: top.z + Math.sin(angle) * 0.58
    };
    beam(anchor.x, anchor.y, anchor.z, tool.x, tool.y, tool.z, 5, colors.cyan);
  }
  cylinder(tool.x, tool.y, tool.z, 0.22, 0.18, 0.16, colors.amber);
}

function drawHud(time) {
  const p = iso(-2.6 + Math.sin(time) * 0.7, 2.3, -1.6);
  ctx.strokeStyle = "rgba(57, 213, 255, 0.54)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 28 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - 44, p.y);
  ctx.lineTo(p.x + 44, p.y);
  ctx.moveTo(p.x, p.y - 44);
  ctx.lineTo(p.x, p.y + 44);
  ctx.stroke();
}

function render(ms = 0) {
  const time = ms * 0.001;
  drawFloor(time);
  drawConveyor(time);
  drawDelta(time);
  drawRobot(time);
  drawHud(time);
  requestAnimationFrame(render);
}

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (event) => {
  pointer = {
    x: (event.clientX / window.innerWidth - 0.5) * 2,
    y: (event.clientY / window.innerHeight - 0.5) * 2
  };
});

resize();
render();
