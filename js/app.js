{
const D = window.ATLAS, AR = window.ATLAS_AR, db = window.atlasDb;
let online = false, loaded = false, session = null, profile = null;
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => D.products.find(p => p.id === +id);
const catOf = id => D.categories.find(c => c.id === id);

/* ---------- Stockage local (panier, commandes, gouvernorat, langue) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('atlas.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('atlas.' + k, JSON.stringify(v)); } catch {} }
};

/* ---------- Langues ---------- */
let lang = store.get('lang', /^ar\b/i.test(navigator.language || '') ? 'ar' : 'fr');
const T = {
  fr: {
    home: 'Accueil', all: 'Tout', searchPh: 'Rechercher un produit, une marque, une région…', searchBtn: 'Lancer la recherche', cat: 'Catégorie',
    myOrders: 'Mes commandes', sell: 'Vendre sur Atlas', cart: 'Panier', switchTo: 'عربي', switchLabel: 'Afficher le site en arabe',
    heroT: 'Tout le pays dans un seul panier', heroP: 'Électronique, maison, mode et produits du terroir, vendus par des boutiques de Tunis à Tataouine. Livré chez vous en 24 à 72 h, payé à la livraison.',
    seePromos: 'Voir les promotions', heroAlt: 'Une porte bleue de Sidi Bou Saïd ouverte sur des colis Atlas',
    perks: [['24 gouvernorats', 'Livraison partout en Tunisie'], ['Paiement à la livraison', 'Vous payez en recevant le colis'], ['Livraison offerte', n => `Dès ${n} DT d'achat`], ['Retour sous 7 jours', 'Simple et sans frais']],
    byCat: 'Acheter par catégorie', bestPromos: 'Les meilleures promotions', seeAll: 'Tout voir', best: 'Les plus vendus', madeIn: 'Fait en Tunisie', terroirArt: 'Terroir et artisanat',
    promos: 'Promotions', allProducts: 'Tous les produits', results: q => `Résultats pour « ${q} »`,
    filters: 'Filtres', sortBy: 'Trier par', sorts: { pert: 'Pertinence', asc: 'Prix croissant', desc: 'Prix décroissant', note: 'Mieux notés' },
    maxPrice: 'Prix maximum (DT)', noLimit: 'Sans limite', onPromo: 'En promotion', count: n => `${n} produit${n > 1 ? 's' : ''}`,
    none: 'Aucun produit trouvé', noneP: 'Essayez un autre mot ou retirez des filtres.', backHome: "Retour à l'accueil",
    addCart: 'Ajouter au panier', added: n => 'Ajouté au panier : ' + n, freeShip: 'Livraison gratuite', shipFee: f => 'Livraison ' + f,
    outOf5: r => `${r} sur 5`, save: a => `Vous économisez ${a}`, specs: 'Caractéristiques', deliverTo: 'Livrer à', chooseGouv: 'Choisir le gouvernorat',
    etaPick: 'Choisissez votre gouvernorat pour voir le délai', eta: (d, g) => `Livraison ${d} à ${g}`, tomorrow: 'demain', later: 'sous 48 à 72 h',
    low: n => `Plus que ${n} en stock`, inStock: 'En stock', qty: 'Quantité', buyNow: 'Acheter maintenant',
    soldBy: (s, c, r) => `Vendu par <b>${s}</b> (${c}), ${r ? `note vendeur ${r}/5` : 'nouveau vendeur'}. Paiement à la livraison, retour sous 7 jours.`, seller: s => 'Vendu par ' + s,
    same: 'Dans la même catégorie', freeOk: 'La livraison est offerte pour cette commande.', freeLeft: a => `Plus que <b>${a}</b> pour la livraison gratuite.`,
    summary: 'Récapitulatif', subtotal: 'Sous-total', shipping: 'Livraison', free: 'Gratuite', total: 'Total',
    emptyCart: 'Votre panier est vide', emptyCartP: 'Parcourez les catégories et ajoutez vos coups de cœur.', startShop: 'Commencer mes achats',
    minus: 'Retirer un', plus: 'Ajouter un', remove: 'Supprimer', checkout: 'Passer la commande',
    shipPay: 'Livraison et paiement', fullName: 'Prénom et nom', phone: 'Téléphone', phonePh: 'ex. 22 123 456', gouv: 'Gouvernorat', choose: 'Choisir',
    city: 'Ville / délégation', addr: 'Adresse', addrPh: 'Rue, numéro, immeuble, repère', payment: 'Paiement', cod: 'Paiement à la livraison (espèces)',
    card: 'Carte bancaire ou e-dinar (bientôt disponible)', confirm: t => `Confirmer la commande (${t})`, editCart: 'Modifier le panier',
    errName: 'Indiquez votre nom.', errPhone: 'Indiquez un numéro tunisien à 8 chiffres.', errGouv: 'Choisissez votre gouvernorat.', errCity: 'Indiquez votre ville.', errAddr: 'Indiquez votre adresse.',
    thanks: n => `Merci, ${n} !`, thanksP: (r, t, d, c, g) => `Votre commande <b>${r}</b> de <b>${t}</b> est enregistrée.<br>Livraison ${d} à ${c}, ${g}. Vous paierez en espèces à la réception.`,
    demoOrder: "Version de démonstration : aucune commande n'est réellement transmise à un vendeur.", seeOrders: 'Voir mes commandes', keepShop: 'Continuer mes achats',
    noOrders: 'Aucune commande pour le moment.', preparing: 'En préparation', product: 'Produit',
    sellT: 'Vendez partout en Tunisie', sellP: "Ouvrez votre boutique sur Atlas : nous apportons les clients, la livraison dans les 24 gouvernorats et l'encaissement à la livraison.",
    steps: [['Inscrivez votre boutique', 'Matricule fiscal ou patente, RIB et quelques photos de vos produits.'], ['Publiez vos produits', 'Fixez vos prix en dinars et gérez votre stock depuis votre espace vendeur.'], ['Recevez vos paiements', 'Atlas collecte à la livraison et vous verse le montant, moins la commission.']],
    sellForm: "Demande d'ouverture de boutique", shopName: 'Nom de la boutique', mainCat: 'Catégorie principale', about: 'Présentez vos produits', send: 'Envoyer ma demande',
    sellErr: 'Remplissez le nom, un téléphone valide et le gouvernorat.', sellOk: "Demande enregistrée sur cet appareil. Dans cette version de démonstration, elle n'est pas encore envoyée à l'équipe Atlas.",
    help: 'Aide', helpShip: (f, m) => `Grand Tunis (Tunis, Ariana, Ben Arous, La Manouba) : livraison le lendemain. Autres gouvernorats : 48 à 72 h. Frais : ${f} DT, offerts dès ${m} DT d'achat.`,
    helpPay: 'Paiement en espèces à la livraison. Le paiement par carte bancaire et e-dinar arrive bientôt.', returns: 'Retours',
    helpRet: "Vous disposez de 7 jours après réception pour retourner un produit non utilisé dans son emballage d'origine.",
    notFound: 'Page introuvable', loading: "Chargement d'Atlas…",
    footAbout: 'La marketplace tunisienne. Des vendeurs de tout le pays, une livraison dans les 24 gouvernorats et le paiement à la livraison.',
    buy: 'Acheter', allCats: 'Toutes les catégories', track: 'Suivre mes commandes', openShop: 'Ouvrir une boutique', fees: 'Commissions et frais',
    shipRet: 'Livraison et retours', contact: 'Nous contacter', demo: 'Version de démonstration : les produits, vendeurs et avis sont des exemples. © 2026 Atlas.',
    title: 'Atlas, la marketplace tunisienne', sep: '›', cur: 'DT',
    account: 'Mon compte', login: 'Se connecter', signup: 'Créer un compte', email: 'E-mail', password: 'Mot de passe', pwHint: '6 caractères minimum',
    privacy: 'Confidentialité et conditions', delAcc: 'Supprimer mon compte', delAccSure: 'Confirmer la suppression définitive', delAccDone: 'Votre compte a été supprimé.',
    delAccInfo: 'La suppression efface votre compte et vos informations personnelles. Vos commandes en cours restent livrées normalement.',
    logout: 'Se déconnecter', hello: n => `Bonjour ${n}`, sellerSpace: 'Mon espace vendeur', adminSpace: 'Administration', noAccount: 'Pas encore de compte ?', haveAccount: 'Déjà un compte ?',
    checkEmail: 'Compte créé. Ouvrez le lien reçu par e-mail pour le confirmer, puis connectez-vous.', loggedIn: 'Vous êtes connecté.',
    accountWhy: 'Un compte garde vos adresses et toutes vos commandes, sur tous vos appareils. Vous pouvez aussi commander sans compte.',
    offline: 'Le compte client nécessite la connexion au serveur Atlas.', roleLabel: { client: 'Client', seller: 'Vendeur', admin: 'Administrateur' },
    st: { new: 'Nouvelle', preparing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' },
    demoBanner: "Mode démonstration : le serveur Atlas n'est pas joignable. Le catalogue est un exemple et les commandes restent sur cet appareil.",
    loadingOrders: 'Chargement de vos commandes…', newSeller: 'nouveau vendeur', newProduct: 'Nouveau', sending: 'Envoi…',
    openSeller: 'Ouvrir mon espace vendeur', sellCta: 'Créez votre compte vendeur, décrivez votre boutique et commencez à vendre dès sa validation par Atlas.'
  },
  ar: {
    home: 'الرئيسية', all: 'الكل', searchPh: 'ابحث عن منتوج، علامة تجارية، جهة…', searchBtn: 'ابحث', cat: 'الصنف',
    myOrders: 'طلباتي', sell: 'بِع على أطلس', cart: 'السلة', switchTo: 'Français', switchLabel: 'Afficher le site en français',
    heroT: 'كل البلاد في سلة واحدة', heroP: 'إلكترونيات، منزل، موضة ومنتوجات تونسية، تبيعها متاجر من تونس إلى تطاوين. تصلك في 24 إلى 72 ساعة وتدفع عند الاستلام.',
    seePromos: 'شاهد التخفيضات', heroAlt: 'باب أزرق من سيدي بوسعيد مفتوح على طرود أطلس',
    perks: [['24 ولاية', 'توصيل لكامل تراب الجمهورية'], ['الدفع عند الاستلام', 'تدفع عندما يصلك الطرد'], ['توصيل مجاني', n => `ابتداء من ${n} د.ت من المشتريات`], ['إرجاع خلال 7 أيام', 'بسهولة ودون مصاريف']],
    byCat: 'تسوق حسب الصنف', bestPromos: 'أفضل التخفيضات', seeAll: 'عرض الكل', best: 'الأكثر مبيعا', madeIn: 'صنع في تونس', terroirArt: 'منتوجات وصناعات تقليدية',
    promos: 'التخفيضات', allProducts: 'كل المنتوجات', results: q => `نتائج البحث عن «${q}»`,
    filters: 'التصفية', sortBy: 'ترتيب حسب', sorts: { pert: 'الأنسب', asc: 'السعر تصاعديا', desc: 'السعر تنازليا', note: 'الأعلى تقييما' },
    maxPrice: 'أقصى سعر (د.ت)', noLimit: 'بدون حد', onPromo: 'في التخفيض', count: n => n === 1 ? 'منتوج واحد' : n === 2 ? 'منتوجان' : n <= 10 ? `${n} منتوجات` : `${n} منتوجا`,
    none: 'لا توجد منتوجات', noneP: 'جرّب كلمة أخرى أو أزل بعض عوامل التصفية.', backHome: 'العودة إلى الرئيسية',
    addCart: 'أضف إلى السلة', added: n => 'أضيف إلى السلة: ' + n, freeShip: 'توصيل مجاني', shipFee: f => 'التوصيل ' + f,
    outOf5: r => `${r} من 5`, save: a => `توفّر ${a}`, specs: 'المواصفات', deliverTo: 'التوصيل إلى', chooseGouv: 'اختر الولاية',
    etaPick: 'اختر ولايتك لمعرفة مدة التوصيل', eta: (d, g) => `التوصيل ${d} إلى ${g}`, tomorrow: 'غدا', later: 'خلال 48 إلى 72 ساعة',
    low: n => `بقي ${n} فقط في المخزون`, inStock: 'متوفر', qty: 'الكمية', buyNow: 'اشترِ الآن',
    soldBy: (s, c, r) => `يبيعه <b>${s}</b> (${c})، ${r ? `تقييم البائع ${r}/5` : 'بائع جديد'}. الدفع عند الاستلام والإرجاع خلال 7 أيام.`, seller: s => 'يبيعه ' + s,
    same: 'من نفس الصنف', freeOk: 'التوصيل مجاني لهذا الطلب.', freeLeft: a => `بقي <b>${a}</b> للحصول على توصيل مجاني.`,
    summary: 'ملخص الطلب', subtotal: 'المجموع الفرعي', shipping: 'التوصيل', free: 'مجاني', total: 'المجموع',
    emptyCart: 'سلتك فارغة', emptyCartP: 'تصفح الأصناف وأضف ما يعجبك.', startShop: 'ابدأ التسوق',
    minus: 'أنقص واحدا', plus: 'أضف واحدا', remove: 'حذف', checkout: 'إتمام الطلب',
    shipPay: 'التوصيل والدفع', fullName: 'الاسم واللقب', phone: 'الهاتف', phonePh: 'مثال: 22 123 456', gouv: 'الولاية', choose: 'اختر',
    city: 'المدينة / المعتمدية', addr: 'العنوان', addrPh: 'النهج، الرقم، العمارة، علامة مميزة', payment: 'الدفع', cod: 'الدفع عند الاستلام (نقدا)',
    card: 'بطاقة بنكية أو e-dinar (قريبا)', confirm: t => `تأكيد الطلب (${t})`, editCart: 'تعديل السلة',
    errName: 'أدخل اسمك.', errPhone: 'أدخل رقما تونسيا من 8 أرقام.', errGouv: 'اختر ولايتك.', errCity: 'أدخل مدينتك.', errAddr: 'أدخل عنوانك.',
    thanks: n => `شكرا يا ${n}!`, thanksP: (r, t, d, c, g) => `تم تسجيل طلبك <b>${r}</b> بقيمة <b>${t}</b>.<br>التوصيل ${d} إلى ${c}، ${g}. تدفع نقدا عند الاستلام.`,
    demoOrder: 'نسخة تجريبية: لا يُرسل أي طلب فعليا إلى البائع.', seeOrders: 'عرض طلباتي', keepShop: 'مواصلة التسوق',
    noOrders: 'لا توجد طلبات حاليا.', preparing: 'قيد التحضير', product: 'منتوج',
    sellT: 'بِع في كامل تونس', sellP: 'افتح متجرك على أطلس: نوفر لك الحرفاء، والتوصيل إلى 24 ولاية، والاستخلاص عند التسليم.',
    steps: [['سجّل متجرك', 'المعرف الجبائي أو الباتيندة، المعرف البنكي وبعض صور منتوجاتك.'], ['انشر منتوجاتك', 'حدد أسعارك بالدينار وتصرف في مخزونك من فضاء البائع.'], ['استلم أموالك', 'يستخلص أطلس المبلغ عند التسليم ويحوله إليك بعد طرح العمولة.']],
    sellForm: 'طلب فتح متجر', shopName: 'اسم المتجر', mainCat: 'الصنف الرئيسي', about: 'عرّف بمنتوجاتك', send: 'أرسل طلبي',
    sellErr: 'أدخل الاسم ورقم هاتف صحيحا والولاية.', sellOk: 'تم حفظ الطلب على هذا الجهاز. في هذه النسخة التجريبية لا يُرسل بعدُ إلى فريق أطلس.',
    help: 'المساعدة', helpShip: (f, m) => `تونس الكبرى (تونس، أريانة، بن عروس، منوبة): التوصيل في اليوم الموالي. بقية الولايات: من 48 إلى 72 ساعة. المعلوم: ${f} د.ت، ومجاني ابتداء من ${m} د.ت من المشتريات.`,
    helpPay: 'الدفع نقدا عند الاستلام. الدفع بالبطاقة البنكية و e-dinar قريبا.', returns: 'الإرجاع',
    helpRet: 'لديك 7 أيام بعد الاستلام لإرجاع منتوج غير مستعمل في غلافه الأصلي.',
    notFound: 'الصفحة غير موجودة', loading: 'جارٍ تحميل أطلس…',
    footAbout: 'السوق الإلكترونية التونسية. بائعون من كل البلاد، توصيل إلى 24 ولاية والدفع عند الاستلام.',
    buy: 'الشراء', allCats: 'كل الأصناف', track: 'تتبع طلباتي', openShop: 'افتح متجرا', fees: 'العمولات والمصاريف',
    shipRet: 'التوصيل والإرجاع', contact: 'اتصل بنا', demo: 'نسخة تجريبية: المنتوجات والبائعون والتقييمات أمثلة فقط. © 2026 أطلس.',
    title: 'أطلس، السوق الإلكترونية التونسية', sep: '‹', cur: 'د.ت',
    account: 'حسابي', login: 'تسجيل الدخول', signup: 'إنشاء حساب', email: 'البريد الإلكتروني', password: 'كلمة السر', pwHint: '6 أحرف على الأقل',
    privacy: 'الخصوصية والشروط', delAcc: 'حذف حسابي', delAccSure: 'تأكيد الحذف النهائي', delAccDone: 'تم حذف حسابك.',
    delAccInfo: 'يمحو الحذف حسابك ومعطياتك الشخصية. يتم توصيل طلباتك الجارية بصفة عادية.',
    logout: 'تسجيل الخروج', hello: n => `مرحبا ${n}`, sellerSpace: 'فضاء البائع', adminSpace: 'الإدارة', noAccount: 'ليس لديك حساب؟', haveAccount: 'لديك حساب؟',
    checkEmail: 'تم إنشاء الحساب. افتح الرابط الذي وصلك في البريد الإلكتروني لتأكيده، ثم سجّل الدخول.', loggedIn: 'أنت متصل.',
    accountWhy: 'يحفظ الحساب عناوينك وكل طلباتك على كل أجهزتك. يمكنك أيضا الطلب دون حساب.',
    offline: 'حساب الحريف يتطلب الاتصال بخادم أطلس.', roleLabel: { client: 'حريف', seller: 'بائع', admin: 'مشرف' },
    st: { new: 'جديدة', preparing: 'قيد التحضير', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغاة' },
    demoBanner: 'نسخة تجريبية: خادم أطلس غير متاح. المنتوجات أمثلة والطلبات تبقى على هذا الجهاز.',
    loadingOrders: 'جارٍ تحميل طلباتك…', newSeller: 'بائع جديد', newProduct: 'جديد', sending: 'جارٍ الإرسال…',
    openSeller: 'افتح فضاء البائع', sellCta: 'أنشئ حساب بائع، عرّف بمتجرك وابدأ البيع بعد موافقة أطلس.'
  }
};
const t = (k, ...a) => { const v = T[lang][k]; return typeof v === 'function' ? v(...a) : v; };
const isAr = () => lang === 'ar';
const pName = p => isAr() ? p.nameAr || p.name : p.name;
const pDesc = p => isAr() ? p.descAr || p.desc : p.desc;
const pSpecs = p => isAr() ? (p.specsAr?.length ? p.specsAr : p.specs) : p.specs;
const cName = c => isAr() ? c.nameAr || c.name : c.name;
const stLabel = s => T[lang].st[s] || s;

/* ---------- Catalogue : base Supabase, sinon données de démonstration ---------- */
D.products.forEach(p => { const a = AR.products[p.id]; if (a) Object.assign(p, { nameAr: a[0], descAr: a[1], specsAr: a[2] }); });
D.categories.forEach(c => { c.nameAr = AR.categories[c.id]; });
async function loadCatalog() {
  if (!db) return;
  try {
    const [c, s, p] = await atlasTimeout(Promise.all([
      db.from('categories').select('*').order('sort'),
      db.from('shops').select('id,name,gouvernorat,rating').eq('status', 'approved'),
      db.from('products').select('*').eq('active', true).order('id')
    ]));
    if (c.error || s.error || p.error) throw c.error || s.error || p.error;
    D.categories = c.data.map(x => ({ id: x.id, name: x.name_fr, nameAr: x.name_ar, icon: x.icon, hue: x.hue }));
    D.sellers = Object.fromEntries(s.data.map(x => [x.id, { name: x.name, city: x.gouvernorat, rating: +x.rating }]));
    D.products = p.data.filter(x => D.sellers[x.shop_id]).map(x => ({
      id: x.id, cat: x.category_id, name: x.name_fr, nameAr: x.name_ar, desc: x.desc_fr, descAr: x.desc_ar, specs: x.specs_fr, specsAr: x.specs_ar,
      price: +x.price, old: x.old_price ? +x.old_price : null, rating: +x.rating, reviews: x.reviews, seller: x.shop_id, stock: x.stock, hue: x.hue, image: x.image_url
    }));
    online = true;
  } catch (e) { online = false; console.warn('Atlas : mode démonstration', e); }
  loaded = true;
}
const gName = g => isAr() ? (AR.gouvernorats[g] || g) : g;
const dt = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' ' + t('cur');

let cart = store.get('cart', []); // [{id, qty}]
const saveCart = () => { store.set('cart', cart); $('#cartCount').textContent = cart.reduce((a, l) => a + l.qty, 0); };
const addToCart = (id, qty = 1) => {
  const p = byId(id); const l = cart.find(l => l.id === p.id);
  if (l) l.qty = Math.min(l.qty + qty, p.stock); else cart.push({ id: p.id, qty: Math.min(qty, p.stock) });
  saveCart(); toast(t('added', pName(p)));
};
const totals = () => {
  const sub = cart.reduce((a, l) => a + byId(l.id).price * l.qty, 0);
  const ship = sub === 0 || sub >= D.delivery.freeFrom ? 0 : D.delivery.fee;
  return { sub, ship, total: sub + ship };
};

let tt;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); }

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
  book: '<path d="M32 14C26 9 16 8 8 10v40c8-2 18-1 24 4 6-5 16-6 24-4V10c-8-2-18-1-24 4zM32 14v40"/>',
  box: '<path d="M8 20 32 8l24 12v26L32 58 8 46z"/><path d="M8 20l24 12 24-12M32 32v26"/>'
};
const pic = p => {
  const c = catOf(p.cat);
  const off = p.old ? `<span class="off" dir="ltr">-${Math.round((1 - p.price / p.old) * 100)} %</span>` : '';
  if (p.image) return `<div class="pic photo">${off}<img src="${esc(p.image)}" alt="" loading="lazy"></div>`;
  return `<div class="pic" style="--h:${p.hue ?? c?.hue ?? 210}">${off}<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c?.icon] || ICONS.box}</svg></div>`;
};
const stars = (r, n) => !n ? `<div class="stars"><span>${t('newProduct')}</span></div>` : `<div class="stars" aria-label="${t('outOf5', r)}">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}<span>${r.toFixed(1)} (${n})</span></div>`;
const priceHtml = p => `<div class="price">${dt(p.price)}${p.old ? `<span class="old">${dt(p.old)}</span>` : ''}</div>`;
const card = p => `<article class="card">
  <a href="#p-${p.id}">${pic(p)}<div class="body"><h3>${esc(pName(p))}</h3>${stars(p.rating, p.reviews)}${priceHtml(p)}<div class="ship">${p.price >= D.delivery.freeFrom ? t('freeShip') : t('shipFee', dt(D.delivery.fee))}</div></div></a>
  <button class="btn red add" data-add="${p.id}">${t('addCart')}</button></article>`;

const hero = () => `<svg viewBox="0 0 420 320" role="img" aria-label="${t('heroAlt')}">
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
const crumb = (...parts) => `<p class="crumbs"><a href="#accueil">${t('home')}</a> ${parts.map(x => `${t('sep')} ${x}`).join(' ')}</p>`;

/* ---------- Vues ---------- */
const promos = () => D.products.filter(p => p.old).sort((a, b) => (1 - a.price / a.old) > (1 - b.price / b.old) ? -1 : 1);

function home() {
  const best = [...D.products].sort((a, b) => b.reviews - a.reviews).slice(0, 8);
  const local = D.products.filter(p => p.cat === 'terroir' || p.cat === 'artisanat').slice(0, 8);
  const perks = T[lang].perks.map(([b, s]) => `<div><b>${b}</b><span>${typeof s === 'function' ? s(D.delivery.freeFrom) : s}</span></div>`).join('');
  return `<section class="hero"><div class="wrap">
    <div><h1>${t('heroT')}</h1><p>${t('heroP')}</p>
      <div class="cta"><a class="btn" href="#promos">${t('seePromos')}</a><a class="btn ghost" href="#vendre">${t('sell')}</a></div></div>
    ${hero()}</div></section>
  <section class="perks"><div class="wrap">${perks}</div></section>
  <section class="sec wrap"><div class="head"><h2>${t('byCat')}</h2></div>
    <div class="tiles">${D.categories.map(c => `<a class="tile" href="#c-${c.id}"><div class="pic" style="--h:${c.hue}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[c.icon] || ICONS.box}</svg></div>${esc(cName(c))}</a>`).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>${t('bestPromos')}</h2><a href="#promos">${t('seeAll')}</a></div>
    <div class="grid">${promos().slice(0, 8).map(card).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>${t('best')}</h2></div>
    <div class="grid">${best.map(card).join('')}</div></section>
  <section class="sec wrap"><div class="head"><h2>${t('madeIn')}</h2><a href="#c-terroir">${t('terroirArt')}</a></div>
    <div class="grid">${local.map(card).join('')}</div></section>`;
}

const filt = { sort: 'pert', max: '', promo: false };
function listing(title, items, crumbs = '') {
  let list = items.filter(p => (!filt.max || p.price <= +filt.max) && (!filt.promo || p.old));
  const s = { asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, note: (a, b) => b.rating - a.rating, pert: () => 0 }[filt.sort];
  list = [...list].sort(s);
  const sorts = T[lang].sorts;
  return `<div class="wrap">${crumbs}<div class="sec"><h1>${title}</h1>
    <div class="listing">
      <aside class="filters" aria-label="${t('filters')}">
        <label>${t('sortBy')}<select id="fSort">${Object.keys(sorts).map(v => `<option value="${v}" ${filt.sort === v ? 'selected' : ''}>${sorts[v]}</option>`).join('')}</select></label>
        <label>${t('maxPrice')}<input id="fMax" type="number" min="0" inputmode="numeric" placeholder="${t('noLimit')}" value="${esc(filt.max)}"></label>
        <label class="chk"><input id="fPromo" type="checkbox" ${filt.promo ? 'checked' : ''}> ${t('onPromo')}</label>
      </aside>
      <div><p class="count">${t('count', list.length)}</p>
      ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty"><h2>${t('none')}</h2><p>${t('noneP')}</p><a class="btn red" href="#accueil">${t('backHome')}</a></div>`}</div>
    </div></div></div>`;
}

let query = { q: '', cat: '' };
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
function search() {
  const words = norm(query.q).split(/\s+/).filter(Boolean);
  const items = D.products.filter(p => {
    if (query.cat && p.cat !== query.cat) return false;
    const s = D.sellers[p.seller] || {}, c = catOf(p.cat) || {};
    const hay = norm([p.name, p.desc, p.nameAr, p.descAr, c.name, c.nameAr, s.name, s.city, AR.gouvernorats[s.city] || ''].join(' '));
    return words.every(w => hay.includes(w));
  });
  return listing(query.q ? t('results', esc(query.q)) : t('allProducts'), items);
}

const delay = g => !g ? '' : D.grandTunis.includes(g) ? t('tomorrow') : t('later');
const gouvOptions = sel => D.gouvernorats.map(x => `<option value="${x}" ${x === sel ? 'selected' : ''}>${gName(x)}</option>`).join('');
function product(id) {
  const p = byId(id); if (!p) return notFound();
  const c = catOf(p.cat) || { id: p.cat, name: '' }, s = D.sellers[p.seller] || { name: '', city: '', rating: 0 }, g = store.get('gouv', '');
  const similar = D.products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  return `<div class="wrap">${crumb(`<a href="#c-${c.id}">${esc(cName(c))}</a>`)}
  <div class="pdp">
    ${pic(p)}
    <div><h1>${esc(pName(p))}</h1>${stars(p.rating, p.reviews)}
      ${priceHtml(p)}${p.old ? `<p class="ship">${t('save', dt(p.old - p.price))}</p>` : ''}
      <p>${esc(pDesc(p))}</p><h3>${t('specs')}</h3><ul>${pSpecs(p).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="buybox">
      <div class="price">${dt(p.price)}</div>
      <label>${t('deliverTo')}<select id="gouv"><option value="">${t('chooseGouv')}</option>${gouvOptions(g)}</select></label>
      <p id="eta" class="ship">${etaText(g)}</p>
      <p class="${p.stock < 10 ? 'low' : 'instock'}">${p.stock < 10 ? t('low', p.stock) : t('inStock')}</p>
      <label>${t('qty')}<select id="qty">${Array.from({ length: Math.min(p.stock, 10) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
      <button class="btn red" data-add-qty="${p.id}">${t('addCart')}</button>
      <button class="btn" data-buy="${p.id}">${t('buyNow')}</button>
      <p class="seller">${t('soldBy', esc(s.name), esc(gName(s.city)), s.rating)}</p>
    </div>
  </div>
  ${similar.length ? `<section class="sec"><div class="head"><h2>${t('same')}</h2></div><div class="grid">${similar.map(card).join('')}</div></section>` : ''}</div>`;
}
const etaText = g => g ? t('eta', delay(g), gName(g)) : t('etaPick');

function freeBox(sub) {
  if (sub >= D.delivery.freeFrom) return `<div class="free">${t('freeOk')}</div>`;
  return `<div class="free">${t('freeLeft', dt(D.delivery.freeFrom - sub))}<div class="bar-free"><i style="width:${Math.min(100, sub / D.delivery.freeFrom * 100)}%"></i></div></div>`;
}
function summary(btn) {
  const s = totals();
  return `<aside class="panel sum"><h2>${t('summary')}</h2>
    <p><span>${t('subtotal')}</span><span>${dt(s.sub)}</span></p>
    <p><span>${t('shipping')}</span><span>${s.ship ? dt(s.ship) : t('free')}</span></p>
    <p class="tot"><span>${t('total')}</span><span>${dt(s.total)}</span></p>${freeBox(s.sub)}${btn}</aside>`;
}

function cartView() {
  if (!cart.length) return `<div class="wrap"><div class="sec"><div class="empty"><h1>${t('emptyCart')}</h1><p>${t('emptyCartP')}</p><a class="btn red" href="#accueil">${t('startShop')}</a></div></div></div>`;
  return `<div class="wrap cart"><section class="panel"><h1>${t('cart')}</h1>${cart.map(l => {
    const p = byId(l.id);
    return `<div class="line">${pic(p)}<div><a href="#p-${p.id}">${esc(pName(p))}</a><div class="seller">${t('seller', esc(D.sellers[p.seller].name))}</div>
      <div class="qty"><button data-dec="${p.id}" aria-label="${t('minus')}">−</button><output>${l.qty}</output><button data-inc="${p.id}" aria-label="${t('plus')}">+</button><button class="rm" data-rm="${p.id}">${t('remove')}</button></div></div>
      <b>${dt(p.price * l.qty)}</b></div>`;
  }).join('')}</section>${summary(`<a class="btn red" href="#commande">${t('checkout')}</a>`)}</div>`;
}

function checkout() {
  if (!cart.length) { location.hash = 'panier'; return ''; }
  const g = store.get('gouv', ''), me = { name: profile?.full_name, phone: profile?.phone, ...store.get('client', {}) };
  return `<div class="wrap cart"><section class="panel"><h1>${t('shipPay')}</h1>
    <form class="checkout" id="coForm" novalidate>
      <label>${t('fullName')}<input id="coName" autocomplete="name" required value="${esc(me.name || '')}"></label>
      <label>${t('phone')}<input id="coPhone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="${t('phonePh')}" required value="${esc(me.phone || '')}"></label>
      <label>${t('gouv')}<select id="coGouv" required><option value="">${t('choose')}</option>${gouvOptions(g)}</select></label>
      <label>${t('city')}<input id="coCity" autocomplete="address-level2" required value="${esc(me.city || '')}"></label>
      <label class="full">${t('addr')}<textarea id="coAddr" autocomplete="street-address" required placeholder="${t('addrPh')}">${esc(me.addr || '')}</textarea></label>
      <fieldset class="full pay" style="border:0;padding:0;margin:0"><legend><b>${t('payment')}</b></legend>
        <label><input type="radio" name="pay" id="payCod" value="cod" checked> ${t('cod')}</label>
        <label class="soon"><input type="radio" name="pay" id="payCard" value="card" disabled> ${t('card')}</label>
      </fieldset>
      <p class="err full" id="coErr"></p>
      <button class="btn red full" type="submit">${t('confirm', dt(totals().total))}</button>
    </form></section>${summary(`<a href="#panier">${t('editCart')}</a>`)}</div>`;
}

function thanks() {
  const o = store.get('orders', [])[0];
  if (!o) return notFound();
  return `<div class="wrap"><div class="sec panel done"><div class="ok"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></div>
    <h1>${t('thanks', esc(o.name.split(' ')[0]))}</h1><p>${t('thanksP', `<span dir="ltr">${esc(o.ref)}</span>`, dt(o.total), delay(o.gouv), esc(o.city), esc(gName(o.gouv)))}</p>
    ${o.demo ? `<p class="seller">${t('demoOrder')}</p>` : ''}
    <div class="cta" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn red" href="#commandes">${t('seeOrders')}</a><a class="btn ghost" href="#accueil">${t('keepShop')}</a></div></div></div>`;
}

function orders() {
  setTimeout(fillOrders);
  return `<div class="wrap"><div class="sec"><h1>${t('myOrders')}</h1><div class="panel orders" id="ordersBox"><p>${t('loadingOrders')}</p></div></div></div>`;
}
const orderRow = o => `<div class="o"><div><b dir="ltr">${esc(o.ref)}</b> · ${esc(o.date)}<div class="seller">${o.items.map(i => { const p = byId(i.id); return `${i.qty} × ${esc(p ? pName(p) : i.name || t('product'))}`; }).join(isAr() ? '، ' : ', ')}</div></div><div><span class="tag st-${esc(o.status)}">${esc(stLabel(o.status))}</span> <b>${dt(o.total)}</b></div></div>`;
async function fillOrders() {
  const box = $('#ordersBox'); if (!box) return;
  const local = store.get('orders', []);
  let list = local.map(o => ({ ...o, status: o.status || 'new' }));
  if (online) {
    try {
      const byRef = new Map(list.map(o => [o.ref, o]));
      if (session) {
        const { data, error } = await db.from('orders').select('ref,status,total,created_at,order_items(product_id,name,qty)').eq('customer_id', session.user.id).order('created_at', { ascending: false });
        if (error) throw error;
        data.forEach(o => byRef.set(o.ref, { ref: o.ref, status: o.status, total: +o.total, date: new Date(o.created_at).toLocaleDateString('fr-FR'), items: o.order_items.map(i => ({ id: i.product_id, name: i.name, qty: i.qty })) }));
      }
      await Promise.all(list.filter(o => !o.demo && o.phone).map(async o => {
        const { data } = await db.rpc('track_order', { p_ref: o.ref, p_phone: o.phone });
        if (data) byRef.set(o.ref, { ...byRef.get(o.ref), status: data.status, total: +data.total });
      }));
      list = [...byRef.values()];
    } catch (e) { console.warn(e); }
  }
  if (!$('#ordersBox')) return;
  box.innerHTML = list.length ? list.map(orderRow).join('') : `<p>${t('noOrders')}</p><a class="btn red" href="#accueil">${t('startShop')}</a>`;
}

/* ---------- Compte client ---------- */
let authMode = 'login', authMsg = '';
function account() {
  if (!online) return `<div class="wrap"><div class="sec empty"><h1>${t('account')}</h1><p>${t('offline')}</p></div></div>`;
  if (session) {
    const role = profile?.role || 'client';
    return `<div class="wrap"><div class="sec"><div class="panel acc"><h1>${t('hello', esc(profile?.full_name || session.user.email))}</h1>
      <p class="seller">${esc(session.user.email)} · ${T[lang].roleLabel[role]}</p>
      <div class="cta" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="btn red" href="#commandes">${t('myOrders')}</a>
        <a class="btn" href="vendeur/">${t('sellerSpace')}</a>
        ${role === 'admin' ? `<a class="btn" href="admin/">${t('adminSpace')}</a>` : ''}
        <button class="btn ghost" data-logout="1">${t('logout')}</button></div>
      <div class="danger-zone"><p class="seller">${t('delAccInfo')} <a href="confidentialite.html">${t('privacy')}</a></p>
        <button class="btn ghost danger" data-delacc="1">${t('delAcc')}</button></div></div></div></div>`;
  }
  const su = authMode === 'signup';
  return `<div class="wrap"><div class="sec"><div class="panel acc"><h1>${su ? t('signup') : t('login')}</h1><p class="seller">${t('accountWhy')}</p>
    <form class="sellform" id="authForm" novalidate>
      ${su ? `<label>${t('fullName')}<input id="auName" autocomplete="name" required></label>
      <label>${t('phone')}<input id="auPhone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel"></label>` : ''}
      <label>${t('email')}<input id="auEmail" type="email" dir="ltr" autocomplete="email" required></label>
      <label>${t('password')}<input id="auPass" type="password" dir="ltr" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="${t('pwHint')}" required></label>
      <p class="err full" id="auErr">${esc(authMsg)}</p>
      <button class="btn red full" type="submit">${su ? t('signup') : t('login')}</button>
    </form>
    <p>${su ? t('haveAccount') : t('noAccount')} <button class="linkbtn" data-auth-mode="${su ? 'login' : 'signup'}">${su ? t('login') : t('signup')}</button></p>
    <p class="seller"><a href="confidentialite.html">${t('privacy')}</a></p></div></div></div>`;
}
async function loadProfile() {
  profile = null;
  if (session) { const { data } = await db.from('profiles').select('*').eq('id', session.user.id).maybeSingle(); profile = data; }
  const a = $('#accLink'); if (a) a.textContent = session ? (profile?.full_name?.split(' ')[0] || t('account')) : t('login');
}

function sell() {
  return `<section class="sellhero"><div class="wrap"><h1>${t('sellT')}</h1><p>${t('sellP')}</p>
    <div class="cta" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><a class="btn" href="vendeur/">${t('openSeller')}</a></div></div></section>
  <div class="wrap"><div class="steps">${T[lang].steps.map(([b, s]) => `<div><b>${b}</b>${s}</div>`).join('')}</div>
  <p class="panel" style="margin-bottom:32px">${t('sellCta')} <a href="vendeur/">${t('openSeller')}</a></p></div>`;
}

function contactBlock() {
  const c = window.ATLAS_CONFIG?.contact || {};
  if (!c.email && !c.phone) return '';
  return `<h2>${t('contact')}</h2><p dir="ltr" style="text-align:start">${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}${c.email && c.phone ? ' · ' : ''}${c.phone ? `<a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a>` : ''}</p>`;
}
function help() {
  return `<div class="wrap"><div class="sec"><h1>${t('help')}</h1><div class="panel">
    <h2>${t('shipping')}</h2><p>${t('helpShip', D.delivery.fee, D.delivery.freeFrom)}</p>
    <h2>${t('payment')}</h2><p>${t('helpPay')}</p>
    <h2>${t('returns')}</h2><p>${t('helpRet')}</p>
    ${contactBlock()}
    <p><a href="confidentialite.html">${t('privacy')}</a></p>
  </div></div></div>`;
}

const notFound = () => `<div class="wrap"><div class="sec empty"><h1>${t('notFound')}</h1><a class="btn red" href="#accueil">${t('backHome')}</a></div></div>`;

/* ---------- En-tête et pied de page traduits ---------- */
function chrome() {
  const root = document.documentElement;
  root.lang = lang; root.dir = isAr() ? 'rtl' : 'ltr';
  document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  // Hors mode démonstration, le pied de page affiche seulement le copyright.
  const note = document.querySelector('.foot .note'); if (note && online) note.textContent = isAr() ? '© 2026 أطلس.' : '© 2026 Atlas.';
  document.querySelectorAll('[data-t-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.tAria)));
  $('#searchInput').placeholder = t('searchPh');
  $('#langBtn').lang = isAr() ? 'fr' : 'ar';
  $('#accLink').textContent = session ? (profile?.full_name?.split(' ')[0] || t('account')) : t('login');
  $('#catNav').innerHTML = D.categories.map(c => `<a href="#c-${c.id}">${esc(cName(c))}</a>`).join('');
  const sc = $('#searchCat'), v = sc.value;
  sc.innerHTML = `<option value="">${t('all')}</option>` + D.categories.map(c => `<option value="${c.id}">${esc(cName(c))}</option>`).join('');
  sc.value = v;
}

/* ---------- Routeur ---------- */
let current = '';
function render() {
  const h = location.hash.slice(1) || 'accueil';
  let html;
  if (h === 'accueil') html = home();
  else if (h.startsWith('c-')) { const c = catOf(h.slice(2)); html = c ? listing(esc(cName(c)), D.products.filter(p => p.cat === c.id), crumb(esc(cName(c)))) : notFound(); }
  else if (h.startsWith('p-')) html = product(h.slice(2));
  else html = ({ recherche: search, promos: () => listing(t('promos'), promos()), panier: cartView, commande: checkout, merci: thanks, commandes: orders, vendre: sell, aide: help, compte: account }[h] || notFound)();
  if (!html) return;
  view.innerHTML = (db && loaded && !online ? `<p class="banner">${t('demoBanner')}</p>` : '') + html;
  document.querySelectorAll('#catNav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h));
  if (current !== h) { window.scrollTo(0, 0); current = h; }
}
const rerender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

/* ---------- Événements ---------- */
$('#langBtn').addEventListener('click', () => {
  lang = isAr() ? 'fr' : 'ar'; store.set('lang', lang);
  chrome(); rerender();
});
$('#searchForm').addEventListener('submit', e => {
  e.preventDefault();
  query = { q: $('#searchInput').value.trim(), cat: $('#searchCat').value };
  if (location.hash === '#recherche') rerender(); else location.hash = 'recherche';
});

view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.authMode) { authMode = d.authMode; authMsg = ''; rerender(); return; }
  if (d.logout) { db.auth.signOut(); return; }
  if (d.delacc) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = t('delAccSure'); return; }
    b.disabled = true;
    atlasDeleteAccount().then(() => { toast(t('delAccDone')); location.hash = 'accueil'; }).catch(e => { b.disabled = false; toast(atlasError(e, lang)); });
    return;
  }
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
  const el = e.target;
  if (el.id === 'gouv') { store.set('gouv', el.value); $('#eta').textContent = etaText(el.value); }
  if (el.id === 'fSort') { filt.sort = el.value; rerender(); }
  if (el.id === 'fPromo') { filt.promo = el.checked; rerender(); }
  if (el.id === 'fMax') { filt.max = el.value; rerender(); }
});

const phoneOk = v => /^(\+?216)?[2-9]\d{7}$/.test(v.replace(/[\s.-]/g, ''));
view.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  if (e.target.id === 'coForm') {
    const v = id => $('#' + id).value.trim();
    const c = { name: v('coName'), phone: v('coPhone'), gouv: v('coGouv'), city: v('coCity'), addr: v('coAddr') };
    const err = !c.name ? t('errName') : !phoneOk(c.phone) ? t('errPhone') : !c.gouv ? t('errGouv') : !c.city ? t('errCity') : !c.addr ? t('errAddr') : '';
    $('#coErr').textContent = err; if (err) return;
    const now = new Date();
    const o = { ...c, date: now.toLocaleDateString('fr-FR'), items: cart.map(l => ({ ...l })), total: totals().total, status: 'new' };
    if (online) {
      btn.disabled = true; btn.textContent = t('sending');
      try {
        const { data, error } = await atlasTimeout(db.rpc('place_order', { p_items: cart.map(l => ({ id: l.id, qty: l.qty })), p_name: c.name, p_phone: c.phone, p_gouv: c.gouv, p_city: c.city, p_address: c.addr }), 15000);
        if (error) throw error;
        o.ref = data.ref; o.total = +data.total;
      } catch (er) { $('#coErr').textContent = atlasError(er, lang); btn.disabled = false; btn.textContent = t('confirm', dt(totals().total)); loadCatalog(); return; }
    } else {
      o.ref = 'AT-' + now.getFullYear() + '-' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); o.demo = true;
    }
    store.set('orders', [o, ...store.get('orders', [])]);
    store.set('client', { name: c.name, phone: c.phone, city: c.city, addr: c.addr }); store.set('gouv', c.gouv);
    cart = []; saveCart(); location.hash = 'merci';
    if (online) loadCatalog();
  }
  if (e.target.id === 'authForm') {
    const v = id => ($('#' + id)?.value || '').trim();
    const email = v('auEmail'), password = $('#auPass').value;
    if (!/^\S+@\S+\.\S+$/.test(email)) { $('#auErr').textContent = t('email') + ' ?'; return; }
    if (password.length < 6) { $('#auErr').textContent = t('pwHint'); return; }
    btn.disabled = true;
    try {
      if (authMode === 'signup') {
        if (!v('auName')) { $('#auErr').textContent = t('errName'); btn.disabled = false; return; }
        const { data, error } = await db.auth.signUp({ email, password, options: { data: { full_name: v('auName'), phone: v('auPhone') }, emailRedirectTo: location.href.split('#')[0] + '#compte' } });
        if (error) throw error;
        if (!data.session) { authMode = 'login'; authMsg = t('checkEmail'); rerender(); }
      } else {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (er) { $('#auErr').textContent = atlasError(er, lang); btn.disabled = false; }
  }
});

addEventListener('hashchange', render);
chrome();
saveCart();
render();
(async () => {
  if (!db) return;
  await loadCatalog();
  if (online) {
    cart = cart.filter(l => byId(l.id)); saveCart();
    const { data } = await db.auth.getSession(); session = data.session; await loadProfile();
    db.auth.onAuthStateChange(async (_ev, s) => {
      const changed = (s?.user?.id || null) !== (session?.user?.id || null);
      session = s; if (changed) { await loadProfile(); if (['compte', 'commandes', 'commande'].includes(location.hash.slice(1))) rerender(); }
    });
  }
  chrome(); rerender();
})();
}
