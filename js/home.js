// Il giro della prima pagina: ogni progetto resta 8 secondi, poi parte il successivo.
// L'opera, il segno pieno e il nome entrano con le animazioni di site.css; qui si disegnano i tratti del segno.
// Nella seconda versione (/versione-2/) il segno non c'è.
const plates = JSON.parse(document.getElementById('giro').textContent);
const image = document.querySelector('.plate-image');
const sign = document.querySelector('.plate-sign');
const title = document.querySelector('.plate-title');
const link = title.querySelector('a');
const pause = document.querySelector('.pause');
const sizes = image.querySelector('img').sizes;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG = 'http://www.w3.org/2000/svg';
const HOLD = 8000;
const PEN = 1700; // l'ultimo tratto finisce qui
const STROKE = 700;
let current = 0;
let timer = 0;
let playing = Boolean(pause) && !still;
let ready = null;

// I tratti partono scaglionati perché l'ultimo finisca a 1700 ms; da 2200 a 2700 ms spariscono e resta il segno pieno.
function draw(svg, paths, elapsed) {
  if (still || elapsed > PEN + 1000) return;
  const step = paths.length > 1 ? (PEN - STROKE) / (paths.length - 1) : 0;
  paths.forEach((item, k) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', item.d);
    if (item.m) path.setAttribute('transform', `matrix(${item.m.join(' ')})`);
    svg.append(path);
    const length = path.getTotalLength();
    // 1,4 px sullo schermo a ogni scala, con la lunghezza del tratteggio misurata nelle unità del tracciato.
    const ctm = path.getScreenCTM();
    path.style.strokeWidth = 1.4 / (ctm ? Math.hypot(ctm.a, ctm.b) : 1);
    path.style.strokeDasharray = length;
    const moves = [
      path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: STROKE, delay: k * step, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' }),
      path.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: PEN + 500, fill: 'forwards' }),
    ];
    moves.forEach(move => { move.currentTime = elapsed; });
  });
}

function signDrawing(s) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', s.box.join(' '));
  svg.setAttribute('preserveAspectRatio', 'xMinYMax meet');
  const fill = document.createElementNS(SVG, 'image');
  fill.setAttribute('href', s.src);
  fill.setAttribute('width', s.w);
  fill.setAttribute('height', s.h);
  svg.append(fill);
  return svg;
}

// L'opera del progetto successivo si carica mentre si guarda quello di adesso.
function preload(p) {
  const img = new Image();
  img.alt = '';
  img.sizes = sizes;
  img.srcset = p.srcset;
  img.style.objectPosition = p.pos;
  if (sign) new Image().src = p.sign.src;
  return { img, decoded: img.decode().catch(() => {}) };
}

async function change() {
  current = (current + 1) % plates.length;
  const p = plates[current];
  const { img, decoded } = ready;
  await decoded;
  ready = preload(plates[(current + 1) % plates.length]);
  // L'opera nuova entra sopra la vecchia, coperta, e la vecchia si toglie a svelamento finito.
  const old = [...image.querySelectorAll('img')];
  image.append(img);
  setTimeout(() => old.forEach(o => o.remove()), still ? 0 : 2600);
  image.href = p.href;
  if (sign) {
    sign.href = p.href;
    const svg = signDrawing(p.sign);
    sign.replaceChildren(svg);
    draw(svg, p.sign.paths, 0);
  }
  title.classList.add('out');
  setTimeout(() => {
    link.href = p.href;
    title.querySelector('.plate-name').textContent = p.name;
    title.querySelector('.plate-meta').textContent = p.meta;
    title.classList.remove('out');
  }, still ? 0 : PEN);
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (playing && !document.hidden) timer = setTimeout(change, HOLD);
}

// Il primo segno si disegna al passo dell'animazione già partita col caricamento della pagina.
if (sign) draw(sign.querySelector('svg'), plates[0].sign.paths, sign.querySelector('image').getAnimations()[0]?.currentTime ?? 0);

if (pause) {
  ready = preload(plates[1]);
  const label = () => { pause.textContent = playing ? 'Pausa' : 'Riprendi'; };
  label();
  pause.hidden = false;
  pause.addEventListener('click', () => {
    playing = !playing;
    label();
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  schedule();
}
