// Prova della seconda versione: ogni progetto è una tavola. Il segno di Antonio si disegna sul foglio bianco,
// si apre sull'opera come una finestra e resta piccolo nel cartiglio, dove Traccia mette il numero.
const plates = JSON.parse(document.getElementById('giro').textContent);
const sheet = document.querySelector('.plate-image');
const big = document.querySelector('.plate-sign');
const title = document.querySelector('.plate-title');
const link = title.querySelector('a');
const mark = title.querySelector('.plate-mark');
const pause = document.querySelector('.pause');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVG = 'http://www.w3.org/2000/svg';
const FADE = 500, PEN = 1700, STROKE = 700, OPEN = 2400, OPEN_FOR = 1300, STAY = 4500, CROSS = 1000;
let current = Number(new URLSearchParams(location.search).get('p')) || 0;
let timer = 0;
let playing = !still;

function svgOf(s) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', s.box.join(' '));
  const fill = document.createElementNS(SVG, 'image');
  fill.setAttribute('href', s.src);
  fill.setAttribute('width', s.w);
  fill.setAttribute('height', s.h);
  svg.append(fill);
  return svg;
}

// I tratti partono scaglionati e l'ultimo finisce a PEN; poi compare il segno pieno e i tratti spariscono.
function draw(svg, paths, start) {
  const step = paths.length > 1 ? (PEN - STROKE) / (paths.length - 1) : 0;
  paths.forEach((item, k) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', item.d);
    svg.append(path);
    const length = path.getTotalLength();
    const ctm = path.getScreenCTM();
    path.style.strokeWidth = 1.4 / (ctm ? Math.hypot(ctm.a, ctm.b) : 1);
    path.style.strokeDasharray = length;
    path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: STROKE, delay: start + k * step, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
    path.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: start + PEN + 500, fill: 'forwards' });
  });
  svg.querySelector('image').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: start + PEN - 150, fill: 'both' });
}

// Il riquadro del segno disegnato, misurato dentro l'opera: la finestra parte da lì.
function frame(s) {
  const a = sheet.getBoundingClientRect(), b = big.getBoundingClientRect();
  const k = Math.min(b.width / s.box[2], b.height / s.box[3]);
  const w = s.box[2] * k, h = s.box[3] * k;
  const top = b.top - a.top + (b.height - h) / 2, left = b.left - a.left + (b.width - w) / 2;
  return `inset(${top}px ${a.width - left - w}px ${a.height - top - h}px ${left}px)`;
}

function label(p) {
  link.href = p.href;
  title.querySelector('.plate-name').textContent = p.name;
  title.querySelector('.plate-meta').textContent = p.meta;
  mark.replaceChildren(...(p.sign ? [svgOf(p.sign)] : []));
}

function show(p, first) {
  const img = new Image();
  img.alt = '';
  img.sizes = '100vw';
  img.srcset = p.srcset;
  img.style.objectPosition = p.pos;
  window.pronto = img.decode().catch(() => {});
  const old = [...sheet.querySelectorAll('img')];
  sheet.href = p.href;
  sheet.append(img);
  const drawn = p.sign && !still;
  // Col segno il foglio torna bianco prima del disegno; senza segno l'opera nuova si posa sulla vecchia.
  const start = drawn && !first ? FADE : 0;
  if (drawn) old.forEach(o => o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, fill: 'forwards' }));
  else if (!first && !still) img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CROSS, fill: 'both' });
  setTimeout(() => old.forEach(o => o.remove()), drawn ? FADE : still ? 0 : CROSS);
  if (first) label(p);
  else {
    title.classList.add('out');
    setTimeout(() => { label(p); title.classList.remove('out'); }, still ? 0 : drawn ? FADE : CROSS / 2);
  }
  if (drawn) {
    const svg = svgOf(p.sign);
    big.replaceChildren(svg);
    draw(svg, p.sign.paths, start);
    img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: start + OPEN, fill: 'both' });
    img.animate([{ clipPath: frame(p.sign) }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: OPEN_FOR, delay: start + OPEN, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'both' });
    svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: start + OPEN + 150, fill: 'forwards' });
    if (first) mark.firstChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: start + OPEN + OPEN_FOR - 300, fill: 'both' });
  } else big.replaceChildren();
  schedule(drawn ? start + OPEN + OPEN_FOR + STAY : CROSS + STAY);
}

function schedule(wait) {
  clearTimeout(timer);
  if (playing && !document.hidden) timer = setTimeout(() => { current = (current + 1) % plates.length; show(plates[current], false); }, wait);
}

show(plates[current], true);
if (!still) {
  pause.hidden = false;
  pause.addEventListener('click', () => {
    playing = !playing;
    pause.textContent = playing ? 'Pausa' : 'Riprendi';
    schedule(STAY);
  });
}

