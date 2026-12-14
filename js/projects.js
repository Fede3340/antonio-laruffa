const grid = document.querySelector('.grid');
const list = document.querySelector('.list');
const views = document.querySelectorAll('[data-view]');
const cats = document.querySelectorAll('button[data-cat]');
const items = document.querySelectorAll('.grid li, .list li');
const known = [...cats].map(b => b.dataset.cat);
const params = new URLSearchParams(location.search);
let view = params.get('vista') === 'elenco' ? 'elenco' : 'icone';
let cat = known.includes(params.get('tipo')) ? params.get('tipo') : '';

const apply = () => {
  grid.hidden = view === 'elenco';
  list.hidden = view !== 'elenco';
  views.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  cats.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
  items.forEach(li => { li.hidden = Boolean(cat) && li.dataset.cat !== cat; });
  const query = new URLSearchParams();
  if (view === 'elenco') query.set('vista', 'elenco');
  if (cat) query.set('tipo', cat);
  history.replaceState(null, '', query.size ? `?${query}` : location.pathname);
};

views.forEach(b => b.addEventListener('click', () => { view = b.dataset.view; apply(); }));
cats.forEach(b => b.addEventListener('click', () => { cat = b.dataset.cat; apply(); }));
apply();
