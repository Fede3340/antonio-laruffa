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
let waiting = false;

// La foto del progetto successivo si carica mentre si guarda quella di adesso; se non arriva, il giro la salta.
function preload(p) {
  const img = new Image();
  img.alt = '';
  img.sizes = p.sizes;
  img.srcset = p.srcset;
  img.style.objectPosition = p.pos;
  return { img, decoded: img.decode().then(() => true, () => false) };
}

// Se la foto successiva tarda, il giro la aspetta senza ripartire; e se intanto il puntatore o la tastiera sono andati
// sul nome, non cambia progetto finché non se ne vanno.
async function change() {
  waiting = true;
  const { img, decoded } = ready;
  const arrived = await decoded;
  waiting = false;
  if (paused()) return;
  current = (current + 1) % plates.length;
  ready = preload(plates[(current + 1) % plates.length]);
  if (arrived) show(plates[current], img);
  schedule();
}

function show(p, img) {
  const old = [...image.querySelectorAll('img')];
  image.append(img);
  setTimeout(() => old.forEach(o => o.remove()), FADE);
  title.classList.add('out');
  setTimeout(() => {
    link.href = image.href = p.href;
    title.querySelector('.plate-name').textContent = p.name;
    title.querySelector('.plate-meta').textContent = p.meta;
    title.classList.remove('out');
  }, FADE / 2);
}

// Il giro aspetta finché il puntatore sta sul nome del progetto o il nome ha il fuoco dalla tastiera: chi sta per aprire
// un progetto non se lo vede cambiare sotto la mano.
let pointing = false;
const point = on => () => {
  pointing = on;
  schedule();
};

const paused = () => document.hidden || pointing || link.matches(':focus-visible');

function schedule() {
  clearTimeout(timer);
  if (!waiting && !paused()) timer = setTimeout(change, HOLD);
}

// Il giro parte quando la prima foto è arrivata, così la successiva non le toglie la rete.
if (plates.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('load', () => {
    ready = preload(plates[1]);
    document.addEventListener('visibilitychange', schedule);
    link.addEventListener('mouseenter', point(true));
    link.addEventListener('mouseleave', point(false));
    link.addEventListener('focus', schedule);
    link.addEventListener('blur', schedule);
    schedule();
  });
}
