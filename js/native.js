// Réglages propres aux applications Android et iPhone (Capacitor). Sans effet dans un navigateur.
(() => {
  const C = window.Capacitor;
  if (!C?.isNativePlatform?.()) return;
  document.documentElement.classList.add('native');
  const { App, StatusBar, SplashScreen } = C.Plugins;
  // Bouton retour d'Android : page précédente, ou fermeture de l'application sur l'accueil.
  App?.addListener('backButton', ({ canGoBack }) => (canGoBack && history.length > 1) ? history.back() : App.exitApp());
  StatusBar?.setStyle({ style: 'DARK' }).catch(() => {});
  if (C.getPlatform() === 'android') StatusBar?.setBackgroundColor({ color: document.querySelector('meta[name=theme-color]')?.content || '#e70013' }).catch(() => {});
  addEventListener('load', () => SplashScreen?.hide().catch(() => {}));
})();
