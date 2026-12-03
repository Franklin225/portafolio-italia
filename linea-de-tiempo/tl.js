{
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = (s) => esc(s).replace(/\*([^*]+)\*/g, "<i>$1</i>");
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const G = !RM && window.gsap ? window.gsap : null;

const Y0 = 1866, Y1 = 2030;
const X = (y) => ((y - Y0) / (Y1 - Y0)) * 100;
const COL = { tec: "var(--tec)", reg: "var(--reg)", int: "var(--int)", cri: "var(--cri)", col: "var(--col)" };
const yearLabel = (h) => (h.y2 ? `${h.y}-${h.y2}` : `${h.y}`);
const active = new Set(Object.keys(CATS));
let cur = HITOS.length - 1, timer = null;

/* ---------- chips ---------- */
const chips = $("#chips");
chips.innerHTML = Object.entries(CATS).map(([k, v]) => `<button class="chip" type="button" data-k="${k}" aria-pressed="true"><i style="background:${COL[k]}"></i>${esc(v)}</button>`).join("");

/* ---------- etapas, eje ---------- */
$("#eras").innerHTML = ETAPAS.map((e) => `<div class="era" style="left:${X(e.a)}%;width:${X(e.b) - X(e.a)}%">${esc(e.t)}</div>`).join("");
$("#axis").innerHTML = [1870, 1914, 1945, 1971, 1990, 2008, 2025].map((y) => `<span class="tick" style="left:${X(y)}%">${y}</span>`).join("");

/* ---------- estaciones con carriles para evitar choques ---------- */
const LANE_ORDER = [0, -1, 1, -2, 2, -3, 3];
const placed = [];
const isRange = (h) => h.y2 && X(h.y2) - X(h.y) > 3;
HITOS.forEach((h, i) => {
  if (isRange(h)) { placed.push({ i, lane: 0, a: X(h.y), b: X(h.y2) }); return; }
  const x = X(h.y2 ? (h.y + h.y2) / 2 : h.y);
  for (const lane of LANE_ORDER) {
    const clash = placed.some((p) => p.lane === lane && x > p.a - 3.9 && x < p.b + 3.9);
    if (!clash) { placed.push({ i, lane, a: x, b: x }); break; }
  }
});
const LINE_Y = 100, LANE_H = 38;
const st = $("#stations");
const metro = $("#metro");
const lanes = placed.map((p) => p.lane);
const minL = Math.min(...lanes), maxL = Math.max(...lanes);
metro.style.height = `${200 + (maxL + -minL) * LANE_H}px`;
const shift = -minL * LANE_H;
$("#line").style.top = `${LINE_Y + shift}px`;
$("#eras").style.height = `${132 + (maxL - minL) * LANE_H}px`;
$("#axis").style.top = `${160 + (maxL - minL) * LANE_H}px`;
st.innerHTML = placed.sort((a, b) => a.i - b.i).map((p) => {
  const h = HITOS[p.i];
  const top = LINE_Y + shift + p.lane * LANE_H - 11;
  const stem = p.lane ? `<span class="stem" data-cat="${h.cat}" style="position:absolute;left:${p.a}%;width:2px;margin-left:-1px;top:${Math.min(LINE_Y + shift, top + 16)}px;height:${Math.abs(p.lane * LANE_H) - 6}px;background:${COL[h.cat]}"></span>` : "";
  const range = isRange(h);
  const style = range
    ? `left:${p.a}%;width:${p.b - p.a}%;top:${top}px;--c:${COL[h.cat]}`
    : `left:${p.a}%;top:${top}px;--c:${COL[h.cat]}`;
  return `${stem}<button class="st${range ? " range" : ""}" role="option" type="button" data-i="${p.i}" data-cat="${h.cat}" aria-selected="false" aria-label="${esc(yearLabel(h))}: ${esc(h.t)}" style="${style}"><span class="tip${p.a > 82 ? " r" : p.a < 14 ? " l" : ""}">${esc(yearLabel(h))} · ${esc(h.t)}</span></button>`;
}).join("");

/* ---------- lista por etapas ---------- */
const inEra = (h, e) => h.y >= e.a && (h.y < e.b || (e.b === 2026 && h.y <= 2026));
$("#list").innerHTML = ETAPAS.map((e) => {
  const items = HITOS.map((h, i) => ({ h, i })).filter(({ h }) => inEra(h, e));
  return `<section class="era-block"><div class="era-head"><h3>${esc(e.t)}</h3><span>${e.a}-${e.b === 2026 ? "hoy" : e.b} · ${items.length} ${items.length === 1 ? "hito" : "hitos"}</span><p>${esc(e.d)}</p></div><div class="cards">${items.map(({ h, i }) => `<article class="card" tabindex="0" data-i="${i}" data-cat="${h.cat}" style="--c:${COL[h.cat]}"><span class="cy">${esc(yearLabel(h))}</span><span class="ct">${esc(CATS[h.cat])}</span><h4>${esc(h.t)}</h4><p><b>Qué pasó</b>${esc(h.que)}</p><p><b>Por qué importa</b>${esc(h.por)}</p><p><b>Implicación para los negocios</b>${esc(h.neg)}</p></article>`).join("")}</div></section>`;
}).join("");

/* ---------- ficha de detalle ---------- */
const det = $("#detail");
const visible = () => HITOS.map((h, i) => i).filter((i) => active.has(HITOS[i].cat));
function select(i, opts = {}) {
  cur = i;
  const h = HITOS[i];
  const dark = h.cat === "int" ? " dark" : "";
  det.style.setProperty("--c", COL[h.cat]);
  det.innerHTML = `<div><div class="yr">${esc(yearLabel(h))}<small>Hito ${i + 1} de ${HITOS.length}</small></div><span class="tag${dark}" style="${h.cat === "col" ? "color:var(--bg)" : ""}">${esc(CATS[h.cat])}</span><h3>${esc(h.t)}</h3></div><div><h4>Qué pasó</h4><p>${esc(h.que)}</p></div><div><h4>Por qué importa</h4><p>${esc(h.por)}</p></div><div class="neg"><h4>Implicación para los negocios internacionales</h4><p>${esc(h.neg)}</p></div>`;
  st.querySelectorAll(".st").forEach((b) => b.setAttribute("aria-selected", +b.dataset.i === i ? "true" : "false"));
  document.querySelectorAll(".card").forEach((c) => c.classList.toggle("sel", +c.dataset.i === i));
  const b = st.querySelector(`.st[data-i="${i}"]`);
  const sc = $(".metro-scroll");
  if (b && metro.offsetWidth > sc.clientWidth) sc.scrollTo({ left: b.offsetLeft - sc.clientWidth / 2, behavior: RM ? "auto" : "smooth" });
  if (opts.focus && b) b.focus({ preventScroll: true });
  if (G) G.fromTo(det.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: "power2.out" });
}
const step = (d) => {
  const v = visible(); if (!v.length) return;
  let k = v.indexOf(cur); if (k < 0) k = d > 0 ? -1 : v.length;
  const n = k + d;
  if (n < 0 || n >= v.length) return false;
  select(v[n]); return true;
};

st.addEventListener("click", (e) => { const b = e.target.closest(".st"); if (b) { stop(); select(+b.dataset.i); } });
$("#list").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) { stop(); select(+c.dataset.i); $(".metro-band").scrollIntoView({ behavior: RM ? "auto" : "smooth" }); } });
$("#list").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { const c = e.target.closest(".card"); if (c) { e.preventDefault(); select(+c.dataset.i); } } });
$("#prev").addEventListener("click", () => { stop(); step(-1); });
$("#next").addEventListener("click", () => { stop(); step(1); });
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input,textarea")) return;
  if (e.key === "ArrowRight") { e.preventDefault(); stop(); step(1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); stop(); step(-1); }
});

/* recorrido automático */
const playBtn = $("#play");
function stop() { if (timer) { clearInterval(timer); timer = null; playBtn.setAttribute("aria-pressed", "false"); playBtn.textContent = "Recorrer"; } }
playBtn.addEventListener("click", () => {
  if (timer) { stop(); return; }
  const v = visible(); if (!v.length) return;
  if (cur === v[v.length - 1] || !v.includes(cur)) select(v[0]);
  playBtn.setAttribute("aria-pressed", "true"); playBtn.textContent = "Pausar";
  timer = setInterval(() => { if (!step(1)) stop(); }, 4500);
});

/* filtros */
chips.addEventListener("click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  const k = c.dataset.k;
  if (active.has(k) && active.size === 1) return;
  active.has(k) ? active.delete(k) : active.add(k);
  c.setAttribute("aria-pressed", active.has(k) ? "true" : "false");
  st.querySelectorAll(".st").forEach((b) => b.classList.toggle("off", !active.has(b.dataset.cat)));
  st.querySelectorAll(".stem").forEach((s) => { s.style.opacity = active.has(s.dataset.cat) ? "" : ".12"; });
  document.querySelectorAll(".card").forEach((cd) => cd.classList.toggle("off", !active.has(cd.dataset.cat)));
  if (!active.has(HITOS[cur].cat)) { const v = visible(); select(v[v.length - 1]); }
});

/* referencias */
$("#refs").innerHTML = REFS_TL.map((r) => `<p>${md(r).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p>`).join("");

/* barra de progreso */
const pg = $("#progress");
const onScroll = () => { const h = document.documentElement; const m = h.scrollHeight - h.clientHeight; pg.style.transform = `scaleX(${m > 0 ? h.scrollTop / m : 0})`; };
addEventListener("scroll", onScroll, { passive: true }); onScroll();

select(cur);

/* animación de entrada */
if (G && window.ScrollTrigger) {
  G.registerPlugin(ScrollTrigger);
  G.from("h1, .lead, .byline", { y: 26, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power3.out" });
  G.from("#line", { scaleX: 0, duration: 1.6, ease: "power2.inOut", delay: 0.2 });
  G.from(".st", { scale: 0, duration: 0.45, stagger: 0.06, ease: "back.out(2.4)", delay: 0.6 });
  G.from(".era", { opacity: 0, duration: 0.8, stagger: 0.12, delay: 0.3 });
  ScrollTrigger.batch(".card, .lesson, .era-head", { start: "top 94%", once: true, onEnter: (b) => G.fromTo(b, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: "power3.out", overwrite: true }) });
}
}
