(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  let doc;
  let win;
  let observer;
  let lastActiveScreen = '';

  const CITY_ACCOUNT_SCREENS = new Set([
    'cityLedger',
    'setup',
    'debtorProfile',
    'monthlyInvoice'
  ]);

  const HOTEL_SETTINGS_SCREENS = new Set([
    'hotelSettings',
    'departmentList',
    'incidentalCharges',
    'chargeItemEdit'
  ]);

  function ensureStyles() {
    if (doc.getElementById('hxDesktopDensityNavStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxDesktopDensityNavStyles';
    style.textContent = `
      /* =========================================================
         Desktop density refinement for normal 100% browser zoom
         ========================================================= */
      @media (min-width: 769px) {
        body {
          font-size: 14px !important;
        }

        .topbar {
          height: 54px !important;
          min-height: 54px !important;
          padding: 0 14px !important;
        }

        .hamburger {
          width: 32px !important;
          height: 32px !important;
          min-width: 32px !important;
          min-height: 32px !important;
          margin-right: 12px !important;
          font-size: 25px !important;
        }

        .brand {
          font-size: 21px !important;
          line-height: 1 !important;
        }

        .layout {
          padding-top: 54px !important;
        }

        .sidebar {
          width: 220px !important;
          top: 54px !important;
          padding: 8px 0 !important;
        }

        .sidebar .nav-item {
          min-height: 42px !important;
          padding: 10px 14px !important;
          gap: 8px !important;
          font-size: 14px !important;
        }

        .sidebar .nav-item.active,
        .sidebar .nav-item:hover {
          margin: 4px 8px !important;
        }

        .main {
          margin-left: 220px !important;
          width: calc(100% - 220px) !important;
          padding: 18px !important;
        }

        body.hx-sidebar-collapsed .main {
          margin-left: 0 !important;
          width: 100% !important;
        }

        .banner {
          min-height: 68px !important;
          padding: 11px 15px !important;
          margin-bottom: 14px !important;
        }

        .banner .small {
          font-size: 10px !important;
        }

        .banner .big {
          font-size: 16px !important;
        }

        .crumb {
          margin-top: 5px !important;
          font-size: 12px !important;
        }

        .back-btn {
          width: 34px !important;
          height: 34px !important;
          font-size: 21px !important;
        }

        .page-title {
          margin: 18px 0 13px !important;
        }

        .page-title h1 {
          font-size: 30px !important;
          margin-bottom: 5px !important;
        }

        .page-title p {
          font-size: 14px !important;
        }

        .card,
        .menu-card {
          margin-bottom: 14px !important;
        }

        .card-body {
          padding: 18px !important;
        }

        .menu-card {
          min-height: 72px !important;
          padding: 13px 16px !important;
        }

        .menu-left {
          gap: 13px !important;
        }

        .menu-icon {
          width: 32px !important;
          height: 32px !important;
          font-size: 22px !important;
        }

        .menu-icon img {
          width: 27px !important;
          height: 27px !important;
        }

        .menu-title {
          font-size: 15px !important;
          margin-bottom: 2px !important;
        }

        .menu-sub {
          font-size: 12px !important;
        }

        .arrow {
          font-size: 24px !important;
        }

        .field label {
          margin-bottom: 7px !important;
          font-size: 12px !important;
        }

        .input,
        .select {
          height: 38px !important;
          font-size: 14px !important;
        }

        .orange-btn,
        .ghost-btn {
          height: 38px !important;
          padding: 0 16px !important;
          font-size: 12px !important;
        }

        th,
        td {
          padding: 10px !important;
          font-size: 13px !important;
        }

        .summary {
          padding: 15px 18px !important;
        }

        .summary-item {
          min-width: 145px !important;
        }

        .label-small {
          font-size: 11px !important;
        }

        .value-big {
          font-size: 18px !important;
        }

        .section-title {
          padding: 16px 18px 7px !important;
        }

        .section-title h2 {
          font-size: 20px !important;
        }

        .section-title p {
          font-size: 12px !important;
        }
      }

      /* Active menu should always represent the current module. */
      .sidebar .nav-item.hx-module-active {
        margin: 4px 8px !important;
        border: 1px solid #f1a44f !important;
        border-radius: 4px !important;
        color: #f57c00 !important;
        font-weight: 700 !important;
        background: #fff4eb !important;
      }
    `;
    doc.head.appendChild(style);
  }

  function findModuleNavItems() {
    const items = Array.from(doc.querySelectorAll('.sidebar .nav-item'));
    return {
      city: items.find(item => /City Account/i.test(item.textContent || '')) || null,
      hotel: items.find(item => /Hotel Settings/i.test(item.textContent || '')) || null,
      all: items
    };
  }

  function getActiveScreenId() {
    return doc.querySelector('.screen.active')?.id || '';
  }

  function updateActiveNavigation(screenId = getActiveScreenId()) {
    const nav = findModuleNavItems();
    if (!nav.city && !nav.hotel) return;

    nav.all.forEach(item => {
      item.classList.remove('active');
      item.classList.remove('hx-module-active');
      item.removeAttribute('aria-current');
    });

    let target = null;
    if (HOTEL_SETTINGS_SCREENS.has(screenId)) target = nav.hotel;
    else if (CITY_ACCOUNT_SCREENS.has(screenId)) target = nav.city;

    if (target) {
      target.classList.add('active', 'hx-module-active');
      target.setAttribute('aria-current', 'page');
    }

    lastActiveScreen = screenId;
  }

  function bindNavigationClicks() {
    const nav = findModuleNavItems();

    if (nav.city && !nav.city.dataset.hxActiveNavBound) {
      nav.city.dataset.hxActiveNavBound = '1';
      nav.city.addEventListener('click', () => {
        setTimeout(() => updateActiveNavigation(getActiveScreenId()), 0);
      });
    }

    if (nav.hotel && !nav.hotel.dataset.hxActiveNavBound) {
      nav.hotel.dataset.hxActiveNavBound = '1';
      nav.hotel.addEventListener('click', () => {
        setTimeout(() => updateActiveNavigation(getActiveScreenId()), 0);
      });
    }
  }

  function wrapShowScreen() {
    if (typeof win.showScreen !== 'function' || win.showScreen.__hxNavWrapped) return;

    const original = win.showScreen;
    const wrapped = function (id, ...args) {
      const result = original.call(this, id, ...args);
      setTimeout(() => updateActiveNavigation(id || getActiveScreenId()), 0);
      return result;
    };
    wrapped.__hxNavWrapped = true;
    win.showScreen = wrapped;
  }

  function observeScreenChanges() {
    if (observer) observer.disconnect();

    observer = new MutationObserver(() => {
      const active = getActiveScreenId();
      if (active && active !== lastActiveScreen) {
        updateActiveNavigation(active);
      }
      bindNavigationClicks();
      wrapShowScreen();
    });

    const main = doc.querySelector('.main') || doc.body;
    observer.observe(main, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  function patch() {
    doc = frame.contentDocument;
    win = frame.contentWindow;
    if (!doc || !win) return false;

    ensureStyles();
    bindNavigationClicks();
    wrapShowScreen();
    updateActiveNavigation();
    observeScreenChanges();
    return true;
  }

  function patchImmediately() {
    try {
      if (patch()) return;
    } catch (error) {
      console.error(error);
    }

    requestAnimationFrame(() => {
      try { patch(); } catch (error) { console.error(error); }
    });
  }

  frame.addEventListener('load', patchImmediately, { once: false });

  // If the iframe has already loaded before this enhancement script arrives,
  // apply the compact layout immediately instead of waiting several seconds.
  patchImmediately();
})();
