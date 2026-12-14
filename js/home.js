const stage = document.querySelector('.stage');
const slides = [...stage.querySelectorAll('img')];
const caption = document.querySelector('.caption');
const link = caption.querySelector('a');
const pause = document.querySelector('.pause');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOLD = 5000;
let current = 0;
let timer = 0;
let playing = !still;

const load = img => {
  if (img.dataset.srcset) {
    img.srcset = img.dataset.srcset;
    delete img.dataset.srcset;
  }
};

const show = async next => {
  const img = slides[next];
  load(img);
  await img.decode().catch(() => {});
  slides[current].classList.remove('on');
  img.classList.add('on');
  current = next;
  load(slides[(next + 1) % slides.length]);
  caption.classList.add('out');
  setTimeout(() => {
    stage.href = link.href = img.dataset.href;
    link.querySelector('.name').textContent = img.dataset.name;
    link.querySelector('.meta').textContent = img.dataset.meta;
    caption.classList.remove('out');
  }, still ? 0 : 350);
};

const schedule = () => {
  clearTimeout(timer);
  if (playing && !document.hidden) {
    timer = setTimeout(() => show((current + 1) % slides.length).then(schedule), HOLD);
  }
};

pause.addEventListener('click', () => {
  playing = !playing;
  pause.textContent = playing ? 'Pausa' : 'Riprendi';
  schedule();
});
document.addEventListener('visibilitychange', schedule);
if (!playing) pause.textContent = 'Riprendi';
schedule();
