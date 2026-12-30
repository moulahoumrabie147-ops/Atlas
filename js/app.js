{
const D = window.ATLAS;
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' DT';
const byId = id => D.products.find(p => p.id === +id);
const catOf = id => D.categories.find(c => c.id === id);

/* ---------- Stockage local (panier, commandes, gouvernorat) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('atlas.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('atlas.' + k, JSON.stringify(v)); } catch {} }
};
let cart = store.get('cart', []); // [{id, qty}]
const saveCart = () => { store.set('cart', cart); $('#cartCount').textContent = cart.reduce((a, l) => a + l.qty, 0); };
const addToCart = (id, qty = 1) => {
  const p = byId(id); const l = cart.find(l => l.id === p.id);
  if (l) l.qty = Math.min(l.qty + qty, p.stock); else cart.push({ id: p.id, qty: Math.min(qty, p.stock) });
  saveCart(); toast('Ajouté au panier : ' + p.name);
};
const totals = () => {
  const sub = cart.reduce((a, l) => a + byId(l.id).price * l.qty, 0);
  const ship = sub === 0 || sub >= D.delivery.freeFrom ? 0 : D.delivery.fee;
  return { sub, ship, total: sub + ship };
};

let tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- Illustrations ---------- */
const ICONS = {
  phone: '<rect x="20" y="6" width="24" height="52" rx="5"/><path d="M29 51h6"/>',
  laptop: '<rect x="12" y="14" width="40" height="27" rx="3"/><path d="M6 48h52l-4-7H10z"/>',
  pot: '<path d="M12 26h40v18a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z"/><path d="M8 26h48M26 18c0-4 12-4 12 0v8H26z"/>',
  shirt: '<path d="M22 10 8 18l6 10 6-4v30h24V24l6 4 6-10-14-8c-2 4-6 6-10 6s-8-2-10-6z"/>',
  bottle: '<path d="M26 6h12v8l4 6v34a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V20l4-6z"/><path d="M22 32h20"/>',
  olive: '<path d="M10 54C24 40 38 28 54 10"/><ellipse cx="22" cy="34" rx="5" ry="8" transform="rotate(-40 22 34)"/><ellipse cx="38" cy="22" rx="5" ry="8" transform="rotate(-40 38 22)"/><ellipse cx="40" cy="40" rx="4" ry="7" transform="rotate(50 40 40)"/>',
  vase: '<path d="M24 6h16M26 6c0 6-12 10-12 24 0 14 8 26 18 26s18-12 18-26C50 16 38 12 38 6"/><path d="M17 30h30"/>',
  ball: '<circle cx="32" cy="32" r="24"/><path d="m32 20 10 7-4 12H26l-4-12zM32 8v12M42 27l13-4M38 39l8 11M26 39l-8 11M22 27 9 23"/>',
  book: '<path d="M32 14C26 9 16 8 8 10v40c8-2 18-1 24 4 6-5 16-6 24-4V10c-8-2-18-1-24 4zM32 14v40"/>'
};
const pic = (p, extra = '') => {
  const c = catOf(p.cat);
  const off = p.old ? `<span class="off">-${Math.round((1 - p.price / p.old) * 100)} %</span>` : '';
  return `<div class="pic" style="--h:${p.hue ?? c.hue}" ${extra}>${off}<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c.icon]}</svg></div>`;
};
const stars = (r, n) => `<div class="stars" aria-label="${r} sur 5">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}<span>${r.toFixed(1)} (${n})</span></div>`;
const priceHtml = p => `<div class="price">${dt(p.price)}${p.old ? `<span class="old">${dt(p.old)}</span>` : ''}</div>`;
const card = p => `<article class="card">
  <a href="#p-${p.id}">${pic(p)}<div class="body"><h3>${esc(p.name)}</h3>${stars(p.rating, p.reviews)}${priceHtml(p)}<div class="ship">${p.price >= D.delivery.freeFrom ? 'Livraison gratuite' : 'Livraison ' + dt(D.delivery.fee)}</div></div></a>
  <button class="btn red add" data-add="${p.id}">Ajouter au panier</button></article>`;

const HERO = `<svg viewBox="0 0 420 320" role="img" aria-label="Une porte bleue de Sidi Bou Saïd ouverte sur des colis Atlas">
  <circle cx="340" cy="70" r="44" fill="#ffc533"/>
  <path d="M70 320V140a110 110 0 0 1 220 0v180z" fill="#fff"/>
  <path d="M95 320V145a85 85 0 0 1 170 0v175z" fill="#0a4a70"/>
  <path d="M110 320V150a70 70 0 0 1 140 0v170z" fill="#1680c2"/>
  <path d="M180 80v240" stroke="#0a4a70" stroke-width="6"/>
  <g fill="#e9f3fa">${[120, 160, 200, 240, 280].map(y => [135, 155, 205, 225].map(x => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')).join('')}</g>
  <path d="M150 110a30 30 0 0 1 60 0" fill="none" stroke="#e9f3fa" stroke-width="5"/>
  <circle cx="168" cy="215" r="6" fill="#ffc533"/><circle cx="192" cy="215" r="6" fill="#ffc533"/>
  <g transform="translate(270 220)"><rect width="110" height="80" rx="6" fill="#d9a55a"/><path d="M0 26h110M55 0v80" stroke="#a8742f" stroke-width="5"/><rect x="66" y="40" width="34" height="24" rx="3" fill="#e70013"/></g>
  <g transform="translate(300 170)"><rect width="70" height="52" rx="5" fill="#e8bd78"/><path d="M35 0v52" stroke="#a8742f" stroke-width="4"/></g>
  <path d="M20 320h390" stroke="#fff" stroke-width="4" opacity=".4"/>
</svg>`;

/* ---------- Vues ---------- */
const promos = () => D.products.filter(p => p.old).sort((a, b) => (1 - a.price / a.old) > (1 - b.price / b.old) ? -1 : 1);

function home() {
  const best = [...D.products].sort((a, b) => b.reviews - a.reviews).slice(0, 8);
  const terroir = D.products.filter(p => p.cat === 'terroir' || p.cat === 'artisanat').slice(0, 8);
  return `<section class="hero"><div class="wrap">
    <div><h1>Tout le pays dans un seul panier</h1>
      <p>Électronique, maison, mode et produits du terroir, vendus par des boutiques de Tunis à Tataouine. Livré chez vous en 24 à 72 h, payé à la livraison.</p>
      <div class="cta"><a class="btn" href="#promos">Voir les promotions</a><a class="btn ghost" href="#vendre">Vendre sur Atlas</a></div></div>
    ${HERO}</div></section>
  <section class="perks"><div class="wrap">
    <div><b>24 gouvernorats</b><span>Livraison partout en Tunisie</span></div>
    <div><b>Paiement à la livraison</b><span>Vous payez en recevant le colis</span></div>
    <div><b>Livraison offerte</b><span>Dès ${D.delivery.freeFrom} DT d'achat</span></div>
    <div><b>Retour sous 7 jours</b><span>Simple et sans frais</span></div>
  </div></section>
  <section class="sec wrap"><div class="head"><h2>Acheter par catégorie</h2></div>
    <div class="tiles">${D.categories.map(c => `<a class="tile" href="#c-${c.id}"><div class="pic" style="--h:${c.hue}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c.icon]}</svg></div>${esc(c.name)}</a>`).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>Les meilleures promotions</h2><a href="#promos">Tout voir</a></div>
    <div class="grid">${promos().slice(0, 8).map(card).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>Les plus vendus</h2></div>
    <div class="grid">${best.map(card).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>Fait en Tunisie</h2><a href="#c-terroir">Terroir et artisanat</a></div>
    <div class="grid">${terroir.map(card).join('')}</div></section>`;
}

const filt = { sort: 'pert', max: '', promo: false };
function listing(title, items, crumbs = '') {
  let list = items.filter(p => (!filt.max || p.price <= +filt.max) && (!filt.promo || p.old));
  const s = { asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, note: (a, b) => b.rating - a.rating, pert: () => 0 }[filt.sort];
  list = [...list].sort(s);
  return `<div class="wrap">${crumbs}<div class="sec"><h1>${title}</h1>
    <div class="listing">
      <aside class="filters" aria-label="Filtres">
        <label>Trier par<select id="fSort">${[['pert', 'Pertinence'], ['asc', 'Prix croissant'], ['desc', 'Prix décroissant'], ['note', 'Mieux notés']].map(([v, t]) => `<option value="${v}" ${filt.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Prix maximum (DT)<input id="fMax" type="number" min="0" inputmode="numeric" placeholder="Sans limite" value="${esc(filt.max)}"></label>
        <label class="chk"><input id="fPromo" type="checkbox" ${filt.promo ? 'checked' : ''}> En promotion</label>
      </aside>
      <div><p class="count">${list.length} produit${list.length > 1 ? 's' : ''}</p>
      ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty"><h2>Aucun produit trouvé</h2><p>Essayez un autre mot ou retirez des filtres.</p><a class="btn red" href="#accueil">Retour à l'accueil</a></div>`}</div>
    </div></div></div>`;
}

let query = { q: '', cat: '' };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function search() {
  const words = norm(query.q).split(/\s+/).filter(Boolean);
  const items = D.products.filter(p => {
    if (query.cat && p.cat !== query.cat) return false;
    const hay = norm([p.name, p.desc, catOf(p.cat).name, D.sellers[p.seller].name, D.sellers[p.seller].city].join(' '));
    return words.every(w => hay.includes(w));
  });
  return listing(query.q ? `Résultats pour « ${esc(query.q)} »` : 'Tous les produits', items);
}

const delay = g => !g ? '' : D.grandTunis.includes(g) ? 'demain' : 'sous 48 à 72 h';
function product(id) {
  const p = byId(id); if (!p) return notFound();
  const c = catOf(p.cat), s = D.sellers[p.seller], g = store.get('gouv', '');
  const similar = D.products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  return `<div class="wrap"><p class="crumbs"><a href="#accueil">Accueil</a> › <a href="#c-${c.id}">${esc(c.name)}</a></p>
  <div class="pdp">
    ${pic(p)}
    <div><h1>${esc(p.name)}</h1>${stars(p.rating, p.reviews)}
      ${priceHtml(p)}${p.old ? `<p class="ship">Vous économisez ${dt(p.old - p.price)}</p>` : ''}
      <p>${esc(p.desc)}</p><h3>Caractéristiques</h3><ul>${p.specs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="buybox">
      <div class="price">${dt(p.price)}</div>
      <label>Livrer à <select id="gouv"><option value="">Choisir le gouvernorat</option>${D.gouvernorats.map(x => `<option ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <p id="eta" class="ship">${g ? `Livraison ${delay(g)} à ${esc(g)}` : 'Choisissez votre gouvernorat pour voir le délai'}</p>
      <p class="${p.stock < 10 ? 'low' : 'instock'}">${p.stock < 10 ? `Plus que ${p.stock} en stock` : 'En stock'}</p>
      <label>Quantité <select id="qty">${Array.from({ length: Math.min(p.stock, 10) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
      <button class="btn red" data-add-qty="${p.id}">Ajouter au panier</button>
      <button class="btn" data-buy="${p.id}">Acheter maintenant</button>
      <p class="seller">Vendu par <b>${esc(s.name)}</b> (${esc(s.city)}), note vendeur ${s.rating}/5. Paiement à la livraison, retour sous 7 jours.</p>
    </div>
  </div>
  ${similar.length ? `<section class="sec"><div class="head"><h2>Dans la même catégorie</h2></div><div class="grid">${similar.map(card).join('')}</div></section>` : ''}</div>`;
}

function freeBox(sub) {
  if (sub >= D.delivery.freeFrom) return `<div class="free">La livraison est offerte pour cette commande.</div>`;
  return `<div class="free">Plus que <b>${dt(D.delivery.freeFrom - sub)}</b> pour la livraison gratuite.<div class="bar-free"><i style="width:${Math.min(100, sub / D.delivery.freeFrom * 100)}%"></i></div></div>`;
}
function summary(btn) {
  const t = totals();
  return `<aside class="panel sum"><h2>Récapitulatif</h2>
    <p><span>Sous-total</span><span>${dt(t.sub)}</span></p>
    <p><span>Livraison</span><span>${t.ship ? dt(t.ship) : 'Gratuite'}</span></p>
    <p class="tot"><span>Total</span><span>${dt(t.total)}</span></p>${freeBox(t.sub)}${btn}</aside>`;
}

function cartView() {
  if (!cart.length) return `<div class="wrap"><div class="sec"><div class="empty"><h1>Votre panier est vide</h1><p>Parcourez les catégories et ajoutez vos coups de cœur.</p><a class="btn red" href="#accueil">Commencer mes achats</a></div></div></div>`;
  return `<div class="wrap cart"><section class="panel"><h1>Panier</h1>${cart.map(l => {
    const p = byId(l.id);
    return `<div class="line">${pic(p)}<div><a href="#p-${p.id}">${esc(p.name)}</a><div class="seller">Vendu par ${esc(D.sellers[p.seller].name)}</div>
      <div class="qty"><button data-dec="${p.id}" aria-label="Retirer un">−</button><output>${l.qty}</output><button data-inc="${p.id}" aria-label="Ajouter un">+</button><button class="rm" data-rm="${p.id}">Supprimer</button></div></div>
      <b>${dt(p.price * l.qty)}</b></div>`;
  }).join('')}</section>${summary('<a class="btn red" href="#commande">Passer la commande</a>')}</div>`;
}

function checkout() {
  if (!cart.length) { location.hash = 'panier'; return ''; }
  const g = store.get('gouv', ''), me = store.get('client', {});
  return `<div class="wrap cart"><section class="panel"><h1>Livraison et paiement</h1>
    <form class="checkout" id="coForm" novalidate>
      <label>Prénom et nom<input id="coName" autocomplete="name" required value="${esc(me.name || '')}"></label>
      <label>Téléphone<input id="coPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="ex. 22 123 456" required value="${esc(me.phone || '')}"></label>
      <label>Gouvernorat<select id="coGouv" required><option value="">Choisir</option>${D.gouvernorats.map(x => `<option ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Ville / délégation<input id="coCity" autocomplete="address-level2" required value="${esc(me.city || '')}"></label>
      <label class="full">Adresse<textarea id="coAddr" autocomplete="street-address" required placeholder="Rue, numéro, immeuble, repère">${esc(me.addr || '')}</textarea></label>
      <fieldset class="full pay" style="border:0;padding:0;margin:0"><legend><b>Paiement</b></legend>
        <label><input type="radio" name="pay" id="payCod" value="cod" checked> Paiement à la livraison (espèces)</label>
        <label class="soon"><input type="radio" name="pay" id="payCard" value="card" disabled> Carte bancaire ou e-dinar (bientôt disponible)</label>
      </fieldset>
      <p class="err full" id="coErr"></p>
      <button class="btn red full" type="submit">Confirmer la commande (${dt(totals().total)})</button>
    </form></section>${summary('<a href="#panier">Modifier le panier</a>')}</div>`;
}

function thanks() {
  const o = store.get('orders', [])[0];
  if (!o) return notFound();
  return `<div class="wrap"><div class="sec panel done"><div class="ok"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></div>
    <h1>Merci, ${esc(o.name.split(' ')[0])} !</h1><p>Votre commande <b>${esc(o.ref)}</b> de <b>${dt(o.total)}</b> est enregistrée.<br>Livraison ${delay(o.gouv)} à ${esc(o.city)}, ${esc(o.gouv)}. Vous paierez en espèces à la réception.</p>
    <p class="seller">Version de démonstration : aucune commande n'est réellement transmise à un vendeur.</p>
    <div class="cta" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn red" href="#commandes">Voir mes commandes</a><a class="btn ghost" href="#accueil">Continuer mes achats</a></div></div></div>`;
}

function orders() {
  const list = store.get('orders', []);
  return `<div class="wrap"><div class="sec"><h1>Mes commandes</h1><div class="panel orders">${list.length ? list.map(o => `<div class="o"><div><b>${esc(o.ref)}</b> · ${esc(o.date)}<div class="seller">${o.items.map(i => `${i.qty} × ${esc(byId(i.id)?.name || 'Produit')}`).join(', ')}</div></div><div><span class="tag">En préparation</span> <b>${dt(o.total)}</b></div></div>`).join('') : '<p>Aucune commande pour le moment.</p><a class="btn red" href="#accueil">Commencer mes achats</a>'}</div></div></div>`;
}

function sell() {
  return `<section class="sellhero"><div class="wrap"><h1>Vendez partout en Tunisie</h1><p>Ouvrez votre boutique sur Atlas : nous apportons les clients, la livraison dans les 24 gouvernorats et l'encaissement à la livraison.</p></div></section>
  <div class="wrap"><div class="steps">
    <div><b>Inscrivez votre boutique</b>Matricule fiscal ou patente, RIB et quelques photos de vos produits.</div>
    <div><b>Publiez vos produits</b>Fixez vos prix en dinars et gérez votre stock depuis votre espace vendeur.</div>
    <div><b>Recevez vos paiements</b>Atlas collecte à la livraison et vous verse le montant, moins la commission.</div>
  </div>
  <section class="panel" style="margin-bottom:32px"><h2>Demande d'ouverture de boutique</h2>
    <form class="sellform" id="sellForm" novalidate>
      <label>Nom de la boutique<input id="sName" required></label>
      <label>Téléphone<input id="sPhone" type="tel" inputmode="tel" required></label>
      <label>Gouvernorat<select id="sGouv" required><option value="">Choisir</option>${D.gouvernorats.map(x => `<option>${x}</option>`).join('')}</select></label>
      <label>Catégorie principale<select id="sCat">${D.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label class="full">Présentez vos produits<textarea id="sAbout"></textarea></label>
      <p class="err full" id="sErr"></p>
      <button class="btn red full" type="submit">Envoyer ma demande</button>
    </form></section></div>`;
}

function help() {
  return `<div class="wrap"><div class="sec"><h1>Aide</h1><div class="panel">
    <h2>Livraison</h2><p>Grand Tunis (Tunis, Ariana, Ben Arous, La Manouba) : livraison le lendemain. Autres gouvernorats : 48 à 72 h. Frais : ${D.delivery.fee} DT, offerts dès ${D.delivery.freeFrom} DT d'achat.</p>
    <h2>Paiement</h2><p>Paiement en espèces à la livraison. Le paiement par carte bancaire et e-dinar arrive bientôt.</p>
    <h2>Retours</h2><p>Vous disposez de 7 jours après réception pour retourner un produit non utilisé dans son emballage d'origine.</p>
  </div></div></div>`;
}

const notFound = () => `<div class="wrap"><div class="sec empty"><h1>Page introuvable</h1><a class="btn red" href="#accueil">Retour à l'accueil</a></div></div>`;

/* ---------- Routeur ---------- */
let current = '';
function render() {
  const h = location.hash.slice(1) || 'accueil';
  let html;
  if (h === 'accueil') html = home();
  else if (h.startsWith('c-')) { const c = catOf(h.slice(2)); html = c ? listing(esc(c.name), D.products.filter(p => p.cat === c.id), `<p class="crumbs"><a href="#accueil">Accueil</a> › ${esc(c.name)}</p>`) : notFound(); }
  else if (h.startsWith('p-')) html = product(h.slice(2));
  else html = ({ recherche: search, promos: () => listing('Promotions', promos()), panier: cartView, commande: checkout, merci: thanks, commandes: orders, vendre: sell, aide: help }[h] || notFound)();
  if (!html) return;
  view.innerHTML = html;
  document.querySelectorAll('#catNav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h));
  if (current !== h) { window.scrollTo(0, 0); current = h; }
}
const rerender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

/* ---------- Événements ---------- */
$('#catNav').innerHTML = D.categories.map(c => `<a href="#c-${c.id}">${esc(c.name)}</a>`).join('');
$('#searchCat').innerHTML += D.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
$('#searchForm').addEventListener('submit', e => {
  e.preventDefault();
  query = { q: $('#searchInput').value.trim(), cat: $('#searchCat').value };
  if (location.hash === '#recherche') rerender(); else location.hash = 'recherche';
});

view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.add) addToCart(d.add);
  if (d.addQty) addToCart(d.addQty, +$('#qty').value);
  if (d.buy) { addToCart(d.buy, +$('#qty').value); location.hash = 'commande'; }
  const l = cart.find(l => l.id === +(d.inc || d.dec || d.rm));
  if (l) {
    if (d.inc) l.qty = Math.min(l.qty + 1, byId(l.id).stock);
    if (d.dec) l.qty--;
    if (d.rm || l.qty < 1) cart = cart.filter(x => x !== l);
    saveCart(); rerender();
  }
});

view.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'gouv') { store.set('gouv', t.value); $('#eta').textContent = t.value ? `Livraison ${delay(t.value)} à ${t.value}` : 'Choisissez votre gouvernorat pour voir le délai'; }
  if (t.id === 'fSort') { filt.sort = t.value; rerender(); }
  if (t.id === 'fPromo') { filt.promo = t.checked; rerender(); }
  if (t.id === 'fMax') { filt.max = t.value; rerender(); }
});

const phoneOk = v => /^(\+?216)?[2-9]\d{7}$/.test(v.replace(/[\s.-]/g, ''));
view.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'coForm') {
    const v = id => $('#' + id).value.trim();
    const c = { name: v('coName'), phone: v('coPhone'), gouv: v('coGouv'), city: v('coCity'), addr: v('coAddr') };
    const err = !c.name ? 'Indiquez votre nom.' : !phoneOk(c.phone) ? 'Indiquez un numéro tunisien à 8 chiffres.' : !c.gouv ? 'Choisissez votre gouvernorat.' : !c.city ? 'Indiquez votre ville.' : !c.addr ? 'Indiquez votre adresse.' : '';
    $('#coErr').textContent = err; if (err) return;
    const now = new Date();
    const o = { ...c, ref: 'AT-' + now.getFullYear() + '-' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'), date: now.toLocaleDateString('fr-FR'), items: cart.map(l => ({ ...l })), total: totals().total };
    store.set('orders', [o, ...store.get('orders', [])]);
    store.set('client', { name: c.name, phone: c.phone, city: c.city, addr: c.addr }); store.set('gouv', c.gouv);
    cart = []; saveCart(); location.hash = 'merci';
  }
  if (e.target.id === 'sellForm') {
    const ok = $('#sName').value.trim() && phoneOk($('#sPhone').value) && $('#sGouv').value;
    $('#sErr').textContent = ok ? '' : 'Remplissez le nom, un téléphone valide et le gouvernorat.';
    if (!ok) return;
    store.set('sellerRequest', { name: $('#sName').value.trim(), gouv: $('#sGouv').value, cat: $('#sCat').value });
    e.target.outerHTML = '<p class="free">Demande enregistrée sur cet appareil. Dans cette version de démonstration, elle n\'est pas encore envoyée à l\'équipe Atlas.</p>';
  }
});

addEventListener('hashchange', render);
saveCart();
render();
}
