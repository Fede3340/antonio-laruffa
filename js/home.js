// Il giro della prima pagina: ogni progetto resta 5 secondi, poi la foto del successivo entra in dissolvenza sopra la
// vecchia (0,9 s, in site.css). Con il movimento ridotto nelle impostazioni del sistema il giro resta sul primo progetto.
const plates = JSON.parse(document.getElementById('giro').textContent);
const image = document.querySelector('.plate-image');
const title = document.querySelector('.plate-title');
const link = title.querySelector('a');
const HOLD = 5000;
const FADE = 900;
let current = 0;
let timer = 0;
let ready = null;

// Il colore delle scritte sulla foto. Per le scritte in alto e per quelle in basso si guarda la foto sotto il testo, al
// taglio che ha sullo schermo: se il bianco ha almeno 4,5 a 1 col punto più chiaro restano bianche, se l'inchiostro ce
// l'ha col punto più scuro vanno in inchiostro; se nessuno dei due regge, resta il bianco con la velatura (site.css).
const lin = Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const luminance = (r, g, b) => 0.2126 * lin[r] + 0.7152 * lin[g] + 0.0722 * lin[b];
const INK = luminance(0x21, 0x23, 0x26);
// La foto si legge a tre punti per pixel, più fitta di ogni schermo: a uno per pixel sfuggivano i dettagli scuri che lo
// schermo mostra (Open Grid a 1920 px: 4,6 a 1 per la tela, 3,7 sullo schermo).
const DENSITY = 3;
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// Le righe di testo, non i riquadri degli elementi: la riga legale è larga quanto la pagina, il suo testo no.
const lines = selector => [...document.querySelectorAll(selector)].flatMap(el => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return [...range.getClientRects()];
});

function zone(img, rects) {
  const box = image.getBoundingClientRect();
  const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
  const [x, y] = img.style.objectPosition.split(' ').map(parseFloat);
  const left = box.left + ((box.width - img.naturalWidth * scale) * x) / 100;
  const top = box.top + ((box.height - img.naturalHeight * scale) * y) / 100;
  let dark = 1;
  let light = 0;
  for (const r of rects) {
    canvas.width = Math.ceil(r.width * DENSITY);
    canvas.height = Math.ceil(r.height * DENSITY);
    if (!canvas.width || !canvas.height) continue;
    const s = scale * DENSITY;
    ctx.drawImage(img, (left - r.left) * DENSITY, (top - r.top) * DENSITY, img.naturalWidth * s, img.naturalHeight * s);
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 0; i < d.length; i += 4) {
      const l = luminance(d[i], d[i + 1], d[i + 2]);
      if (l < dark) dark = l;
      if (l > light) light = l;
    }
  }
  if (1.05 / (light + 0.05) >= 4.5) return 'bianco';
  if ((dark + 0.05) / (INK + 0.05) >= 4.5) return 'inchiostro';
  return 'velato';
}

function tone(img) {
  if (!img.naturalWidth) return;
  document.body.dataset.alto = zone(img, lines('.top a'));
  document.body.dataset.basso = zone(img, lines('.plate-title a, .home .legal, .bottom a'));
}

// La prima foto si misura appena arriva, e di nuovo quando il carattere o la grandezza della finestra spostano le
// scritte o il taglio della foto.
const first = image.querySelector('img');
first.addEventListener('load', () => tone(first));
if (first.complete) tone(first);
document.fonts.ready.then(() => tone(image.lastElementChild));
let resized = 0;
addEventListener('resize', () => {
  clearTimeout(resized);
  resized = setTimeout(() => tone(image.lastElementChild), 200);
});

// La foto del progetto successivo si carica mentre si guarda quella di adesso; se non arriva, il giro la salta.
function preload(p) {
  const img = new Image();
  img.alt = '';
  img.sizes = p.sizes;
  img.srcset = p.srcset;
  img.style.objectPosition = p.pos;
  return { img, decoded: img.decode().then(() => true, () => false) };
}

async function change() {
  current = (current + 1) % plates.length;
  const p = plates[current];
  const { img, decoded } = ready;
  const arrived = await decoded;
  ready = preload(plates[(current + 1) % plates.length]);
  if (arrived) show(p, img);
  schedule();
}

function show(p, img) {
  const old = [...image.querySelectorAll('img')];
  image.append(img);
  image.href = p.href;
  setTimeout(() => old.forEach(o => o.remove()), FADE);
  title.classList.add('out');
  setTimeout(() => {
    link.href = p.href;
    title.querySelector('.plate-name').textContent = p.name;
    title.querySelector('.plate-meta').textContent = p.meta;
    title.classList.remove('out');
    tone(img);
  }, FADE / 2);
}

function schedule() {
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(change, HOLD);
}

// Il giro parte quando la prima foto è arrivata, così la successiva non le toglie la rete.
if (plates.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('load', () => {
    ready = preload(plates[1]);
    document.addEventListener('visibilitychange', schedule);
    schedule();
  });
}
