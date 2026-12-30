"use strict";

const $ = id => document.getElementById(id), DT = .02, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const sim = {
  running: false,
  time: 0,
  x: 0,
  y: 0,
  angle: 0,
  vl: 0,
  vr: 0,
  prev: 0,
  error: 0,
  p: 0,
  d: 0,
  turn: 0,
  left: 0,
  right: 0,
  trail: [],
  history: [],
  lost: 0
};

let path = [], last = 0, accum = 0;

function params() {
  return {
    kp: clamp(Number($("kp").value) || 0, 0, 1e3),
    kd: clamp(Number($("kd").value) || 0, 0, 1e3),
    speed: +$("speed").value * 5
  };
}

function makePath() {
  if ($("track").value === "square") {
    path = [ {
      x: -190,
      y: -190
    }, {
      x: 190,
      y: -190
    }, {
      x: 190,
      y: 190
    }, {
      x: -190,
      y: 190
    }, {
      x: -190,
      y: -190
    } ];
    return;
  }
  path = [];
  for (let i = 0; i <= 600; i++) {
    const a = i / 600 * Math.PI * 2;
    path.push({
      x: 300 * Math.cos(a),
      y: 190 * Math.sin(a) + ($("track").value === "bends" ? 36 * Math.sin(3 * a) : 0)
    });
  }
}

function distance(x, y) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    let a = path[i - 1], b = path[i], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
  }
  return best;
}

function sensorOffsets() {
  const n = Number($("sensorcount").value), gap = n === 2 ? 30 : 15;
  return Array.from({
    length: n
  }, (_, i) => ((n - 1) / 2 - i) * gap);
}

function sensors() {
  let c = Math.cos(sim.angle), s = Math.sin(sim.angle);
  return sensorOffsets().map(offset => ({
    x: sim.x + 32 * c + offset * s,
    y: sim.y + 32 * s - offset * c
  }));
}

function reflection(point) {
  let t = clamp((distance(point.x, point.y) - 7) / 16, 0, 1);
  return 15 + 70 * t * t * (3 - 2 * t);
}

function read() {
  sim.values = sensors().map(reflection);
  const half = sim.values.length / 2;
  sim.left = sim.values.slice(0, half).reduce((a, b) => a + b, 0) / half;
  sim.right = sim.values.slice(half).reduce((a, b) => a + b, 0) / half;
  sim.error = sim.left - sim.right;
}

function reset() {
  sim.running = false;
  sim.time = 0;
  sim.x = 0;
  sim.y = -190 + ($("track").value === "bends" ? 36 : 0) + Number($("offset").value);
  sim.angle = 0;
  sim.vl = 0;
  sim.vr = 0;
  sim.trail = [];
  sim.history = [];
  sim.lost = 0;
  read();
  sim.prev = sim.error;
  sim.p = sim.d = sim.turn = 0;
  accum = 0;
  update();
  draw();
}

function tick() {
  let {kp: kp, kd: kd, speed: speed} = params();
  read();
  sim.p = kp * sim.error;
  // Kd uses the change in error per control step, without dividing by DT.
  sim.d = kd * (sim.error - sim.prev);
  sim.prev = sim.error;
  sim.turn = clamp(sim.p + sim.d, -240, 240);
  let w = sim.turn * Math.PI / 180, lt = clamp(speed + w * 56, -500, 500), rt = clamp(speed - w * 56, -500, 500), alpha = 1 - Math.exp(-DT / .18);
  sim.vl += (lt - sim.vl) * alpha;
  sim.vr += (rt - sim.vr) * alpha;
  let omega = (sim.vl - sim.vr) / 112, v = (sim.vl + sim.vr) / 2;
  sim.angle += omega * DT / 2;
  sim.x += Math.cos(sim.angle) * v * DT;
  sim.y += Math.sin(sim.angle) * v * DT;
  sim.angle += omega * DT / 2;
  table?.advance();
  sim.time += DT;
  sim.trail.push({
    x: sim.x,
    y: sim.y
  });
  if (sim.trail.length > 5e3) sim.trail.shift();
  sim.history.push({
    t: sim.time,
    e: sim.error
  });
  while (sim.history.length && sim.history[0].t < sim.time - 8) sim.history.shift();
  sim.lost = sim.left > 83 && sim.right > 83 ? sim.lost + DT : 0;
  if (Math.abs(sim.x) > 650 || Math.abs(sim.y) > 440) {
    sim.running = false;
    sim.lost = 2;
  }
}

function update() {
  const bothWhite = sim.left > 83 && sim.right > 83;
  const reading = bothWhite ? "Both sides see white" : Math.abs(sim.error)<.5 ?
    "Both sides read about the same" : sim.error>0 ? "Right side is darker" : "Left side is darker";
  const command = Math.abs(sim.turn)<.5 ? "straight" : sim.turn>0 ? "turn right ↷" : "turn left ↶";
  $("steering").textContent = reading + (sim.time && sim.history.length ? " · Command: " + command : " · Press Start to drive");
  $("speedout").textContent = $("speed").value + "%";
  $("offsetout").textContent = $("offset").value + " mm";
  for (const id of [ "error", "p", "d", "turn" ]) $(id).textContent = sim[id].toFixed(1);
  for (const id of [ "left", "right" ]) {
    $(id).textContent = sim[id].toFixed(1) + "%";
    $(id + "bar").style.width = sim[id] + "%";
  }
  $("wheels").textContent = `Left wheel: ${(sim.vl / 5).toFixed(0)}% · Right wheel: ${(sim.vr / 5).toFixed(0)}%`;
  $("time").textContent = sim.time.toFixed(2) + " s";
  $("play").textContent = sim.running ? "Ⅱ Pause" : sim.history.length ? "▶ Resume" : "▶ Start";
  $("status").textContent = sim.lost > .3 ? "Line lost · reset or retune" : Math.abs(sim.p + sim.d) > 240 ? "Turn limit reached" : sim.running ? "Running" : sim.history.length ? "Paused" : "Ready · press Start";
  $("status").style.color = sim.lost > .3 ? "#b55930" : "#37795a";
}

function canvas(id) {
  let el = $(id), r = el.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  el.width = r.width * dpr;
  el.height = r.height * dpr;
  let c = el.getContext("2d");
  c.scale(dpr, dpr);
  return {
    c: c,
    w: r.width,
    h: r.height
  };
}

// Top view of LauXiao's competition base. Drawing units are illustrative.
// Sensor centres stay aligned with the simulated reflection samples.
function drawBase(c) {
  function box(x,y,w,h,r,fill,edge) {
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fillStyle=fill;
    c.fill();
    if(edge) {
      c.lineWidth=.8;
      c.strokeStyle=edge;
      c.stroke();
    }
  }
  function dot(x,y,r,color) {
    c.beginPath();
    c.arc(x,y,r,0,2*Math.PI);
    c.fillStyle=color;
    c.fill();
  }
  const ink="#16212b", cyan="#20c8df";
  box(-23,-54,50,108,4,ink);
  for(const side of [-1,1]) {
    c.save();
    c.scale(1,side);
    box(-22,32,39,20,2,cyan,ink);
    box(-3,33,20,18,2,"#ebeef2","#88939a");
    box(-24,49,48,15,4,"#10151c");
    box(-22,51,44,10,3,"#303843");
    for(let i=-18;i<=18;i+=4) box(i,50,1.4,13,.5,"#151a21");
    box(-19,62,38,1,0,"#79828c");
    box(20,43,15,5,2,ink);
    box(30,44,8,10,2,ink);
    box(32,45,3,8,1,"#505a66");
    c.restore();
  }
  box(-20,-33,40,66,3,"#ffc815",ink);
  box(-17,-31,33,62,2,"#fffef7","#e4a80a");
  box(-11,-12,20,24,2,"#e5e6dd");
  for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++)
    dot(i*3.6-1,j*4,1.35,i===1-Math.abs(j)?"#168958":"#fafafa");
  dot(-1,21,5,"#ffc20e");
  dot(-1,21,2.7,"#fff");
  dot(-1,-21,3.2,"#414859");
  for(const x of [-21,14,23]) {
    box(x-3,-44,6,88,2,ink,"#38414c");
    for(let y=-40;y<=40;y+=5) dot(x,y,1.65,Math.abs(y)===40?"#367fe2":"#48515c");
  }
  const offsets=sensorOffsets();
  box(24,-Math.abs(offsets[0])-3,5,Math.abs(offsets[0])*2+6,2,ink);
  offsets.forEach((off,i)=>{
    const color=i<offsets.length/2?"#187c96":"#c85a18";
    const h=offsets.length===2?18:14;
    box(23,-off-h/2,19,h,2.5,"#fafbfe",ink);
    box(24,-off-h/2+1,5,h-2,1,cyan);
    dot(32,-off,5.6,ink);
    dot(32,-off,4.5,color);
    dot(33,-off-1,1.5,"white");
  });
}

let table=null;
function selectView(mode) {
  const flat=mode==="flat";
  $("stage").hidden=flat;
  $("arena").hidden=!flat;
  document.querySelectorAll("[data-view]").forEach(b=>{
    b.setAttribute("aria-pressed",b.dataset.view===mode);
    b.disabled=!table && b.dataset.view!=="flat";
  });
  $("cameraHint").textContent=!table ? "3D needs WebGL. Top view is ready." : flat ?
    "Drag the robot or tap the track to place it." : mode==="follow" ?
    "Drag to orbit around the robot. Use 3D table to move it." :
    "Drag the table to look around. Drag the robot or tap the mat to place it.";
  if(flat) draw();
  else {table.mode(mode==="follow");drawChart();}
}

function draw() {
  if(table && !$("stage").hidden) {
    table.render();
    drawChart();
    return;
  }
  let {c: c, w: w, h: h} = canvas("arena"), scale = Math.min((w - 35) / 760, (h - 35) / 510), mx = w / 2, my = h / 2;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(mx, my);
  c.scale(scale, scale);
  c.beginPath();
  path.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
  c.closePath();
  c.strokeStyle = "#000";
  c.lineWidth = 22;
  c.lineJoin = "miter";
  c.stroke();
  if (sim.trail.length) {
    c.beginPath();
    sim.trail.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
    c.strokeStyle = "#6eab83aa";
    c.lineWidth = 2.5;
    c.stroke();
  }
  c.save();
  c.translate(sim.x, sim.y);
  c.rotate(sim.angle);
  drawBase(c);
  c.restore();
  c.restore();
  c.fillStyle = "#78877a";
  c.font = "11px system-ui";
  c.fillText("TOP VIEW · 22 mm black line", 14, h - 13);
  drawChart();
}

function drawChart() {
  const {c: c, w: w, h: h} = canvas("chart"), pad = 28;
  c.fillStyle = "white";
  c.fillRect(0, 0, w, h);
  for (let e of [ -70, 0, 70 ]) {
    let y = h / 2 - e / 85 * (h / 2 - 12);
    c.strokeStyle = e === 0 ? "#c8d4c4" : "#edf0e9";
    c.setLineDash(e === 0 ? [ 3, 4 ] : []);
    c.beginPath();
    c.moveTo(pad, y);
    c.lineTo(w, y);
    c.stroke();
    c.fillStyle = "#7a887c";
    c.font = "10px system-ui";
    c.fillText(e, 0, y + 4);
  }
  c.setLineDash([]);
  c.strokeStyle = "#2c8963";
  c.lineWidth = 2;
  c.beginPath();
  let start = Math.max(0, sim.time - 8);
  sim.history.forEach((p, i) => {
    let x = pad + (p.t - start) / 8 * (w - pad), y = h / 2 - p.e / 85 * (h / 2 - 12);
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  });
  c.stroke();
}

$("play").onclick = () => {
  sim.running = !sim.running;
  accum = 0;
  update();
};

$("reset").onclick = reset;

$("track").onchange = () => {
  makePath();
  reset();
};

$("offset").oninput = reset;

[ "kp", "kd", "speed" ].forEach(id => $(id).oninput = update);

document.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => {
  explore();
  let p = {
    weak: [ .25, 0 ],
    oscillate: [ 4, 0 ],
    tuned: [ 4, 11 ],
    none: [ 0, 0 ]
  }[b.dataset.preset];
  $("kp").value = p[0];
  $("kd").value = p[1];
  reset();
});

window.addEventListener("resize", draw);

function relocate(x, y) {
  sim.running = false;
  sim.x = x;
  sim.y = y;
  sim.vl = sim.vr = 0;
  sim.trail = [];
  sim.history = [];
  sim.lost = 0;
  sim.p = sim.d = sim.turn = 0;
  accum = 0;
  read();
  sim.prev = sim.error;
  update();
  draw();
}

$("sensorcount").onchange = () => {
  const n = Number($("sensorcount").value);
  $("sensorbadge").textContent = n + " colour sensors · Kp + Kd";
  $("bankhint").hidden = n === 2;
  $("leftlabel").textContent = n === 2 ? "LEFT SENSOR reflection" : "LEFT SENSORS average";
  $("rightlabel").textContent = n === 2 ? "RIGHT SENSOR reflection" : "RIGHT SENSORS average";
  relocate(sim.x, sim.y);
};

let dragging = false, dragOffset = {
  x: 0,
  y: 0
};

function pointerWorld(event) {
  const r = $("arena").getBoundingClientRect(), scale = Math.min((r.width - 35) / 760, (r.height - 35) / 510);
  return {
    x: (event.clientX - r.left - r.width / 2) / scale,
    y: (event.clientY - r.top - r.height / 2) / scale
  };
}

$("arena").addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  event.preventDefault();
  const pos = pointerWorld(event);
  dragOffset = Math.hypot(pos.x - sim.x, pos.y - sim.y) < 65 ? {
    x: sim.x - pos.x,
    y: sim.y - pos.y
  } : {
    x: 0,
    y: 0
  };
  dragging = true;
  $("arena").setPointerCapture(event.pointerId);
  $("arena").style.cursor = "grabbing";
  relocate(pos.x + dragOffset.x, pos.y + dragOffset.y);
});

$("arena").addEventListener("pointermove", event => {
  if (!dragging) return;
  event.preventDefault();
  const pos = pointerWorld(event), r = $("arena").getBoundingClientRect(), scale = Math.min((r.width - 35) / 760, (r.height - 35) / 510);
  relocate(clamp(pos.x + dragOffset.x, -r.width / 2 / scale + 35, r.width / 2 / scale - 35), clamp(pos.y + dragOffset.y, -r.height / 2 / scale + 35, r.height / 2 / scale - 35));
});

function endDrag() {
  dragging = false;
  $("arena").style.cursor = "grab";
}

$("arena").addEventListener("pointerup", endDrag);

$("arena").addEventListener("pointercancel", endDrag);

$("arena").addEventListener("lostpointercapture", endDrag);

const lessonText = {
  none: "Kp and Kd are off. Press Start. What happens when the line curves away?",
  oscillate: "Only Kp is on. Press Start. Count how often the green trail crosses the black line.",
  tuned: "Now Kd is on too. Press Start. Are the swings smaller than in lesson 2?"
};

function explore() {
  document.querySelectorAll("[data-lesson]").forEach(b=>b.setAttribute("aria-pressed","false"));
  $("prompt").textContent="Free practice · Change one setting at a time. What happens to the green trail?";
}
document.querySelectorAll("[data-lesson]").forEach(b=>b.onclick=()=>{
  $("track").value="oval";
  $("speed").value=32;
  $("offset").value=8;
  $("sensorcount").value=2;
  $("sensorcount").onchange();
  makePath();
  const key=b.dataset.lesson;
  document.querySelector('[data-preset="'+key+'"]').click();
  b.setAttribute("aria-pressed","true");
  $("prompt").textContent=lessonText[key];
});
document.querySelectorAll("[data-adjust]").forEach(b=>b.onclick=()=>{
  const field=$(b.dataset.adjust);
  const step=field.id === "kp" ? .25 : 1;
  field.value=clamp(Math.round((Number(field.value)+step*Number(b.dataset.by))*100)/100,0,1000);
  field.dispatchEvent(new Event("input"));
});
for(const id of ["kp","kd","speed","offset","track","sensorcount"])
  $(id).addEventListener("input",explore);
$("arena").addEventListener("pointerdown",explore);

function frame(now) {
  let elapsed = last ? Math.min((now - last) / 1e3, .1) : 0;
  last = now;
  if (sim.running) {
    accum += elapsed * Number($("rate").value);
    while (accum >= DT && sim.running) {
      tick();
      accum -= DT;
    }
    update();
    draw();
  }
  requestAnimationFrame(frame);
}

makePath();
reset();
try {
  table=createTable($("world"));
  selectView("table");
} catch(error) {
  console.warn("Using top view",error);
  table=null;
  selectView("flat");
}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>selectView(b.dataset.view));
$("world").addEventListener("webglcontextlost",()=>{table=null;selectView("flat");});

requestAnimationFrame(frame);