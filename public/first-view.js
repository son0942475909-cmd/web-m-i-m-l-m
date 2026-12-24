// Start the actual responsive camera request while React is downloading.
// A shared stop, saved data mode, hidden hero or another route must not load this scene.
(() => {
  if (location.pathname !== '/' || !['', '#top', '#tham-quan', '#tham-quan/toan-canh'].includes(location.hash)) return;
  try {
    const settings = JSON.parse(localStorage.getItem('my-lam.tour.settings') || '{}');
    if (settings.saveData ?? navigator.connection?.saveData) return;
    const { siteConfig } = JSON.parse(localStorage.getItem('vml_public_prefs_v1') || '{}');
    if (siteConfig) {
      const first = siteConfig.sectionOrder.find(key =>
        key !== 'header' && !siteConfig.hiddenSections.includes(key));
      if (first !== 'hero') return;
    }
  } catch {
    // Storage may be unavailable. Leave selection to the camera.
    return;
  }
  const link = document.createElement('link');
  if (!('imageSrcset' in link)) return;
  link.rel = 'preload';
  link.as = 'image';
  link.type = 'image/avif';
  link.fetchPriority = 'high';
  link.imageSizes = document.currentScript.dataset.sizes;
  link.imageSrcset = document.currentScript.dataset.srcset;
  document.head.append(link);
})();
