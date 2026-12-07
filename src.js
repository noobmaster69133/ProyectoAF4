// ====== EDITA AQUÍ TUS MENSAJES (uno por pétalo) ======
const mensajes = [
  "Eres mi gran y bello amor",
  "Desde que llegaste a mi vida, todo es más bonito",
  "Tus ojitos son la luz que ilumina mis días",
  "Gracias por quedarte, incluso en nuestros días difíciles",
  "Eres mi razón y mi motivo",
  "Me haces querer ser mejor cada día",
  "Tu risa es mi melodía favorita",
  "Contigo todo se siente con más calma",
  "Eres lo mejor que me ha pasado",
  "Cada momento a tu lado vale oro",
  "Te elegiría una y mil veces",
  "Te amo más de lo que las palabras pueden decir"
];

const mensajeMarchita = "Se quedó sin pétalos y sin fuerzas... ¿me ayudas a regarlo? 💧\nArrastra la regadera sobre él (o tócala)";
const mensajeFinal = "Como este girasol, nuestro amor se fortalece más cuando lo cuidamos juntos 🌻 Te adoro mi pastelito de fresas";
// =======================================================

const NS = "http://www.w3.org/2000/svg";
const GX = 200, GY = 560;        // base de la planta (suelo)
const ALTO = 350;                // altura del tallo completo
const HY = GY - ALTO;            // centro de la flor (coords del svg)
const TOTAL = mensajes.length;
const G_INICIAL = 0.04;          // tamaño de la plantita al marchitarse
const TIEMPO_RIEGO = 5000;       // ms de riego para crecer completo
const FORMA = "M0,-40 C-26,-62 -24,-110 0,-138 C24,-110 26,-62 0,-40 Z";
const HOJA = "M0,0 C12,-30 46,-42 70,-32 C60,-6 30,8 0,0 Z";
const NERVIO = "M3,-2 Q32,-20 66,-31";

const $ = id => document.getElementById(id);
const flor = $("flor"), gCabeza = $("cabeza"), gBrote = $("brote"), gHojas = $("hojas");
const tallo = $("tallo"), gCaidos = $("caidos"), gSuelo = $("suelo"), gPuntos = $("puntosTierra");
const caja = $("mensaje"), titulo = $("titulo"), contador = $("contador"), spanAb = $("abiertos");
const reg = $("regadera");
$("total").textContent = TOTAL;

// ---------- utilidades ----------
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const esperar = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));
function tween(dur, fn) {
  return new Promise(res => {
    const t0 = performance.now();
    (function paso(now) {
      const t = Math.min(1, (now - t0) / dur);
      fn(sm(t));
      t < 1 ? requestAnimationFrame(paso) : res();
    })(t0);
  });
}

// ---------- estado ----------
let fase = "petalos";   // petalos | marchitar | riego | fin
let g = 1;              // crecimiento de la planta (0..1)
let p = 0;              // progreso de riego (0..1)
let vertiendo = false, ocupado = false, arrastrando = false;
let aterrizados = 0, abiertos = 0, ultimaGota = 0, pistaActiva = false;
let fondoPetalos = [];
let timerMsg;
let origen = { left: 0, top: 0 };

// ---------- tierra ----------
for (let n = 0; n < 26; n++) {
  const x = 90 + Math.random() * 220;
  const top = 556 + Math.pow(Math.abs(x - 200) / 150, 2) * 44;
  const y = top + 6 + Math.random() * (600 - top - 8);
  el("ellipse", { class: "punto-tierra", cx: x, cy: y, rx: 2 + Math.random() * 3, ry: 1.2 + Math.random() * 1.5 }, gPuntos);
}

// ---------- hojas (4 pares) ----------
const TAM_HOJA = [0.8, 1, 1, 0.85];
const pares = [];
for (let k = 0; k < 4; k++) {
  const par = el("g", {}, gHojas);
  const izq = el("g", { transform: "scale(-1,1)" }, par);
  el("path", { class: "hoja", d: HOJA }, izq);
  el("path", { class: "nervio", d: NERVIO }, izq);
  const der = el("g", { transform: "translate(0,-18)" }, par);
  el("path", { class: "hoja", d: HOJA }, der);
  el("path", { class: "nervio", d: NERVIO }, der);
  pares.push(par);
}

// ---------- brote (botón verde) ----------
el("circle", { class: "brote-amarillo", cx: 6, cy: -26, r: 12 }, gBrote);
el("path", {
  class: "brote",
  d: "M-18,0 C-26,-26 -12,-42 -4,-48 L2,-38 L9,-47 L12,-36 L19,-42 C24,-24 20,-8 12,2 C4,8 -10,8 -18,0 Z"
}, gBrote);

// ---------- dibuja la planta según g ----------
function render(g, modo) {
  const h = 50 + 300 * g;
  tallo.setAttribute("d", `M0 0 C -5 ${-h * 0.35}, 5 ${-h * 0.7}, 0 ${-h}`);

  for (let k = 0; k < 4; k++) {
    const s = sm((g - (0.12 + 0.2 * k)) / 0.15);
    const y = -(55 + 70 * k);
    pares[k].setAttribute("transform", `translate(0,${y}) scale(${Math.max(s * TAM_HOJA[k], 0.0001)})`);
    pares[k].style.display = s <= 0.001 ? "none" : "";
  }

  const bs = modo === "marchitar" ? 0 : sm((g - 0.62) / 0.2) * (1 - sm((g - 0.85) / 0.15));
  gBrote.setAttribute("transform", `translate(0,${-h}) scale(${Math.max(bs, 0.0001)})`);
  gBrote.style.display = bs <= 0.001 ? "none" : "";

  const hs = modo === "marchitar" ? sm((g - 0.25) / 0.75) : sm((g - 0.85) / 0.15);
  gCabeza.setAttribute("transform", `translate(0,${-h}) rotate(${(1 - hs) * -28}) scale(${Math.max(hs, 0.0001)})`);
  gCabeza.style.display = hs <= 0.001 ? "none" : "";
}

// ---------- cabeza de la flor ----------
function construirCabeza(clic) {
  gCabeza.innerHTML = "";
  fondoPetalos = [];

  for (let i = 0; i < TOTAL; i++) {
    const ang = (360 / TOTAL) * i + 180 / TOTAL;
    fondoPetalos.push(el("path", {
      class: "petalo-fondo", d: FORMA, transform: `rotate(${ang}) scale(1.12)`
    }, gCabeza));
  }

  for (let i = 0; i < TOTAL; i++) {
    const pet = el("path", {
      class: "petalo" + (clic ? "" : " petalo-deco"),
      d: FORMA,
      transform: `rotate(${(360 / TOTAL) * i})`
    }, gCabeza);
    if (clic) pet.addEventListener("click", () => abrirPetalo(pet, i));
  }

  el("circle", { class: "centro-borde", cx: 0, cy: 0, r: 46 }, gCabeza);
  const dorado = Math.PI * (3 - Math.sqrt(5));
  for (let n = 1; n < 90; n++) {
    const r = 4.3 * Math.sqrt(n), a = n * dorado;
    el("circle", { class: "semilla", cx: r * Math.cos(a), cy: r * Math.sin(a), r: 1.6 }, gCabeza);
  }
}

// ---------- mensajes ----------
function mostrar(texto, ms = 3000) {
  clearTimeout(timerMsg);
  caja.innerHTML = texto.replace(/\n/g, "<br>");
  caja.classList.add("visible");
  if (ms > 0) timerMsg = setTimeout(() => caja.classList.remove("visible"), ms);
}
function ocultarMensaje() {
  clearTimeout(timerMsg);
  caja.classList.remove("visible");
}

// ---------- FASE 1: tocar pétalos, caen ----------
function abrirPetalo(pet, i) {
  if (fase !== "petalos") return;
  mostrar(mensajes[i]);
  pet.remove();
  fondoPetalos[i].remove();
  abiertos++;
  spanAb.textContent = abiertos;
  caer(i, () => {
    aterrizados++;
    if (aterrizados === TOTAL) setTimeout(marchitar, 900);
  });
}

function caer(i, alTerminar) {
  const ang = (360 / TOTAL) * i;
  const rad = ang * Math.PI / 180;
  const x0 = GX + 90 * Math.sin(rad);
  const y0 = HY - 90 * Math.cos(rad);
  const angN = ang > 180 ? ang - 360 : ang;

  const dx = 24 + Math.random() * 95;
  const xFin = GX + (Math.random() < 0.5 ? -1 : 1) * dx;
  const yFin = 556 + Math.pow(dx / 150, 2) * 44 - 6 + Math.random() * 5;
  const rotFin = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 70);

  const dur = 3200 + Math.random() * 900;
  const amp = 18 + Math.random() * 16;
  const freq = 2 + Math.random() * 1.2;
  const fase0 = Math.random() * Math.PI * 2;

  const grupo = el("g", {}, gCaidos);
  el("path", { class: "petalo-caido", d: FORMA, transform: "translate(0,89)" }, grupo);

  const t0 = performance.now();
  (function paso(now) {
    const t = Math.min(1, (now - t0) / dur);
    const tt = 0.3 * t + 0.7 * t * t;
    const osc = Math.sin(fase0 + t * freq * Math.PI * 2);
    const amort = 1 - t * 0.8;
    const x = x0 + (xFin - x0) * t + osc * amp * amort;
    const y = y0 + (yFin - y0) * tt;
    const rot = angN + (rotFin - angN) * t + Math.cos(fase0 + t * freq * Math.PI * 2) * 35 * (1 - t);
    const sy = 1 - 0.55 * t * t;
    const s = 1 - 0.5 * t;
    grupo.setAttribute("transform", `translate(${x},${y}) scale(1,${sy}) rotate(${rot}) scale(${s})`);
    if (t < 1) {
      requestAnimationFrame(paso);
    } else {
      gSuelo.appendChild(grupo);   // se queda en el suelo, detrás de la planta
      alTerminar();
    }
  })(t0);
}

// ---------- FASE 2: el girasol se marchita ----------
async function marchitar() {
  fase = "marchitar";
  contador.style.visibility = "hidden";
  await esperar(600);
  await tween(2800, e => { g = 1 - (1 - G_INICIAL) * e; render(g, "marchitar"); });

  g = G_INICIAL;
  construirCabeza(false);          // la cabeza que volverá a florecer
  render(g, "normal");
  titulo.textContent = "Ayúdame a crecer 💧";
  iniciarRiego();
}

// ---------- FASE 3: regadera ----------
function iniciarRiego() {
  fase = "riego";
  p = 0;
  const fr = flor.getBoundingClientRect();
  origen.left = Math.max(8, Math.min(innerWidth - 108, fr.left + fr.width * 0.8 - 50));
  origen.top = fr.top + fr.height * 0.12;
  reg.style.left = origen.left + "px";
  reg.style.top = origen.top + "px";
  reg.classList.remove("oculto");

  mostrar(mensajeMarchita, 0);
  pistaActiva = true;

  ultimaGota = performance.now();
  let ultimo = performance.now();
  (function bucle(now) {
    if (fase !== "riego") return;
    const dt = Math.min(50, now - ultimo);
    ultimo = now;

    if (vertiendo) {
      p = Math.min(1, p + dt / TIEMPO_RIEGO);
      if (now - ultimaGota > 70) { gota(); ultimaGota = now; }
    }
    const objetivo = G_INICIAL + (1 - G_INICIAL) * p;
    g += (objetivo - g) * Math.min(1, dt * 0.004);
    render(g, "normal");

    if (p >= 1 && g > 0.995) {
      g = 1; render(g, "normal");
      terminarRiego();
      return;
    }
    requestAnimationFrame(bucle);
  })(ultimo);
}

function puntaRegadera() {
  const r = reg.getBoundingClientRect();
  const k = r.width / 90;
  return { x: r.left + r.width / 2 - 37.4 * k, y: r.top + r.height / 2 + 8.5 * k };
}

function actualizarZona() {
  const fr = flor.getBoundingClientRect();
  const t = puntaRegadera();
  const plantaX = fr.left + fr.width / 2;
  const suelo = fr.top + fr.height * 556 / 600;
  const enZona = Math.abs(t.x - plantaX) < fr.width * 0.2 && t.y < suelo - 15;
  vertiendo = enZona;
  reg.classList.toggle("inclinada", enZona);
}

function gota() {
  if (pistaActiva) { pistaActiva = false; ocultarMensaje(); }
  const t = puntaRegadera();
  const fr = flor.getBoundingClientRect();
  const suelo = fr.top + fr.height * 556 / 600;
  const x = t.x + (Math.random() * 10 - 5);
  const dist = suelo - t.y;
  if (dist < 10) return;

  const d = document.createElement("div");
  d.className = "gota";
  d.style.left = x + "px";
  d.style.top = t.y + "px";
  document.body.appendChild(d);
  d.animate(
    [{ transform: "translateY(0) scale(.8)", opacity: 1 },
     { transform: `translateY(${dist}px) scale(1)`, opacity: 0.9 }],
    { duration: 350 + dist * 1.4, easing: "cubic-bezier(.5,0,1,.6)" }
  ).onfinish = () => {
    d.remove();
    const c = document.createElement("div");
    c.className = "chapoteo";
    c.style.left = x + "px";
    c.style.top = suelo + "px";
    document.body.appendChild(c);
    c.animate(
      [{ transform: "scale(.5)", opacity: 1 }, { transform: "scale(3)", opacity: 0 }],
      { duration: 450 }
    ).onfinish = () => c.remove();
  };
}

// arrastrar la regadera
let dx0 = 0, dy0 = 0, sx = 0, sy = 0, movio = false;
reg.addEventListener("pointerdown", e => {
  if (fase !== "riego" || ocupado) return;
  reg.setPointerCapture(e.pointerId);
  arrastrando = true; movio = false;
  const r = reg.getBoundingClientRect();
  dx0 = e.clientX - r.left; dy0 = e.clientY - r.top;
  sx = e.clientX; sy = e.clientY;
  reg.classList.remove("idle");
  reg.classList.add("agarrada");
});
reg.addEventListener("pointermove", e => {
  if (!arrastrando) return;
  if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) movio = true;
  reg.style.left = (e.clientX - dx0) + "px";
  reg.style.top = (e.clientY - dy0) + "px";
  actualizarZona();
});
function soltar() {
  if (!arrastrando) return;
  arrastrando = false;
  vertiendo = false;
  reg.classList.remove("inclinada", "agarrada");
  if (fase !== "riego") return;
  if (!movio) riegoAuto();         // respaldo: solo dio clic
  else reg.classList.add("idle");
}
reg.addEventListener("pointerup", soltar);
reg.addEventListener("pointercancel", soltar);

// respaldo por clic: la regadera va sola y riega un poco
function colocar(left, top) {
  reg.style.left = left + "px";
  reg.style.top = top + "px";
}
async function riegoAuto() {
  if (ocupado || fase !== "riego") return;
  ocupado = true;
  reg.classList.remove("idle");
  reg.classList.add("mueve");

  const fr = flor.getBoundingClientRect();
  const k = 100 / 90;
  const tx = fr.left + fr.width / 2;
  const ty = fr.top + fr.height * 0.30;
  colocar(tx + 37.4 * k - 50, ty - 8.5 * k - 44.5);
  await esperar(700);
  if (fase !== "riego") return;

  reg.classList.add("inclinada");
  vertiendo = true;
  const meta = Math.min(1, p + 0.25);
  while (p < meta && fase === "riego") await frame();
  vertiendo = false;
  reg.classList.remove("inclinada");
  if (fase !== "riego") return;

  await esperar(400);
  colocar(origen.left, origen.top);
  await esperar(700);
  reg.classList.remove("mueve");
  reg.classList.add("idle");
  ocupado = false;
}

// ---------- FASE 4: final ----------
async function terminarRiego() {
  fase = "fin";
  vertiendo = false;
  reg.classList.remove("inclinada", "agarrada");
  reg.classList.add("oculto");
  await esperar(900);
  titulo.textContent = "Para ti 🌻";
  mostrar(mensajeFinal, 0);
  for (let i = 0; i < 25; i++) {
    setTimeout(() => {
      const marco = $("experiencia").getBoundingClientRect();
      const h = document.createElement("div");
      h.className = "corazon";
      h.textContent = ["💛", "🌻", "💖"][i % 3];
      h.style.left = marco.left + Math.random() * marco.width + "px";
      h.style.bottom = "0";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 3000);
    }, i * 150);
  }
}

// ---------- partículas de fondo ----------
const cont = $("particles");
for (let i = 0; i < 30; i++) {
  const d = document.createElement("div");
  d.className = "particula";
  d.style.left = Math.random() * 100 + "%";
  d.style.animationDuration = 6 + Math.random() * 8 + "s";
  d.style.animationDelay = Math.random() * 8 + "s";
  d.style.background = Math.random() > 0.5 ? "#ff3c8c" : "#ffd23f";
  cont.appendChild(d);
}

// ---------- inicio ----------
construirCabeza(true);
render(1, "normal");

// ---------- recorrido inicial: video, carta y girasol ----------
const pantallaVideo = $("pantallaVideo");
const pantallaCarta = $("pantallaCarta");
const pantallaFlor = $("pantallaFlor");
const video = $("video");
const botonCarta = $("botonCarta");
const tituloVideo = $("tituloVideo");
const avisoVideo = $("avisoVideo");
const imagenCarta = $("imagenCarta");
const avisoCarta = $("avisoCarta");

let timerTituloVideo;

function programarTituloVideo() {
  clearTimeout(timerTituloVideo);
  if (!tituloVideo.classList.contains("visible")) {
    timerTituloVideo = setTimeout(() => tituloVideo.classList.add("visible"), 3500);
  }
}

video.addEventListener("playing", programarTituloVideo);
video.addEventListener("pause", () => clearTimeout(timerTituloVideo));
video.addEventListener("ended", () => {
  clearTimeout(timerTituloVideo);
  tituloVideo.classList.add("visible");
  botonCarta.hidden = false;
});
video.addEventListener("loadeddata", () => {
  avisoVideo.hidden = true;
});
video.addEventListener("error", () => {
  avisoVideo.hidden = false;
});
if (!video.paused && video.readyState >= 2) {
  programarTituloVideo();
}

imagenCarta.addEventListener("load", () => {
  imagenCarta.hidden = false;
  avisoCarta.hidden = true;
});
imagenCarta.addEventListener("error", () => {
  imagenCarta.hidden = true;
  avisoCarta.hidden = false;
});

function retrocederPersonaje() {
  video.pause();
  const inicio = video.currentTime;
  const duracion = 450;

  return new Promise(resolve => {
    const momentoInicial = performance.now();
    (function avanzarAtras(ahora) {
      const progreso = Math.min(1, (ahora - momentoInicial) / duracion);
      video.currentTime = Math.max(0, inicio * (1 - progreso));
      if (progreso < 1) {
        requestAnimationFrame(avanzarAtras);
      } else {
        video.currentTime = 0;
        resolve();
      }
    })(momentoInicial);
  });
}

function avanzarPantalla(actual, siguiente) {
  siguiente.classList.add("activa");
  actual.classList.remove("activa");
}

botonCarta.addEventListener("click", async () => {
  clearTimeout(timerTituloVideo);
  botonCarta.disabled = true;
  pantallaVideo.classList.add("retrayendo");
  await retrocederPersonaje();
  avanzarPantalla(pantallaVideo, pantallaCarta);
});

$("botonGirasol").addEventListener("click", () => {
  avanzarPantalla(pantallaCarta, pantallaFlor);
});