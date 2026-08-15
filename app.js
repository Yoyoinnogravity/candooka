const canvas = document.querySelector("#pole-map");
const ctx = canvas.getContext("2d");
const caption = document.querySelector("#map-caption");
const mapFrame = document.querySelector(".map-frame");

// Illustrative positions based on published IGRF/WMM pole tracks. 2030 is WMM2025 forecast.
const track = [
  { year: 1900, lat: 70.5, lon: -96, note: "In the Canadian Arctic", speed: "≈10 km / yr" },
  { year: 1950, lat: 74.5, lon: -100, note: "Still lingering in the Canadian Arctic", speed: "≈10 km / yr" },
  { year: 1990, lat: 77, lon: -102, note: "The long acceleration begins", speed: "≈15 km / yr" },
  { year: 2005, lat: 82, lon: -113, note: "A rapid push across the high Arctic", speed: "≈55 km / yr" },
  { year: 2025, lat: 85.762, lon: 139.298, note: "The current WMM2025 north dip-pole position", speed: "≈36 km / yr" },
  { year: 2030, lat: 86.3, lon: 126, note: "WMM2025 forecast: slowing, still toward Siberia", speed: "forecast" }
];

let selectedYear = 2025, rotation = -28, zoom = 1, dragging = false, lastX = 0, playTimer;
function sizeCanvas() {
  const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
}
function project(lat, lon, cx, cy, radius) {
  const phi = lat * Math.PI / 180, lambda = (lon + rotation) * Math.PI / 180;
  const x = cx + radius * Math.cos(phi) * Math.sin(lambda);
  const y = cy - radius * Math.sin(phi);
  const visible = Math.cos(phi) * Math.cos(lambda) > -0.08;
  return { x, y, visible };
}
function line(points, cx, cy, r, color, width = 1, dash = []) {
  ctx.beginPath(); ctx.setLineDash(dash); let active = false;
  points.forEach(([lat, lon]) => { const p = project(lat, lon, cx, cy, r); if (!p.visible) { active = false; return; } if (!active) { ctx.moveTo(p.x, p.y); active = true; } else ctx.lineTo(p.x, p.y); });
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
}
function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight, cx = w * .51, cy = h * .51, r = Math.min(w, h) * .43 * zoom;
  ctx.clearRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(cx - r*.28, cy-r*.35, r*.05, cx, cy, r*1.3);
  glow.addColorStop(0, "#275c57"); glow.addColorStop(.72, "#163c39"); glow.addColorStop(1, "#102e2c");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = "#1f514d"; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  for (let lat = -75; lat <= 75; lat += 15) line(Array.from({length:181}, (_,i)=>[lat, i-180]),cx,cy,r,"rgba(207,235,220,.13)",.7);
  for (let lon = -180; lon < 180; lon += 20) line(Array.from({length:181}, (_,i)=>[i-90,lon]),cx,cy,r,"rgba(207,235,220,.13)",.7);
  // Simplified high-latitude land silhouettes, intentionally contextual rather than navigational basemap.
  const canada = [[72,-142],[78,-130],[80,-110],[78,-94],[74,-83],[68,-75],[62,-82],[60,-101],[65,-116],[67,-133],[72,-142]];
  const greenland = [[61,-51],[69,-42],[78,-38],[84,-45],[82,-62],[74,-66],[65,-58],[61,-51]];
  const eurasia = [[63,20],[70,35],[74,55],[73,77],[78,96],[75,116],[70,137],[66,155],[61,170],[57,155],[58,130],[62,110],[60,90],[64,68],[61,48],[63,20]];
  [canada,greenland,eurasia].forEach(shape=>{ctx.beginPath();shape.forEach(([lat,lon],i)=>{let p=project(lat,lon,cx,cy,r);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.fillStyle="#77a99a";ctx.fill();ctx.strokeStyle="#b4cfbd";ctx.lineWidth=.6;ctx.stroke()});
  const fullTrack = track.map(p=>[p.lat,p.lon]); line(fullTrack,cx,cy,r,"#d6ff4a",1.8,[4,4]);
  track.forEach(p=>{const q=project(p.lat,p.lon,cx,cy,r); if(q.visible){ctx.beginPath();ctx.arc(q.x,q.y,p.year===selectedYear?6:3.5,0,Math.PI*2);ctx.fillStyle=p.year===selectedYear?"#d6ff4a":"#f3f0e8";ctx.fill();}});
  const north = project(90,0,cx,cy,r); ctx.beginPath();ctx.arc(north.x,north.y,5,0,Math.PI*2);ctx.fillStyle="#f3f0e8";ctx.fill();
  ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle="rgba(223,249,235,.45)";ctx.lineWidth=1;ctx.stroke();
}
function select(year) {
  selectedYear = year; const entry = track.find(p=>p.year===year) || track[4];
  caption.innerHTML = `<span>${year}${year === 2030 ? " · MODEL" : ""}</span><strong>${entry.note}</strong>`;
  document.querySelectorAll(".timeline-item").forEach(b=>b.classList.toggle("active", Number(b.dataset.year) === year));
  draw();
}
document.querySelectorAll(".timeline-item").forEach(button=>button.addEventListener("click",()=>select(Number(button.dataset.year))));
canvas.addEventListener("pointerdown", e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove", e=>{if(!dragging)return;rotation+=(e.clientX-lastX)*.45;lastX=e.clientX;draw()});
canvas.addEventListener("pointerup",()=>dragging=false);
document.querySelector("#zoom-in").onclick=()=>{zoom=Math.min(1.5,zoom+.12);draw()};
document.querySelector("#zoom-out").onclick=()=>{zoom=Math.max(.7,zoom-.12);draw()};
document.querySelector("#reset-map").onclick=()=>{zoom=1;rotation=-28;draw()};
document.querySelector("#play-route").onclick=()=>{clearInterval(playTimer);let i=0;const years=track.map(p=>p.year);select(years[0]);playTimer=setInterval(()=>{i++;if(i===years.length){clearInterval(playTimer);return}select(years[i])},800)};

const bearingForm = document.querySelector("#bearing-form");
const bearingInput = document.querySelector("#magnetic-bearing");
const declinationInput = document.querySelector("#declination");
const convergenceInput = document.querySelector("#convergence");
const epochInput = document.querySelector("#epoch");
const trueBearing = document.querySelector("#true-bearing");
const gridBearing = document.querySelector("#grid-bearing");
const normaliseBearing = value => ((value % 360) + 360) % 360;
const displayBearing = value => `${normaliseBearing(value).toFixed(2)}°`;

function applyCorrection(event) {
  if (event) event.preventDefault();
  const magnetic = Number(bearingInput.value);
  const declination = Number(declinationInput.value);
  const convergence = Number(convergenceInput.value);
  if (![magnetic, declination, convergence].every(Number.isFinite)) return;
  const trueValue = normaliseBearing(magnetic + declination);
  trueBearing.textContent = displayBearing(trueValue);
  gridBearing.textContent = displayBearing(trueValue - convergence);
}

bearingForm.addEventListener("submit", applyCorrection);
[bearingInput, declinationInput, convergenceInput].forEach(input => input.addEventListener("input", applyCorrection));
document.querySelector("#copy-result").addEventListener("click", async () => {
  const note = `Magnetic bearing: ${displayBearing(Number(bearingInput.value))}\nDeclination (D): ${Number(declinationInput.value).toFixed(2)}°\nGrid convergence (γ): ${Number(convergenceInput.value).toFixed(2)}°\nEpoch: ${epochInput.value}\nTrue bearing: ${trueBearing.textContent}\nGrid bearing: ${gridBearing.textContent}\n\nConvention: D east-positive; γ grid-north east-positive.`;
  try {
    await navigator.clipboard.writeText(note);
    document.querySelector("#copy-result").textContent = "COPIED";
    setTimeout(() => document.querySelector("#copy-result").textContent = "COPY RESULTS", 1600);
  } catch {
    document.querySelector("#copy-result").textContent = "COPY UNAVAILABLE";
  }
});
window.addEventListener("resize",sizeCanvas); sizeCanvas();
