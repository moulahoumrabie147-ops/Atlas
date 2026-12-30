// Outils communs aux espaces vendeur et admin : connexion, affichage, formats.
window.Back = (() => {
  const db = window.atlasDb;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = n => (+n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' DT';
  const day = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const GOUV = window.ATLAS.gouvernorats;
  const ST = { new: 'Nouvelle', preparing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' };
  const stTag = s => `<span class="tag st-${esc(s)}">${ST[s] || esc(s)}</span>`;
  const err = e => window.atlasError(e, 'fr');
  let tt;
  const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2600); };

  // Formulaire de connexion / inscription.
  let mode = 'login', msg = '';
  function authView(title, intro) {
    const su = mode === 'signup';
    return `<div class="wrap"><div class="sec"><div class="panel acc"><h1>${title}</h1><p class="seller">${intro}</p>
      <form class="sellform" id="authForm" novalidate>
        ${su ? `<label>Prénom et nom<input id="auName" autocomplete="name" required></label>
        <label>Téléphone<input id="auPhone" type="tel" inputmode="tel" autocomplete="tel"></label>` : ''}
        <label>E-mail<input id="auEmail" type="email" autocomplete="email" required></label>
        <label>Mot de passe<input id="auPass" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="6 caractères minimum" required></label>
        <p class="err full" id="auErr">${esc(msg)}</p>
        <button class="btn red full" type="submit">${su ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <p>${su ? 'Déjà un compte ?' : 'Pas encore de compte ?'} <button class="linkbtn" data-auth-mode="${su ? 'login' : 'signup'}">${su ? 'Se connecter' : 'Créer un compte'}</button></p>
      <p class="seller"><a href="../confidentialite.html">Confidentialité et conditions</a></p>
    </div></div></div>`;
  }
  async function authSubmit(form, onDone) {
    const v = id => ($('#' + id)?.value || '').trim();
    const email = v('auEmail'), password = $('#auPass').value, btn = form.querySelector('button[type=submit]');
    if (!/^\S+@\S+\.\S+$/.test(email)) { $('#auErr').textContent = 'Indiquez une adresse e-mail valide.'; return; }
    if (password.length < 6) { $('#auErr').textContent = 'Le mot de passe doit contenir au moins 6 caractères.'; return; }
    btn.disabled = true;
    try {
      if (mode === 'signup') {
        if (!v('auName')) { $('#auErr').textContent = 'Indiquez votre nom.'; btn.disabled = false; return; }
        const { data, error } = await db.auth.signUp({ email, password, options: { data: { full_name: v('auName'), phone: v('auPhone') }, emailRedirectTo: location.href.split('#')[0] } });
        if (error) throw error;
        if (!data.session) { mode = 'login'; msg = 'Compte créé. Ouvrez le lien reçu par e-mail pour le confirmer, puis connectez-vous.'; onDone(); }
      } else {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e) { $('#auErr').textContent = err(e); btn.disabled = false; }
  }
  const setMode = m => { mode = m; msg = ''; };

  // Barres horizontales simples (étiquette, valeur, largeur en %).
  const bars = rows => {
    const max = Math.max(1, ...rows.map(r => r.v));
    return `<div class="bars">${rows.map(r => `<div class="barrow"><span>${esc(r.k)}</span><div><i style="width:${Math.max(2, r.v / max * 100)}%"></i></div><b>${esc(r.label ?? r.v)}</b></div>`).join('') || '<p class="seller">Pas encore de données.</p>'}</div>`;
  };

  return { db, $, esc, dt, day, GOUV, ST, stTag, err, toast, authView, authSubmit, setMode, bars };
})();
