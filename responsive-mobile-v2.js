(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  let doc;
  let win;
  let observer;
  let applying = false;

  function isMobile() {
    return win.matchMedia('(max-width: 768px)').matches;
  }

  function ensureOverlay() {
    let overlay = doc.getElementById('hxMobileSidebarOverlay');
    if (!overlay) {
      overlay = doc.createElement('div');
      overlay.id = 'hxMobileSidebarOverlay';
      overlay.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(overlay);
    }
    return overlay;
  }

  function setSidebar(open) {
    const body = doc.body;
    const hamburger = doc.querySelector('.hamburger');
    const overlay = ensureOverlay();

    if (isMobile()) {
      body.classList.remove('hx-sidebar-collapsed');
      body.classList.toggle('hx-sidebar-open', !!open);
      overlay.classList.toggle('show', !!open);
      overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (hamburger) hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    } else {
      body.classList.remove('hx-sidebar-open');
      overlay.classList.remove('show');
      overlay.setAttribute('aria-hidden', 'true');
      body.classList.toggle('hx-sidebar-collapsed', !open);
      if (hamburger) hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  }

  function sidebarIsOpen() {
    if (isMobile()) return doc.body.classList.contains('hx-sidebar-open');
    return !doc.body.classList.contains('hx-sidebar-collapsed');
  }

  function toggleSidebar() {
    setSidebar(!sidebarIsOpen());
  }

  function bindSidebar() {
    const hamburger = doc.querySelector('.hamburger');
    const overlay = ensureOverlay();
    if (!hamburger) return;

    hamburger.setAttribute('role', 'button');
    hamburger.setAttribute('tabindex', '0');
    hamburger.setAttribute('aria-label', 'Open or collapse navigation menu');

    if (!hamburger.dataset.hxResponsiveBound) {
      hamburger.dataset.hxResponsiveBound = '1';
      hamburger.removeAttribute('onclick');
      hamburger.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleSidebar();
      }, true);
      hamburger.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleSidebar();
        }
      });
    }

    if (!overlay.dataset.hxResponsiveBound) {
      overlay.dataset.hxResponsiveBound = '1';
      overlay.addEventListener('click', () => setSidebar(false));
    }

    // On phones/tablets, selecting a menu item closes the drawer automatically.
    doc.querySelectorAll('.sidebar .nav-item').forEach(item => {
      if (item.dataset.hxResponsiveBound) return;
      item.dataset.hxResponsiveBound = '1';
      item.addEventListener('click', () => {
        if (isMobile()) setTimeout(() => setSidebar(false), 0);
      });
    });

    // Keep compatibility with any older inline/global function calls.
    win.toggleSidebar = toggleSidebar;
  }

  function labelTable(table) {
    if (!table) return;
    table.classList.add('hx-mobile-card-table');

    const headers = Array.from(table.querySelectorAll('thead th')).map((th, index) => {
      const text = String(th.textContent || '').replace(/\s+/g, ' ').trim();
      return text || (index === 0 ? 'Select' : '');
    });

    table.querySelectorAll('tbody tr').forEach(row => {
      Array.from(row.children).forEach((cell, index) => {
        if (cell.tagName !== 'TD') return;
        if (cell.hasAttribute('colspan')) {
          cell.dataset.hxLabel = '';
          return;
        }
        cell.dataset.hxLabel = headers[index] || '';
      });
    });
  }

  function enhanceTables() {
    if (applying) return;
    applying = true;
    try {
      doc.querySelectorAll(
        '.debtor-table, .generated-table, .charge-table, .standing-value-table, #bulkPreviewBox table'
      ).forEach(labelTable);
    } finally {
      applying = false;
    }
  }

  function ensureStyles() {
    if (doc.getElementById('hxResponsiveMobileStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxResponsiveMobileStyles';
    style.textContent = `
      /* =========================================================
         HotelX V2 responsive shell + collapsible navigation
         ========================================================= */
      .sidebar,
      .main {
        transition: transform .24s ease, margin-left .24s ease, width .24s ease;
      }

      .hamburger {
        display:inline-flex !important;
        align-items:center;
        justify-content:center;
        min-width:34px;
        min-height:34px;
        border-radius:4px;
        user-select:none;
      }
      .hamburger:hover { background:#f5f5f5; }
      .hamburger:focus-visible {
        outline:2px solid #ff9800;
        outline-offset:2px;
      }

      #hxMobileSidebarOverlay {
        display:none;
      }

      @media (min-width: 769px) {
        body.hx-sidebar-collapsed .sidebar {
          transform:translateX(-105%) !important;
        }
        body.hx-sidebar-collapsed .main {
          margin-left:0 !important;
          width:100% !important;
        }
      }

      /* =========================================================
         Mobile / tablet layout
         ========================================================= */
      @media (max-width: 768px) {
        html, body {
          width:100% !important;
          max-width:100% !important;
          overflow-x:hidden !important;
          background:#f3f3f3 !important;
        }

        body { font-size:14px; }

        .topbar {
          height:56px !important;
          min-height:56px !important;
          padding:0 12px !important;
          z-index:1000 !important;
        }
        .hamburger {
          font-size:25px !important;
          margin-right:10px !important;
          width:36px !important;
          height:36px !important;
        }
        .brand {
          font-size:20px !important;
          line-height:1 !important;
        }

        .layout {
          display:block !important;
          padding-top:56px !important;
          min-height:100dvh !important;
          width:100% !important;
        }

        .sidebar {
          position:fixed !important;
          top:56px !important;
          left:0 !important;
          bottom:0 !important;
          width:min(82vw, 280px) !important;
          max-height:none !important;
          padding:10px 0 !important;
          transform:translateX(-105%) !important;
          z-index:1002 !important;
          box-shadow:8px 0 24px rgba(0,0,0,.18) !important;
          overflow-y:auto !important;
          background:#fff !important;
        }
        body.hx-sidebar-open .sidebar {
          transform:translateX(0) !important;
        }

        #hxMobileSidebarOverlay {
          position:fixed;
          inset:56px 0 0 0;
          z-index:1001;
          background:rgba(0,0,0,.38);
          display:none;
        }
        #hxMobileSidebarOverlay.show { display:block; }

        .sidebar .nav-item {
          margin:4px 8px !important;
          padding:13px 14px !important;
          border-radius:5px !important;
          min-height:48px;
        }
        .sidebar .nav-item.active {
          border:1px solid #f1a44f !important;
          background:#fff4eb !important;
        }

        .main {
          margin-left:0 !important;
          width:100% !important;
          max-width:100% !important;
          padding:12px !important;
          overflow-x:hidden !important;
        }

        .banner {
          min-height:70px !important;
          margin-bottom:12px !important;
          padding:12px !important;
          border-radius:5px !important;
          flex-direction:row !important;
          align-items:center !important;
        }
        .banner-left {
          width:100% !important;
          min-width:0 !important;
        }
        .banner .small { font-size:10px !important; }
        .banner .big { font-size:15px !important; }
        .crumb {
          font-size:11px !important;
          white-space:normal !important;
          line-height:1.3 !important;
        }
        .back-btn {
          width:34px !important;
          height:34px !important;
          flex:0 0 34px !important;
        }

        .page-title {
          margin:16px 2px 12px !important;
        }
        .page-title h1 {
          font-size:28px !important;
          line-height:1.15 !important;
          margin-bottom:5px !important;
        }
        .page-title p { font-size:13px !important; }

        .card, .menu-card {
          width:100% !important;
          max-width:100% !important;
          margin-bottom:12px !important;
          border-radius:7px !important;
        }
        .card-body { padding:14px !important; }
        .menu-card {
          padding:14px !important;
          gap:10px !important;
        }
        .menu-left { min-width:0 !important; }
        .menu-title { font-size:14px !important; }
        .menu-sub {
          font-size:11px !important;
          line-height:1.35 !important;
          white-space:normal !important;
        }
        .menu-icon {
          width:34px !important;
          height:34px !important;
          flex:0 0 34px !important;
        }
        .menu-icon img { width:28px !important; height:28px !important; }
        .arrow { font-size:24px !important; }

        .form-grid,
        .filters-row,
        .grid-2,
        .one-col {
          display:grid !important;
          grid-template-columns:minmax(0,1fr) !important;
          gap:12px !important;
          width:100% !important;
        }
        .wide { grid-column:auto !important; }
        .field { min-width:0 !important; width:100% !important; }
        .field label {
          margin-bottom:7px !important;
          font-size:12px !important;
        }
        .input, .select {
          width:100% !important;
          height:42px !important;
          font-size:15px !important;
        }
        .date-input-wrap { width:100% !important; }
        .date-picker-btn {
          width:38px !important;
          height:38px !important;
        }
        .date-picker-btn img.hx-calendar-field-icon {
          width:27px !important;
          height:24px !important;
        }

        .filters-row .orange-btn,
        .filters-row .ghost-btn {
          width:100% !important;
          height:42px !important;
        }

        .summary {
          padding:14px !important;
          gap:12px !important;
          flex-direction:column !important;
          align-items:stretch !important;
        }
        .summary-left {
          width:100% !important;
          display:grid !important;
          grid-template-columns:repeat(2,minmax(0,1fr)) !important;
          gap:10px !important;
        }
        .summary-item {
          min-width:0 !important;
          width:100% !important;
          padding:10px !important;
          border:1px solid #eee !important;
          border-radius:6px !important;
          background:#fff !important;
        }
        .label-small { font-size:11px !important; }
        .value-big { font-size:17px !important; }
        .summary > div:last-child {
          width:100% !important;
          display:grid !important;
          grid-template-columns:1fr !important;
          gap:8px !important;
        }
        .summary > div:last-child button { width:100% !important; }

        .section-title { padding:16px 14px 7px !important; }
        .section-title h2 { font-size:20px !important; }
        .section-title p { font-size:12px !important; }

        .table-wrap {
          width:100% !important;
          max-width:100% !important;
          overflow-x:visible !important;
        }

        /* Convert key application tables into stacked mobile cards. */
        table.hx-mobile-card-table {
          display:block !important;
          width:100% !important;
          min-width:0 !important;
          table-layout:auto !important;
          border-collapse:separate !important;
        }
        table.hx-mobile-card-table thead { display:none !important; }
        table.hx-mobile-card-table tbody { display:block !important; width:100% !important; }
        table.hx-mobile-card-table tr {
          display:block !important;
          width:100% !important;
          margin:0 0 10px !important;
          padding:8px 12px !important;
          border:1px solid #e6e6e6 !important;
          border-radius:7px !important;
          background:#fff !important;
          box-shadow:0 1px 3px rgba(0,0,0,.04);
        }
        table.hx-mobile-card-table td {
          display:grid !important;
          grid-template-columns:minmax(105px, 40%) minmax(0, 1fr) !important;
          align-items:center !important;
          gap:10px !important;
          width:100% !important;
          min-width:0 !important;
          height:auto !important;
          padding:7px 0 !important;
          border-bottom:1px solid #f0f0f0 !important;
          text-align:right !important;
          white-space:normal !important;
          overflow:visible !important;
          text-overflow:clip !important;
          word-break:break-word !important;
        }
        table.hx-mobile-card-table td:last-child { border-bottom:none !important; }
        table.hx-mobile-card-table td::before {
          content:attr(data-hx-label);
          display:block;
          text-align:left !important;
          color:#777;
          font-size:11px;
          font-weight:700;
          line-height:1.2;
        }
        table.hx-mobile-card-table td[colspan] {
          display:block !important;
          text-align:center !important;
          padding:16px 8px !important;
        }
        table.hx-mobile-card-table td[colspan]::before { display:none !important; }
        table.hx-mobile-card-table td .checkbox {
          margin-left:auto !important;
          margin-right:0 !important;
        }
        table.hx-mobile-card-table td.amount { text-align:right !important; }

        .generated-actions {
          display:grid !important;
          grid-template-columns:1fr !important;
          gap:8px !important;
          padding:12px 14px 16px !important;
        }
        .generated-actions button { width:100% !important; min-width:0 !important; }

        /* Debtor profile Standing Charge setup */
        .debtor-standing-area { padding-bottom:20px !important; }
        .debtor-options-row {
          display:flex !important;
          flex-direction:column !important;
          align-items:stretch !important;
          gap:5px !important;
        }
        .debtor-option { width:100% !important; min-height:38px !important; }
        .standing-charge-select {
          width:100% !important;
          max-width:100% !important;
          margin:4px 0 0 !important;
        }
        .standing-charge-display { width:100% !important; }
        .standing-charge-panel {
          width:100% !important;
          min-width:0 !important;
          max-height:230px !important;
          overflow-y:auto !important;
        }
        .standing-value-card { width:100% !important; max-width:100% !important; }
        .standing-value-header {
          align-items:flex-start !important;
          flex-direction:column !important;
          padding:12px !important;
        }
        .standing-value-footer {
          flex-direction:column !important;
          align-items:stretch !important;
          padding:12px !important;
        }
        .standing-value-footer button { width:100% !important; }

        /* All modals fit inside the phone viewport. */
        .modal-bg {
          padding:6px !important;
          align-items:center !important;
        }
        .modal,
        .share-modal,
        .confirm-modal,
        .bulk-modal,
        .adv-charge-modal,
        .detail-rate-modal {
          width:100% !important;
          max-width:100% !important;
          max-height:96dvh !important;
          border-radius:9px !important;
        }
        .modal-head, .modal-foot { padding:11px 12px !important; }
        .modal-body { padding:12px !important; }
        .modal-foot {
          display:grid !important;
          grid-template-columns:1fr !important;
          gap:8px !important;
        }
        .modal-foot button { width:100% !important; }

        /* Details popup: fixed controls + scrollable company list. */
        #previewModalBg {
          padding:5px !important;
        }
        #previewModalBg .modal {
          width:100% !important;
          max-height:96dvh !important;
          min-height:0 !important;
          overflow:hidden !important;
        }
        #previewModalBg .modal-head {
          min-height:44px !important;
          flex:0 0 auto !important;
        }
        #previewModalBg .details-filter {
          display:grid !important;
          grid-template-columns:minmax(0,1fr) 42px minmax(0,1fr) !important;
          gap:7px !important;
          padding:8px !important;
          flex:0 0 auto !important;
        }
        #previewModalBg .details-filter .input {
          grid-column:1 / -1 !important;
          width:100% !important;
          height:38px !important;
        }
        #previewModalBg .details-filter .edit-rates-btn {
          grid-column:1 !important;
          width:100% !important;
          min-width:0 !important;
          padding:0 8px !important;
          font-size:12px !important;
        }
        #previewModalBg .details-filter .advance-search-btn {
          grid-column:2 !important;
          width:42px !important;
          min-width:42px !important;
        }
        #previewModalBg .details-filter .bulk-update-btn {
          grid-column:3 !important;
          width:100% !important;
          min-width:0 !important;
          padding:0 7px !important;
          font-size:11px !important;
        }
        #detailsEditModeBar {
          padding:8px !important;
          flex-direction:column !important;
          align-items:stretch !important;
          gap:8px !important;
        }
        #detailsEditModeBar .edit-mode-actions {
          width:100% !important;
          display:grid !important;
          grid-template-columns:1fr 1fr !important;
        }
        #detailsEditModeBar .edit-mode-actions button { width:100% !important; }
        #previewModalBg #previewBody,
        #previewModalBg .modal-body.details-scroll {
          flex:1 1 auto !important;
          min-height:0 !important;
          overflow-y:auto !important;
          overflow-x:hidden !important;
          padding:6px !important;
          -webkit-overflow-scrolling:touch;
        }
        #previewModalBg .detail-card { margin-bottom:7px !important; }
        #previewModalBg .detail-head {
          padding:7px 8px !important;
          gap:5px !important;
        }
        #previewModalBg .detail-head strong { font-size:12px !important; }
        #previewModalBg .detail-head > strong:last-child {
          margin-left:auto !important;
          font-size:12px !important;
        }
        #previewModalBg .detail-type { font-size:10px !important; }
        #previewModalBg .detail-items { padding:3px 7px 4px !important; }
        #previewModalBg .detail-item {
          min-height:31px !important;
          gap:6px !important;
          font-size:11px !important;
        }
        #previewModalBg .detail-item-name {
          white-space:normal !important;
          overflow:visible !important;
          text-overflow:clip !important;
        }
        #previewModalBg .detail-item-actions { flex:0 0 auto !important; }
        #previewModalBg .hx-edit-rate-input,
        #previewModalBg .edit-rate-inline-input {
          width:112px !important;
          height:30px !important;
          font-size:12px !important;
        }
        #previewModalBg .modal-foot {
          flex:0 0 auto !important;
          display:flex !important;
          justify-content:flex-end !important;
          padding:7px 8px !important;
        }
        #previewModalBg .modal-foot button {
          width:auto !important;
          min-width:86px !important;
        }

        /* Bulk update and advanced search mobile forms */
        #bulkUpdateModalBg .bulk-modal {
          width:100% !important;
          max-width:100% !important;
          max-height:95dvh !important;
        }
        #bulkUpdateModalBg .bulk-body { padding:12px !important; }
        .bulk-grid { grid-template-columns:1fr !important; gap:12px !important; }
        .bulk-foot {
          display:grid !important;
          grid-template-columns:1fr !important;
          gap:8px !important;
          padding:10px 12px !important;
        }
        .bulk-foot button { width:100% !important; }
        .bulk-preview .table-wrap { overflow-x:auto !important; }
        .bulk-preview table { min-width:650px !important; }

        /* Custom Invoice Date calendar fits phones without changing its look. */
        #hxInvoiceCalendar {
          width:min(309px, calc(100vw - 12px)) !important;
          max-width:calc(100vw - 12px) !important;
          max-height:calc(100dvh - 16px) !important;
        }
      }

      @media (max-width: 420px) {
        .main { padding:9px !important; }
        .page-title h1 { font-size:25px !important; }
        .summary-left { grid-template-columns:1fr !important; }
        table.hx-mobile-card-table td {
          grid-template-columns:minmax(92px, 38%) minmax(0,1fr) !important;
          gap:7px !important;
        }
        #previewModalBg .details-filter {
          grid-template-columns:minmax(0,1fr) 38px minmax(0,1.18fr) !important;
        }
        #previewModalBg .details-filter .advance-search-btn {
          width:38px !important;
          min-width:38px !important;
        }
      }
    `;
    doc.head.appendChild(style);
  }

  function applyResponsiveEnhancements() {
    if (!doc || !win) return;
    ensureStyles();
    ensureOverlay();
    bindSidebar();
    enhanceTables();
  }

  function patch() {
    doc = frame.contentDocument;
    win = frame.contentWindow;
    if (!doc || !win) return;

    applyResponsiveEnhancements();

    // Start with desktop navigation open, mobile navigation closed.
    if (isMobile()) setSidebar(false);
    else setSidebar(true);

    win.addEventListener('resize', () => {
      if (isMobile()) {
        doc.body.classList.remove('hx-sidebar-collapsed');
        setSidebar(false);
      } else {
        doc.body.classList.remove('hx-sidebar-open');
        ensureOverlay().classList.remove('show');
      }
      enhanceTables();
    });

    if (observer) observer.disconnect();
    observer = new MutationObserver(() => {
      if (applying) return;
      setTimeout(applyResponsiveEnhancements, 0);
    });
    observer.observe(doc.body, { childList:true, subtree:true });
  }

  frame.addEventListener('load', () => setTimeout(patch, 2600));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patch();
    } catch (e) {
      console.error(e);
    }
  }, 4600);
})();
