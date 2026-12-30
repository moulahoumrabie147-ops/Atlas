{
const { db, $, esc, dt, day, GOUV, ST, stTag, err, toast, authView, authSubmit, setMode, bars } = window.Back;
const ICONS = window.ATLAS_ICONS;
const view = $('#view');
let session = null, profile = null, shop = null, cats = [], products = [], items = [];
let busy = false;

const pic = p => {
  const c = cats.find(c => c.id === p.category_id);
  if (p.image_url) return `<div class="pic photo thumb"><img src="${esc(p.image_url)}" alt="" loading="lazy"></div>`;
  return `<div class="pic thumb" style="--h:${+p.hue || 210}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c?.icon] || ICONS.box}</svg></div>`;
};
const gouvOpts = sel => GOUV.map(g => `<option ${g === sel ? 'selected' : ''}>${g}</option>`).join('');
const catOpts = sel => cats.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name_fr)}</option>`).join('');

/* ---------- Données ---------- */
async function loadAll() {
  const [c, s] = await Promise.all([db.from('categories').select('*').order('sort'), db.from('shops').select('*').eq('owner_id', session.user.id).maybeSingle()]);
  if (c.error) throw c.error; if (s.error) throw s.error;
  cats = c.data; shop = s.data;
  if (shop?.status === 'approved') await Promise.all([loadProducts(), loadOrders()]);
}
async function loadProducts() {
  const { data, error } = await db.from('products').select('*').eq('shop_id', shop.id).order('created_at', { ascending: false });
  if (error) throw error; products = data;
}
async function loadOrders() {
  const { data, error } = await db.from('order_items').select('id,order_id,product_id,name,price,qty,status,orders(ref,name,phone,gouvernorat,city,address,created_at)').eq('shop_id', shop.id).order('id', { ascending: false });
  if (error) throw error; items = data;
}
// Regroupe les articles du vendeur par commande.
const ordersOf = () => {
  const m = new Map();
  items.forEach(i => {
    const o = m.get(i.order_id) || { id: i.order_id, ...i.orders, items: [], total: 0 };
    o.items.push(i); if (i.status !== 'cancelled') o.total += i.price * i.qty; m.set(i.order_id, o);
  });
  const order = ['new', 'preparing', 'shipped', 'delivered', 'cancelled'];
  return [...m.values()].map(o => ({ ...o, status: o.items.reduce((a, i) => order.indexOf(i.status) < order.indexOf(a) ? i.status : a, 'cancelled') }))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

/* ---------- Vues ---------- */
function shopForm(s = {}) {
  return `<form class="pform" id="shopForm" novalidate>
    <label>Nom de la boutique<input id="sName" required maxlength="80" value="${esc(s.name || '')}"></label>
    <label>Téléphone<input id="sPhone" type="tel" inputmode="tel" required value="${esc(s.phone || profile?.phone || '')}"></label>
    <label>Gouvernorat<select id="sGouv" required><option value="">Choisir</option>${gouvOpts(s.gouvernorat)}</select></label>
    <label>Catégorie principale<select id="sCat">${catOpts(s.category_id)}</select></label>
    <label class="full">Présentation de la boutique et de vos produits<textarea id="sAbout" maxlength="1000">${esc(s.about || '')}</textarea></label>
    <p class="err full" id="sErr"></p>
    <button class="btn red full" type="submit">${s.id ? 'Enregistrer' : 'Envoyer ma demande'}</button>
  </form>`;
}

function dashboard() {
  const os = ordersOf(), live = items.filter(i => i.status !== 'cancelled');
  const revenue = live.reduce((a, i) => a + i.price * i.qty, 0);
  const todo = os.filter(o => o.status === 'new').length;
  const low = products.filter(p => p.active && p.stock < 5);
  const sold = new Map(); live.forEach(i => sold.set(i.name, (sold.get(i.name) || 0) + i.qty));
  const top = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => ({ k, v, label: v + ' vendus' }));
  return `<div class="wrap sec"><h1>${esc(shop.name)}</h1>
    <div class="kpis">
      <div class="kpi"><span>Chiffre d'affaires</span><b>${dt(revenue)}</b></div>
      <div class="kpi ${todo ? 'hot' : ''}"><span>Commandes à traiter</span><b>${todo}</b></div>
      <div class="kpi"><span>Commandes au total</span><b>${os.length}</b></div>
      <div class="kpi"><span>Produits en ligne</span><b>${products.filter(p => p.active).length}</b></div>
    </div>
    <div class="cols2">
      <section class="panel"><h2>Meilleures ventes</h2>${bars(top)}</section>
      <section class="panel"><h2>Stock faible</h2>${low.length ? `<ul>${low.map(p => `<li><a href="#produit-${p.id}">${esc(p.name_fr)}</a> : ${p.stock} en stock</li>`).join('')}</ul>` : '<p class="seller">Aucun produit sous 5 unités.</p>'}</section>
    </div>
    <section class="panel"><div class="head" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><h2>Dernières commandes</h2><a href="#commandes">Toutes les commandes</a></div>
      ${os.slice(0, 5).map(o => `<p style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>${esc(o.ref)}</b> · ${day(o.created_at)} · ${esc(o.name)}</span><span>${stTag(o.status)} <b>${dt(o.total)}</b></span></p>`).join('') || '<p class="seller">Pas encore de commande. Ajoutez des produits pour commencer à vendre.</p>'}
    </section></div>`;
}

let pq = '';
function productList() {
  const q = pq.toLowerCase();
  const list = products.filter(p => !q || p.name_fr.toLowerCase().includes(q) || (p.name_ar || '').includes(pq));
  return `<div class="wrap sec"><h1>Mes produits</h1>
    <div class="toolbar"><input type="search" id="pSearch" placeholder="Rechercher un produit" value="${esc(pq)}" aria-label="Rechercher un produit"><a class="btn red" href="#produit-nouveau">Ajouter un produit</a></div>
    ${list.length ? `<table class="list stack"><thead><tr><th></th><th>Produit</th><th class="num">Prix</th><th class="num">Stock</th><th>En ligne</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr class="${p.active ? '' : 'off-row'}"><td>${pic(p)}</td><td><b>${esc(p.name_fr)}</b><div class="seller" dir="rtl" lang="ar">${esc(p.name_ar)}</div></td>
      <td class="num" data-l="Prix">${dt(p.price)}${p.old_price ? `<div class="old">${dt(p.old_price)}</div>` : ''}</td>
      <td class="num" data-l="Stock">${p.stock < 5 ? `<b style="color:var(--red)">${p.stock}</b>` : p.stock}</td>
      <td data-l="En ligne">${p.active ? 'Oui' : 'Non'}</td>
      <td><div class="acts"><a class="btn line sm" href="#produit-${p.id}">Modifier</a><button class="btn line sm" data-toggle="${p.id}">${p.active ? 'Retirer' : 'Remettre en ligne'}</button><button class="btn danger sm" data-del="${p.id}">Supprimer</button></div></td></tr>`).join('')}
    </tbody></table>` : `<div class="empty"><h2>${products.length ? 'Aucun résultat' : 'Aucun produit pour le moment'}</h2><p>Ajoutez votre premier produit : nom, prix, stock et une photo.</p><a class="btn red" href="#produit-nouveau">Ajouter un produit</a></div>`}</div>`;
}

let photoFile = null;
function productForm(id) {
  const p = id === 'nouveau' ? { active: true, hue: 210, category_id: shop.category_id || cats[0]?.id, specs_fr: [], specs_ar: [] } : products.find(x => x.id === +id);
  if (!p) return '<div class="wrap sec empty"><h1>Produit introuvable</h1><a class="btn red" href="#produits">Mes produits</a></div>';
  photoFile = null;
  const hex = `hsl(${+p.hue || 210} 60% 45%)`;
  return `<div class="wrap sec"><p class="crumbs"><a href="#produits">Mes produits</a> ›</p><h1>${p.id ? 'Modifier le produit' : 'Nouveau produit'}</h1>
  <section class="panel"><form class="pform" id="prodForm" data-id="${p.id || ''}" novalidate>
    <label>Nom en français<input id="pNameFr" required maxlength="140" value="${esc(p.name_fr || '')}"></label>
    <label>Nom en arabe<input id="pNameAr" dir="rtl" lang="ar" maxlength="140" value="${esc(p.name_ar || '')}"></label>
    <label>Catégorie<select id="pCat">${catOpts(p.category_id)}</select></label>
    <label>Stock disponible<input id="pStock" type="number" min="0" step="1" inputmode="numeric" required value="${p.stock ?? 1}"></label>
    <label>Prix (DT)<input id="pPrice" type="number" min="0.001" step="0.001" inputmode="decimal" required value="${p.price ?? ''}"></label>
    <label>Prix barré avant promotion (DT, facultatif)<input id="pOld" type="number" min="0" step="0.001" inputmode="decimal" value="${p.old_price ?? ''}"></label>
    <label class="full">Description en français<textarea id="pDescFr" maxlength="3000">${esc(p.desc_fr || '')}</textarea></label>
    <label class="full">Description en arabe<textarea id="pDescAr" dir="rtl" lang="ar" maxlength="3000">${esc(p.desc_ar || '')}</textarea></label>
    <label>Caractéristiques en français (une par ligne)<textarea id="pSpecFr">${esc((p.specs_fr || []).join('\n'))}</textarea></label>
    <label>Caractéristiques en arabe (une par ligne)<textarea id="pSpecAr" dir="rtl" lang="ar">${esc((p.specs_ar || []).join('\n'))}</textarea></label>
    <div class="full preview"><div id="pPrev">${pic(p)}</div>
      <label style="flex:1">Photo du produit (JPEG, PNG ou WebP, 3 Mo maximum)<input id="pPhoto" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
    <label>Couleur de fond sans photo<input id="pHue" type="range" min="0" max="359" value="${+p.hue || 210}" style="accent-color:${hex}"></label>
    <label class="chk"><input id="pActive" type="checkbox" ${p.active ? 'checked' : ''}> Afficher dans la boutique</label>
    <p class="err full" id="pErr"></p>
    <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn red" type="submit">Enregistrer</button><a class="btn line" href="#produits">Annuler</a></div>
  </form></section></div>`;
}

let of = 'all';
function ordersView() {
  const os = ordersOf().filter(o => of === 'all' || o.status === of);
  return `<div class="wrap sec"><h1>Commandes</h1>
    <div class="toolbar"><label>Statut <select id="oFilter" class="status"><option value="all">Toutes</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${of === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><span class="grow"></span><button class="btn line sm" data-reload="1">Actualiser</button></div>
    ${os.map(o => `<article class="ord"><header><div><b>${esc(o.ref)}</b> · ${day(o.created_at)}</div>${stTag(o.status)}</header>
      <p class="who">${esc(o.name)} · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · ${esc(o.address)}, ${esc(o.city)}, ${esc(o.gouvernorat)}</p>
      <ul>${o.items.map(i => `<li>${i.qty} × ${esc(i.name)} : ${dt(i.price * i.qty)}${i.status === 'cancelled' ? ' (annulé)' : ''}</li>`).join('')}</ul>
      <footer><b>Total pour votre boutique : ${dt(o.total)}</b>
        <label>Changer le statut <select class="status" data-order="${o.id}">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></footer></article>`).join('')
      || '<div class="empty"><h2>Aucune commande</h2><p>Les commandes de vos produits apparaîtront ici.</p></div>'}</div>`;
}

const dangerZone = () => `<section class="panel danger-zone"><h2>Supprimer mon compte</h2>
  <p>Votre compte et vos photos sont effacés, votre boutique est fermée et vos produits sont retirés de la vente. Les commandes déjà passées restent dans l'historique d'Atlas. <a href="../confidentialite.html">Confidentialité et conditions</a></p>
  <button class="btn danger" data-delacc="1">Supprimer mon compte</button></section>`;
function shopView() {
  return `<div class="wrap sec"><h1>Ma boutique</h1><section class="panel">${shopForm(shop)}</section>${dangerZone()}</div>`;
}

function waiting() {
  const bad = shop.status === 'suspended';
  return `<div class="wrap sec"><h1>${esc(shop.name)}</h1>
    <div class="notice ${bad ? 'bad' : ''}"><h2>${bad ? 'Boutique suspendue' : 'Demande en cours de validation'}</h2>
    <p>${bad ? "Votre boutique est suspendue par l'équipe Atlas. Vos produits ne sont plus visibles. Contactez Atlas pour la réactiver." : "L'équipe Atlas vérifie votre boutique. Vous pourrez ajouter vos produits dès sa validation. Vous pouvez modifier votre demande en attendant."}</p></div>
    <section class="panel"><h2>Votre demande</h2>${shopForm(shop)}</section>${dangerZone()}</div>`;
}

/* ---------- Rendu ---------- */
function render() {
  const h = location.hash.slice(1) || 'tableau';
  $('#logout').hidden = !session; $('#who').textContent = session ? (profile?.full_name || session.user.email) : '';
  const ready = session && shop?.status === 'approved';
  $('#tabs').hidden = !ready;
  let html;
  if (!db) html = '<div class="wrap sec empty"><h1>Serveur indisponible</h1><p>L\'espace vendeur nécessite la connexion au serveur Atlas.</p></div>';
  else if (!session) html = authView('Espace vendeur', 'Connectez-vous ou créez votre compte pour ouvrir votre boutique sur Atlas.');
  else if (!shop) html = `<div class="wrap sec"><h1>Ouvrir ma boutique</h1><p>Présentez votre boutique. L'équipe Atlas valide chaque demande avant la mise en vente.</p><section class="panel">${shopForm()}</section></div>`;
  else if (!ready) html = waiting();
  else if (h.startsWith('produit-')) html = productForm(h.slice(8));
  else html = ({ tableau: dashboard, produits: productList, commandes: ordersView, boutique: shopView }[h] || dashboard)();
  view.innerHTML = html;
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h || (h.startsWith('produit-') && a.getAttribute('href') === '#produits')));
}

async function refresh() {
  try { if (session) await loadAll(); } catch (e) { toast(err(e)); }
  render();
}

// Supprime une ancienne photo du stockage (sans bloquer en cas d'échec).
const removePhoto = url => { const k = url?.split('/public/products/')[1]; if (k) db.storage.from('products').remove([decodeURIComponent(k)]).catch(() => {}); };

/* ---------- Événements ---------- */
view.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  const d = b.dataset;
  if (d.authMode) { setMode(d.authMode); render(); }
  if (d.delacc) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmer la suppression définitive'; return; }
    b.disabled = true;
    try { await atlasDeleteAccount(); toast('Votre compte a été supprimé.'); location.hash = 'tableau'; }
    catch (e) { b.disabled = false; toast(err(e)); }
  }
  if (d.reload) { await loadOrders().catch(x => toast(err(x))); render(); }
  if (d.toggle) {
    const p = products.find(x => x.id === +d.toggle);
    const { error } = await db.from('products').update({ active: !p.active }).eq('id', p.id);
    if (error) return toast(err(error));
    p.active = !p.active; toast(p.active ? 'Produit remis en ligne.' : 'Produit retiré de la boutique.'); render();
  }
  if (d.del) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmer la suppression'; return; }
    const p = products.find(x => x.id === +d.del);
    const { error } = await db.from('products').delete().eq('id', +d.del);
    if (error) return toast(err(error));
    removePhoto(p?.image_url);
    products = products.filter(x => x.id !== +d.del); toast('Produit supprimé.'); render();
  }
});

view.addEventListener('input', e => {
  if (e.target.id === 'pSearch') { pq = e.target.value; const pos = e.target.selectionStart; render(); const s = $('#pSearch'); s.focus(); s.setSelectionRange(pos, pos); }
  if (e.target.id === 'pHue' && !photoFile) { const pv = $('#pPrev .pic'); if (pv && !pv.classList.contains('photo')) pv.style.setProperty('--h', e.target.value); }
});

view.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'oFilter') { of = el.value; render(); }
  if (el.dataset.order) {
    el.disabled = true;
    const { error } = await db.from('order_items').update({ status: el.value }).eq('order_id', el.dataset.order).eq('shop_id', shop.id);
    if (error) { toast(err(error)); el.disabled = false; return; }
    items.forEach(i => { if (i.order_id === el.dataset.order) i.status = el.value; });
    toast('Statut mis à jour : ' + ST[el.value]); render();
  }
  if (el.id === 'pPhoto') {
    const f = el.files[0]; photoFile = null;
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { $('#pErr').textContent = 'Choisissez une image JPEG, PNG ou WebP.'; el.value = ''; return; }
    if (f.size > 3 * 1024 * 1024) { $('#pErr').textContent = 'La photo dépasse 3 Mo.'; el.value = ''; return; }
    photoFile = f; $('#pErr').textContent = '';
    $('#pPrev').innerHTML = `<div class="pic photo thumb"><img src="${URL.createObjectURL(f)}" alt=""></div>`;
  }
});

const phoneOk = v => /^(\+?216)?[2-9]\d{7}$/.test(v.replace(/[\s.-]/g, ''));
view.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button[type=submit]');
  if (f.id === 'authForm') return authSubmit(f, render);
  if (f.id === 'shopForm') {
    const v = { name: $('#sName').value.trim(), phone: $('#sPhone').value.trim(), gouvernorat: $('#sGouv').value, category_id: $('#sCat').value, about: $('#sAbout').value.trim() };
    const er = v.name.length < 2 ? 'Indiquez le nom de la boutique.' : !phoneOk(v.phone) ? 'Indiquez un numéro tunisien à 8 chiffres.' : !v.gouvernorat ? 'Choisissez le gouvernorat.' : '';
    $('#sErr').textContent = er; if (er) return;
    btn.disabled = true;
    const q = shop ? db.from('shops').update(v).eq('id', shop.id).select().single() : db.from('shops').insert(v).select().single();
    const { data, error } = await q;
    if (error) { $('#sErr').textContent = err(error); btn.disabled = false; return; }
    const isNew = !shop; shop = data; toast(isNew ? 'Demande envoyée à Atlas.' : 'Boutique enregistrée.'); render();
  }
  if (f.id === 'prodForm') {
    const id = f.dataset.id, lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
    const v = {
      name_fr: $('#pNameFr').value.trim(), name_ar: $('#pNameAr').value.trim(), category_id: $('#pCat').value,
      price: +$('#pPrice').value, old_price: $('#pOld').value ? +$('#pOld').value : null, stock: Math.floor(+$('#pStock').value),
      desc_fr: $('#pDescFr').value.trim(), desc_ar: $('#pDescAr').value.trim(), specs_fr: lines($('#pSpecFr').value), specs_ar: lines($('#pSpecAr').value),
      hue: +$('#pHue').value, active: $('#pActive').checked
    };
    const er = v.name_fr.length < 2 ? 'Indiquez le nom du produit en français.' : !(v.price > 0) ? 'Indiquez un prix supérieur à 0.' : v.old_price !== null && v.old_price <= v.price ? 'Le prix barré doit être supérieur au prix de vente.' : !(v.stock >= 0) ? 'Indiquez le stock.' : '';
    $('#pErr').textContent = er; if (er) return;
    busy = true; btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      if (photoFile) {
        const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[photoFile.type];
        const path = `${shop.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const up = await db.storage.from('products').upload(path, photoFile, { contentType: photoFile.type, cacheControl: '31536000' });
        if (up.error) throw up.error;
        v.image_url = db.storage.from('products').getPublicUrl(path).data.publicUrl;
      }
      const before = id && v.image_url ? products.find(x => x.id === +id)?.image_url : null;
      const q = id ? db.from('products').update(v).eq('id', +id).select().single() : db.from('products').insert({ ...v, shop_id: shop.id }).select().single();
      const { data, error } = await q;
      if (error) throw error;
      removePhoto(before);
      products = id ? products.map(x => x.id === data.id ? data : x) : [data, ...products];
      toast(id ? 'Produit enregistré.' : 'Produit ajouté à la boutique.');
      location.hash = 'produits';
    } catch (x) { $('#pErr').textContent = err(x); btn.disabled = false; btn.textContent = 'Enregistrer'; }
    busy = false;
  }
});

$('#logout').addEventListener('click', () => db.auth.signOut());
addEventListener('hashchange', render);

(async () => {
  if (!db) return render();
  try {
    const { data } = await atlasTimeout(db.auth.getSession()); session = data.session;
    if (session) { profile = (await db.from('profiles').select('*').eq('id', session.user.id).maybeSingle()).data; await loadAll(); }
  } catch (e) { toast(err(e)); }
  render();
  db.auth.onAuthStateChange(async (_ev, s) => {
    if ((s?.user?.id || null) === (session?.user?.id || null)) { session = s; return; }
    session = s; shop = null; products = []; items = [];
    if (s) { profile = (await db.from('profiles').select('*').eq('id', s.user.id).maybeSingle()).data; }
    await refresh();
  });
})();
}
