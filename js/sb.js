// Client Supabase partagé par les trois applications (boutique, vendeur, admin).
window.atlasDb = (() => {
  const C = window.ATLAS_CONFIG;
  if (!C || !window.supabase) return null;
  try { return window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, storageKey: 'atlas.auth' } }); }
  catch { return null; }
})();

// Délai maximum pour une requête : au-delà, l'appli passe en mode démonstration.
window.atlasTimeout = (promise, ms = 8000) => Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), ms))]);

// Messages d'erreur lisibles à partir des erreurs Supabase.
window.atlasError = (e, lang = 'fr') => {
  const m = String(e?.message || e || '');
  const fr = {
    EMPTY_CART: 'Votre panier est vide.', MISSING_FIELDS: 'Remplissez tous les champs de livraison.', BAD_PHONE: 'Indiquez un numéro tunisien à 8 chiffres.',
    UNAVAILABLE: "Un produit du panier n'est plus disponible.", NO_STOCK: "Un produit du panier n'a plus assez de stock.",
    'Invalid login credentials': 'E-mail ou mot de passe incorrect.', 'Email not confirmed': "Confirmez d'abord votre e-mail (lien reçu par e-mail).",
    'User already registered': 'Un compte existe déjà avec cet e-mail.', 'Password should be': 'Le mot de passe doit contenir au moins 6 caractères.',
    FORBIDDEN: 'Action réservée à l\'administrateur.', TIMEOUT: 'Le serveur ne répond pas. Vérifiez votre connexion.', 'Failed to fetch': 'Connexion au serveur impossible.'
  };
  const ar = {
    EMPTY_CART: 'سلتك فارغة.', MISSING_FIELDS: 'أكمل كل معطيات التوصيل.', BAD_PHONE: 'أدخل رقما تونسيا من 8 أرقام.',
    UNAVAILABLE: 'أحد المنتوجات لم يعد متوفرا.', NO_STOCK: 'أحد المنتوجات لم يعد متوفرا بالكمية المطلوبة.',
    'Invalid login credentials': 'البريد الإلكتروني أو كلمة السر غير صحيحة.', 'Email not confirmed': 'أكّد بريدك الإلكتروني أولا (الرابط في بريدك).',
    'User already registered': 'يوجد حساب بهذا البريد الإلكتروني.', 'Password should be': 'يجب أن تحتوي كلمة السر على 6 أحرف على الأقل.',
    FORBIDDEN: 'هذه العملية خاصة بالمشرف.', TIMEOUT: 'الخادم لا يستجيب. تحقق من الاتصال.', 'Failed to fetch': 'تعذر الاتصال بالخادم.'
  };
  const d = lang === 'ar' ? ar : fr;
  const k = Object.keys(d).find(k => m.includes(k));
  return k ? d[k] : (lang === 'ar' ? 'حدث خطأ: ' : 'Erreur : ') + m;
};
