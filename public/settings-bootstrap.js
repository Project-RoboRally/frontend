/* Runs before the first paint. Keep display preference validation in sync with lib/settings.ts.
 *
 * @author Anton
 */ 
(() => {
  let raw;
  try {
    raw = localStorage.getItem('roborally.settings');
  } catch (error) {
    console.warn('Could not read saved display settings.', error);
    return;
  }

  let saved = null;
  if (raw !== null) {
    try {
      saved = JSON.parse(raw);
    } catch (error) {
      console.warn('Could not parse saved display settings.', error);
    }
  }

  let font = 'geist-sans';
  let colorScheme = 'industrial';
  if (raw === null) {
    try {
      if (localStorage.getItem('dyslexic-font') === 'true') font = 'open-dyslexic';
      if (localStorage.getItem('colorblind-mode') === 'true') colorScheme = 'colorblind';
    } catch (error) {
      console.warn('Could not read legacy display settings.', error);
    }
  } else if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    if (['geist-sans', 'geist-mono', 'open-dyslexic'].includes(saved.font)) {
      font = saved.font;
    }
    if (saved.colorScheme === 'high-contrast') {
      colorScheme = 'colorblind';
    } else if (['industrial', 'colorblind', 'blueprint'].includes(saved.colorScheme)) {
      colorScheme = saved.colorScheme;
    }
  }

  const root = document.documentElement;
  root.dataset.fontFamily = font;
  root.dataset.colorScheme = colorScheme;
  root.classList.toggle('dyslexic-mode', font === 'open-dyslexic');
  root.classList.toggle('colorblind-mode', colorScheme === 'colorblind');
  root.classList.toggle('blueprint-mode', colorScheme === 'blueprint');
})();
