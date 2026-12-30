// Client Supabase partagé par les trois applications (boutique, vendeur, admin).
window.atlasDb = (() => {
  const C = window.ATLAS_CONFIG;
  if (!C || !window.supabase) return null;
  try { return window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, storageKey: 'atlas.auth' } }); }
  catch { return null; }
})();

// Inscription : par la fonction serveur « signup », qui crée le compte déjà confirmé
// (pas d'e-mail de confirmation). Si la fonction n'existe pas, inscription Supabase classique.
window.atlasSignUp = async (email, password, meta, redirectTo) => {
  const db = window.atlasDb, C = window.ATLAS_CONFIG;
  let res = null;
  try {
    res = await window.atlasTimeout(fetch(C.url + '/functions/v1/signup', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.key },
      body: JSON.stringify({ email, password, full_name: meta.full_name, phone: meta.phone })
    }), 15000);
  } catch { res = null; }
  if (res && res.status !== 404) {
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const map = { ALREADY_REGISTERED: 'User already registered', WEAK_PASSWORD: 'Password should be at least 6 characters', INVALID_EMAIL: 'INVALID_EMAIL', NAME_REQUIRED: 'NAME_REQUIRED' };
      return { data: {}, error: new Error(map[body.error] || body.error || 'SIGNUP_FAILED') };
    }
    return db.auth.signInWithPassword({ email, password });
  }
  return db.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: redirectTo } });
};

// Délai maximum pour une requête : au-delà, l'appli passe en mode démonstration.
window.atlasTimeout = (promise, ms = 8000) => Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), ms))]);

// Suppression du compte (exigée par l'App Store et Google Play) : photos de la boutique, puis compte.
window.atlasDeleteAccount = async () => {
  const db = window.atlasDb;
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new Error('NOT_AUTHENTICATED');
  const { data: shop } = await db.from('shops').select('id').eq('owner_id', user.id).maybeSingle();
  if (shop) {
    const { data: files } = await db.storage.from('products').list(shop.id, { limit: 1000 });
    if (files?.length) await db.storage.from('products').remove(files.map(f => shop.id + '/' + f.name));
  }
  const { error } = await db.rpc('delete_my_account');
  if (error) throw error;
  await db.auth.signOut({ scope: 'local' });
};

// Messages d'erreur lisibles à partir des erreurs Supabase.
window.atlasError = (e, lang = 'fr') => {
  const m = String(e?.message || e || '');
  const fr = {
    EMPTY_CART: 'Votre panier est vide.', MISSING_FIELDS: 'Remplissez tous les champs de livraison.', BAD_PHONE: 'Indiquez un numéro tunisien à 8 chiffres.',
    UNAVAILABLE: "Un produit du panier n'est plus disponible.", NO_STOCK: "Un produit du panier n'a plus assez de stock.",
    'Invalid login credentials': 'E-mail ou mot de passe incorrect.', 'Email not confirmed': "Confirmez d'abord votre e-mail (lien reçu par e-mail).",
    'User already registered': 'Un compte existe déjà avec cet e-mail.', 'Password should be': 'Le mot de passe doit contenir au moins 6 caractères.',
    FORBIDDEN: 'Action réservée à l\'administrateur.', LAST_ADMIN: 'Vous êtes le seul administrateur : nommez un autre administrateur avant de supprimer ce compte.', TIMEOUT: 'Le serveur ne répond pas. Vérifiez votre connexion.', 'Failed to fetch': 'Connexion au serveur impossible.', INVALID_EMAIL: 'Indiquez une adresse e-mail valide.', NAME_REQUIRED: 'Indiquez votre nom.', SIGNUP_FAILED: "L'inscription a échoué, réessayez."
  };
  const ar = {
    EMPTY_CART: 'سلتك فارغة.', MISSING_FIELDS: 'أكمل كل معطيات التوصيل.', BAD_PHONE: 'أدخل رقما تونسيا من 8 أرقام.',
    UNAVAILABLE: 'أحد المنتوجات لم يعد متوفرا.', NO_STOCK: 'أحد المنتوجات لم يعد متوفرا بالكمية المطلوبة.',
    'Invalid login credentials': 'البريد الإلكتروني أو كلمة السر غير صحيحة.', 'Email not confirmed': 'أكّد بريدك الإلكتروني أولا (الرابط في بريدك).',
    'User already registered': 'يوجد حساب بهذا البريد الإلكتروني.', 'Password should be': 'يجب أن تحتوي كلمة السر على 6 أحرف على الأقل.',
    FORBIDDEN: 'هذه العملية خاصة بالمشرف.', LAST_ADMIN: 'أنت المشرف الوحيد: عيّن مشرفا آخر قبل حذف هذا الحساب.', TIMEOUT: 'الخادم لا يستجيب. تحقق من الاتصال.', 'Failed to fetch': 'تعذر الاتصال بالخادم.', INVALID_EMAIL: 'أدخل بريدا إلكترونيا صحيحا.', NAME_REQUIRED: 'أدخل اسمك.', SIGNUP_FAILED: 'فشل التسجيل، أعد المحاولة.'
  };
  const d = lang === 'ar' ? ar : fr;
  const k = Object.keys(d).find(k => m.includes(k));
  return k ? d[k] : (lang === 'ar' ? 'حدث خطأ: ' : 'Erreur : ') + m;
};
