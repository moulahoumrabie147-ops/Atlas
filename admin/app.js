{
const { db, $, esc, dt, day, GOUV, ST, stTag, err, toast, authView, authSubmit, setMode, bars } = window.Back;
const ICONS = window.ATLAS_ICONS;
const view = $('#view');
let session = null, profile = null, cats = [], shops = [], products = [], orders = [], users = [];

const SHOP_ST = { pending: 'En attente', approved: 'Validée', suspended: 'Suspendue' };
const ROLE = { client: 'Client', seller: 'Vendeur', admin: 'Administrateur' };
const shopTag = s => `<span class="tag st-${s === 'approved' ? 'delivered' : s === 'pending' ? 'preparing' : 'cancelled'}">${SHOP_ST[s]}</span>`;
const shopName = id => shops.find(s => s.id === id)?.name || 'Boutique supprimée';
const pic = p => {
  const c = cats.find(c => c.id === p.category_id);
  if (p.image_url) return `<div class="pic photo thumb"><img src="${esc(p.image_url)}" alt="" loading="lazy"></div>`;
  return `<div class="pic thumb" style="--h:${+p.hue || 210}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c?.icon] || ICONS.box}</svg></div>`;
};

/* ---------- Données ---------- */
async function loadAll() {
  const r = await Promise.all([
    db.from('categories').select('*').order('sort'),
    db.from('shops').select('*').order('created_at', { ascending: false }),
    db.from('products').select('id,shop_id,category_id,name_fr,name_ar,price,old_price,stock,hue,image_url,active,created_at').order('id', { ascending: false }),
    db.from('orders').select('*,order_items(id,shop_id,name,price,qty,status)').order('created_at', { ascending: false }).limit(1000),
    db.rpc('admin_users')
  ]);
  const bad = r.find(x => x.error); if (bad) throw bad.error;
  [cats, shops, products, orders, users] = r.map(x => x.data);
}

/* ---------- Vues ---------- */
function overview() {
  const live = orders.filter(o => o.status !== 'cancelled');
  const revenue = live.reduce((a, o) => a + +o.subtotal, 0);
  const today = new Date().toDateString();
  const todayN = orders.filter(o => new Date(o.created_at).toDateString() === today).length;
  const pending = shops.filter(s => s.status === 'pending');
  const toShip = orders.filter(o => o.status === 'new' || o.status === 'preparing').length;
  const byStatus = Object.entries(ST).map(([k, v]) => ({ k: v, v: orders.filter(o => o.status === k).length }));
  const gv = new Map(); live.forEach(o => gv.set(o.gouvernorat, (gv.get(o.gouvernorat) || 0) + +o.total));
  const byGouv = [...gv].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ k, v, label: dt(v) }));
  const sv = new Map(); live.forEach(o => o.order_items.filter(i => i.status !== 'cancelled').forEach(i => sv.set(i.shop_id, (sv.get(i.shop_id) || 0) + i.price * i.qty)));
  const byShop = [...sv].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ k: shopName(k), v, label: dt(v) }));
  // Ventes des 14 derniers jours.
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
  const perDay = days.map(d => ({ d, v: live.filter(o => new Date(o.created_at).toDateString() === d.toDateString()).reduce((a, o) => a + +o.total, 0) }));
  const maxDay = Math.max(1, ...perDay.map(x => x.v));
  return `<div class="wrap sec"><h1>Vue d'ensemble</h1>
    ${pending.length ? `<div class="notice"><b>${pending.length} boutique${pending.length > 1 ? 's' : ''} en attente de validation.</b> <a href="#vendeurs">Voir les demandes</a></div>` : ''}
    <div class="kpis">
      <div class="kpi"><span>Ventes (hors livraison)</span><b>${dt(revenue)}</b></div>
      <div class="kpi"><span>Commandes</span><b>${orders.length}</b></div>
      <div class="kpi ${toShip ? 'hot' : ''}"><span>À préparer ou expédier</span><b>${toShip}</b></div>
      <div class="kpi"><span>Commandes aujourd'hui</span><b>${todayN}</b></div>
      <div class="kpi"><span>Boutiques validées</span><b>${shops.filter(s => s.status === 'approved').length}</b></div>
      <div class="kpi"><span>Produits en ligne</span><b>${products.filter(p => p.active).length}</b></div>
      <div class="kpi"><span>Comptes</span><b>${users.length}</b></div>
    </div>
    <section class="panel" style="margin-bottom:20px"><h2>Ventes des 14 derniers jours</h2>
      <div class="days">${perDay.map(x => `<div title="${x.d.toLocaleDateString('fr-FR')} : ${dt(x.v)}"><i class="${x.v ? '' : 'zero'}" style="height:${Math.max(2, x.v / maxDay * 100)}%"></i><span>${x.d.getDate()}</span></div>`).join('')}</div></section>
    <div class="cols2">
      <section class="panel"><h2>Commandes par statut</h2>${bars(byStatus)}</section>
      <section class="panel"><h2>Ventes par gouvernorat</h2>${bars(byGouv)}</section>
      <section class="panel"><h2>Meilleures boutiques</h2>${bars(byShop)}</section>
      <section class="panel"><h2>Dernières commandes</h2>${orders.slice(0, 6).map(o => `<p style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 8px"><span><b>${esc(o.ref)}</b> · ${esc(o.gouvernorat)}</span><span>${stTag(o.status)} <b>${dt(o.total)}</b></span></p>`).join('') || '<p class="seller">Pas encore de commande.</p>'}</section>
    </div></div>`;
}

let sf = 'all';
function sellersView() {
  const order = { pending: 0, approved: 1, suspended: 2 };
  const list = shops.filter(s => sf === 'all' || s.status === sf).sort((a, b) => order[a.status] - order[b.status]);
  const owner = id => users.find(u => u.id === id);
  return `<div class="wrap sec"><h1>Vendeurs</h1>
    <div class="toolbar"><label>Statut <select id="sFilter" class="status"><option value="all">Toutes</option>${Object.entries(SHOP_ST).map(([k, v]) => `<option value="${k}" ${sf === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    ${list.map(s => { const u = owner(s.owner_id); const n = products.filter(p => p.shop_id === s.id).length;
      return `<article class="ord"><header><div><b>${esc(s.name)}</b>${s.is_demo ? ' <span class="seller">(démonstration)</span>' : ''}</div>${shopTag(s.status)}</header>
      <p class="who">${esc(s.gouvernorat)} · ${esc(cats.find(c => c.id === s.category_id)?.name_fr || 'Catégorie non précisée')} · ${n} produit${n > 1 ? 's' : ''} · demande du ${day(s.created_at)}</p>
      ${u ? `<p class="who">Responsable : ${esc(u.full_name || '')} · ${esc(u.email)} · ${esc(s.phone || u.phone || '')}</p>` : ''}
      ${s.about ? `<p>${esc(s.about)}</p>` : ''}
      <footer><span></span><div class="acts" style="display:flex;gap:8px;flex-wrap:wrap">
        ${s.status !== 'approved' ? `<button class="btn ok sm" data-shop="${s.id}" data-st="approved">Valider</button>` : ''}
        ${s.status !== 'suspended' ? `<button class="btn danger sm" data-shop="${s.id}" data-st="suspended">Suspendre</button>` : ''}
      </div></footer></article>`; }).join('') || '<div class="empty"><h2>Aucune boutique</h2></div>'}</div>`;
}

let of = 'all', oq = '';
function ordersView() {
  const q = oq.toLowerCase();
  const list = orders.filter(o => (of === 'all' || o.status === of) && (!q || [o.ref, o.name, o.phone, o.city, o.gouvernorat].join(' ').toLowerCase().includes(q)));
  return `<div class="wrap sec"><h1>Commandes</h1>
    <div class="toolbar"><input type="search" id="oSearch" placeholder="Référence, client, téléphone, ville" value="${esc(oq)}" aria-label="Rechercher une commande">
      <label>Statut <select id="oFilter" class="status"><option value="all">Toutes</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${of === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <button class="btn line sm" data-reload="1">Actualiser</button></div>
    <p class="count">${list.length} commande${list.length > 1 ? 's' : ''}</p>
    ${list.slice(0, 200).map(o => `<article class="ord"><header><div><b>${esc(o.ref)}</b> · ${day(o.created_at)} · ${new Date(o.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>${stTag(o.status)}</header>
      <p class="who">${esc(o.name)} · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · ${esc(o.address)}, ${esc(o.city)}, ${esc(o.gouvernorat)}${o.customer_id ? ' · client avec compte' : ''}</p>
      <ul>${o.order_items.map(i => `<li>${i.qty} × ${esc(i.name)} (${esc(shopName(i.shop_id))}) : ${dt(i.price * i.qty)} ${stTag(i.status)}</li>`).join('')}</ul>
      <footer><span>Sous-total ${dt(o.subtotal)} · livraison ${dt(o.shipping)} · <b>total ${dt(o.total)}</b></span>
        <label>Statut de toute la commande <select class="status" data-order="${o.id}">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></footer></article>`).join('')
      || '<div class="empty"><h2>Aucune commande</h2></div>'}</div>`;
}

let pq = '';
function productsView() {
  const q = pq.toLowerCase();
  const list = products.filter(p => !q || [p.name_fr, p.name_ar, shopName(p.shop_id)].join(' ').toLowerCase().includes(q));
  return `<div class="wrap sec"><h1>Produits</h1>
    <div class="toolbar"><input type="search" id="pSearch" placeholder="Produit ou boutique" value="${esc(pq)}" aria-label="Rechercher un produit"></div>
    <p class="count">${list.length} produit${list.length > 1 ? 's' : ''}</p>
    <table class="list stack"><thead><tr><th></th><th>Produit</th><th>Boutique</th><th class="num">Prix</th><th class="num">Stock</th><th></th></tr></thead><tbody>
    ${list.slice(0, 300).map(p => `<tr class="${p.active ? '' : 'off-row'}"><td>${pic(p)}</td><td><b>${esc(p.name_fr)}</b><div class="seller" dir="rtl" lang="ar">${esc(p.name_ar)}</div></td>
      <td data-l="Boutique">${esc(shopName(p.shop_id))}</td><td class="num" data-l="Prix">${dt(p.price)}</td><td class="num" data-l="Stock">${p.stock}</td>
      <td><div class="acts"><button class="btn line sm" data-toggle="${p.id}">${p.active ? 'Retirer' : 'Remettre en ligne'}</button><button class="btn danger sm" data-del="${p.id}">Supprimer</button></div></td></tr>`).join('')}
    </tbody></table></div>`;
}

let uq = '';
function usersView() {
  const q = uq.toLowerCase();
  const list = users.filter(u => !q || [u.email, u.full_name, u.phone, u.shop].join(' ').toLowerCase().includes(q));
  return `<div class="wrap sec"><h1>Utilisateurs</h1>
    <div class="toolbar"><input type="search" id="uSearch" placeholder="Nom, e-mail, téléphone" value="${esc(uq)}" aria-label="Rechercher un utilisateur"></div>
    <table class="list stack"><thead><tr><th>Nom</th><th>E-mail</th><th>Téléphone</th><th>Boutique</th><th>Inscrit le</th><th>Rôle</th></tr></thead><tbody>
    ${list.map(u => `<tr><td><b>${esc(u.full_name || '(sans nom)')}</b></td><td data-l="E-mail">${esc(u.email)}</td><td data-l="Téléphone">${esc(u.phone)}</td><td data-l="Boutique">${esc(u.shop || '')}</td><td data-l="Inscrit le">${day(u.created_at)}</td>
      <td data-l="Rôle"><select class="status" data-user="${u.id}" ${u.id === session.user.id ? 'disabled' : ''}>${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td></tr>`).join('')
      || '<tr><td colspan="6">Aucun utilisateur.</td></tr>'}
    </tbody></table></div>`;
}

/* ---------- Rendu ---------- */
function render() {
  const h = location.hash.slice(1) || 'apercu';
  $('#logout').hidden = !session; $('#who').textContent = session ? (profile?.full_name || session.user.email) : '';
  const ok = session && profile?.role === 'admin';
  $('#tabs').hidden = !ok;
  let html;
  if (!db) html = '<div class="wrap sec empty"><h1>Serveur indisponible</h1><p>L\'administration nécessite la connexion au serveur Atlas.</p></div>';
  else if (!session) html = authView('Administration Atlas', 'Réservé au propriétaire d\'Atlas. Connectez-vous avec votre compte administrateur. La première fois, créez votre compte avec votre adresse e-mail de propriétaire.');
  else if (!ok) html = '<div class="wrap sec"><div class="notice bad"><h2>Accès refusé</h2><p>Ce compte n\'est pas administrateur. Déconnectez-vous et connectez-vous avec le compte du propriétaire d\'Atlas.</p></div></div>';
  else html = ({ apercu: overview, vendeurs: sellersView, commandes: ordersView, produits: productsView, utilisateurs: usersView }[h] || overview)();
  view.innerHTML = html;
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h));
}
async function refresh() {
  try { if (session && profile?.role === 'admin') await loadAll(); } catch (e) { toast(err(e)); }
  render();
}

/* ---------- Événements ---------- */
view.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.authMode) { setMode(d.authMode); render(); }
  if (d.reload) { b.disabled = true; await refresh(); toast('Données actualisées.'); }
  if (d.shop) {
    b.disabled = true;
    const { error } = await db.rpc('admin_set_shop_status', { p_shop: d.shop, p_status: d.st });
    if (error) { b.disabled = false; return toast(err(error)); }
    shops.find(s => s.id === d.shop).status = d.st;
    toast(d.st === 'approved' ? 'Boutique validée : le vendeur peut publier ses produits.' : 'Boutique suspendue : ses produits sont masqués.');
    await refresh();
  }
  if (d.toggle) {
    const p = products.find(x => x.id === +d.toggle);
    const { error } = await db.from('products').update({ active: !p.active }).eq('id', p.id);
    if (error) return toast(err(error));
    p.active = !p.active; render();
  }
  if (d.del) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmer'; return; }
    const { error } = await db.from('products').delete().eq('id', +d.del);
    if (error) return toast(err(error));
    products = products.filter(x => x.id !== +d.del); toast('Produit supprimé.'); render();
  }
});

const keepFocus = (id, fn) => e => { if (e.target.id !== id) return; fn(e.target.value); const pos = e.target.selectionStart; render(); const s = $('#' + id); s.focus(); s.setSelectionRange(pos, pos); };
view.addEventListener('input', keepFocus('oSearch', v => { oq = v; }));
view.addEventListener('input', keepFocus('pSearch', v => { pq = v; }));
view.addEventListener('input', keepFocus('uSearch', v => { uq = v; }));

view.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'oFilter') { of = el.value; render(); }
  if (el.id === 'sFilter') { sf = el.value; render(); }
  if (el.dataset.order) {
    el.disabled = true;
    const { error } = await db.from('order_items').update({ status: el.value }).eq('order_id', el.dataset.order);
    if (error) { el.disabled = false; return toast(err(error)); }
    const o = orders.find(x => x.id === el.dataset.order); o.status = el.value; o.order_items.forEach(i => { i.status = el.value; });
    toast('Commande ' + o.ref + ' : ' + ST[el.value]); render();
  }
  if (el.dataset.user) {
    el.disabled = true;
    const { error } = await db.rpc('admin_set_role', { p_user: el.dataset.user, p_role: el.value });
    el.disabled = false;
    if (error) return toast(err(error));
    users.find(u => u.id === el.dataset.user).role = el.value; toast('Rôle mis à jour.');
  }
});

view.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'authForm') authSubmit(e.target, render); });
$('#logout').addEventListener('click', () => db.auth.signOut());
addEventListener('hashchange', render);

(async () => {
  if (!db) return render();
  try {
    const { data } = await atlasTimeout(db.auth.getSession()); session = data.session;
    if (session) profile = (await db.from('profiles').select('*').eq('id', session.user.id).maybeSingle()).data;
  } catch (e) { toast(err(e)); }
  await refresh();
  db.auth.onAuthStateChange(async (_ev, s) => {
    if ((s?.user?.id || null) === (session?.user?.id || null)) { session = s; return; }
    session = s; profile = s ? (await db.from('profiles').select('*').eq('id', s.user.id).maybeSingle()).data : null;
    await refresh();
  });
})();
}
