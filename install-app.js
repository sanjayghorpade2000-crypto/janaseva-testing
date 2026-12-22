/* Install the existing web app. Native prompting remains browser-controlled. */
(() => {
  'use strict';
  let deferred = null, installed = false, busy = false, opened = false, card = null;
  const mode = window.matchMedia('(display-mode: standalone)');
  const copy = {
    en: {
      title: 'Install Namma Killa Galli', caption: 'Keep our community app on your home screen.',
      action: 'Install App', close: 'Close instructions', waiting: 'Waiting for installation…',
      android: ['If you scanned a QR code or opened this from another app, tap the browser menu (⋮) and choose Open in Chrome if shown. Then use Install App here or the Chrome menu.', 'Tap the three-dot menu (⋮) and choose Install app or Add to Home screen.', 'Follow the on-screen instructions. If only Create shortcut appears, you can use it to add a home-screen shortcut.'],
      ios: ['Open this website directly in Safari.', 'Tap Share (the square with an upward arrow), then Add to Home Screen.', 'If shown, enable Open as Web App, then tap Add.'],
      other: ['Open this website in Chrome or Edge.', 'Use the install icon in the address bar or look for the install option in the browser menu.'],
      tip: 'If the option is missing, use a normal browser tab (not an in-app or private browser). Also check whether the app is already installed.',
    },
    kn: {
      title: 'ನಮ್ಮ ಕಿಲ್ಲಾ ಗಲ್ಲಿ ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಿ', caption: 'ನಮ್ಮ ಸಮುದಾಯದ ಆ್ಯಪ್ ಅನ್ನು ನಿಮ್ಮ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ.',
      action: 'ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಿ', close: 'ಸೂಚನೆಗಳನ್ನು ಮುಚ್ಚಿ', waiting: 'ಸ್ಥಾಪನೆಗಾಗಿ ನಿರೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ…',
      android: ['QR ಕೋಡ್ ಮೂಲಕ ಅಥವಾ ಬೇರೆ ಆ್ಯಪ್‌ನಿಂದ ತೆರೆದಿದ್ದರೆ, ಮೆನು (⋮) ಒತ್ತಿ Open in Chrome ಆಯ್ಕೆ ಕಂಡರೆ ಅದನ್ನು ಆಯ್ಕೆಮಾಡಿ. ನಂತರ ಇಲ್ಲಿ ಆ್ಯಪ್ ಸ್ಥಾಪಿಸಿ ಅಥವಾ Chrome ಮೆನು ಬಳಸಿ.', 'ಮೂರು ಚುಕ್ಕೆಗಳ ಮೆನು (⋮) ಒತ್ತಿ, Install app ಅಥವಾ Add to Home screen ಆಯ್ಕೆಮಾಡಿ.', 'ಪರದೆಯ ಮೇಲಿನ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ. Create shortcut ಮಾತ್ರ ಕಂಡರೆ, ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಶಾರ್ಟ್‌ಕಟ್ ಸೇರಿಸಬಹುದು.'],
      ios: ['ಈ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ನೇರವಾಗಿ Safari ನಲ್ಲಿ ತೆರೆಯಿರಿ.', 'Share (ಮೇಲ್ಮುಖ ಬಾಣವಿರುವ ಚೌಕ) ಒತ್ತಿ, Add to Home Screen ಆಯ್ಕೆಮಾಡಿ.', 'Open as Web App ಆಯ್ಕೆ ಕಂಡರೆ ಅದನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ, ನಂತರ Add ಒತ್ತಿ.'],
      other: ['ಈ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು Chrome ಅಥವಾ Edge ನಲ್ಲಿ ತೆರೆಯಿರಿ.', 'ಅಡ್ರೆಸ್ ಬಾರ್‌ನ Install ಐಕಾನ್ ಅಥವಾ ಬ್ರೌಸರ್ ಮೆನುವಿನ Install ಆಯ್ಕೆ ಬಳಸಿ.'],
      tip: 'ಆಯ್ಕೆ ಕಾಣದಿದ್ದರೆ ಸಾಮಾನ್ಯ ಬ್ರೌಸರ್ ಟ್ಯಾಬ್ ಬಳಸಿ (ಇತರ ಆ್ಯಪ್ ಒಳಗಿನ ಅಥವಾ ಖಾಸಗಿ ಬ್ರೌಸರ್ ಬೇಡ). ಆ್ಯಪ್ ಈಗಾಗಲೇ ಸ್ಥಾಪನೆಯಾಗಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.',
    }
  };
  function inApp() {
    // QR scanners and other Android apps can supply an android-app referrer even in a browser tab.
    // Only suppress installation UI when this page actually runs installed.
    return installed || mode.matches || navigator.standalone === true;
  }
  function platform() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    return /Android/i.test(ua) ? 'android' : 'other';
  }
  function sync() {
    if (!card || !card.isConnected) return;
    const t = copy[card.dataset.language];
    card.hidden = inApp();
    const action = card.querySelector('button');
    action.disabled = busy;
    action.textContent = busy ? t.waiting : (opened && !deferred ? t.close : t.action);
    action.setAttribute('aria-expanded', String(opened));
    card.querySelector('.namma-install-help').hidden = !opened;
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    opened = false;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    installed = true; deferred = null; opened = false; busy = false; sync();
  });
  if (mode.addEventListener) mode.addEventListener('change', sync);
  else if (mode.addListener) mode.addListener(sync);
  async function onInstall() {
    if (inApp() || busy) return;
    if (!deferred) { opened = !opened; sync(); return; }
    const prompt = deferred;
    deferred = null; busy = true; opened = false; sync();
    try {
      // Must run inside this user gesture, before any asynchronous work.
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice?.outcome !== 'accepted' && !inApp()) opened = true;
    } catch (_) {
      if (!inApp()) opened = true;
    } finally {
      busy = false; sync();
    }
  }
  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }
  function mount(main, hero, kannada) {
    if (!main) return;
    const previous = main.querySelector('#namma-install-card');
    if (previous) previous.remove();
    card = null;
    if (inApp()) return;
    const lang = kannada ? 'kn' : 'en', t = copy[lang];
    const section = el('section', 'namma-install-card');
    section.id = 'namma-install-card';
    section.dataset.language = lang;
    section.setAttribute('aria-labelledby', 'namma-install-title');
    const top = el('div', 'namma-install-top');
    const icon = el('img', 'namma-install-icon');
    icon.src = './icon-192.png'; icon.alt = ''; icon.width = 52; icon.height = 52;
    const intro = el('div', 'namma-install-intro');
    const title = el('h2', '', t.title); title.id = 'namma-install-title';
    intro.append(title, el('p', '', t.caption));
    const button = el('button', 'namma-install-button', t.action);
    button.type = 'button';
    button.setAttribute('aria-controls', 'namma-install-instructions');
    button.addEventListener('click', onInstall);
    top.append(icon, intro, button);
    const help = el('div', 'namma-install-help');
    help.id = 'namma-install-instructions';
    const steps = el('ol');
    t[platform()].forEach(step => steps.append(el('li', '', step)));
    help.append(steps, el('p', 'namma-install-tip', t.tip));
    section.append(top, help);
    // Keep the install button in the first viewport, immediately above the homepage banner.
    main.prepend(section);
    card = section; sync();
  }
  window.nammaInstall = { mount };
})();
