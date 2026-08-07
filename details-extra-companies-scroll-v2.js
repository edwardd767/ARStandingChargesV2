(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';
  const EXTRA_COMPANIES = [
    {
      code: 'CA006',
      name: 'Grand Meridian Holdings Sdn Bhd',
      type: 'Corporate',
      charges: { 'Rental': 1450.00, 'Electricity': 365.00, 'Service Charges': 135.00 }
    },
    {
      code: 'CA007',
      name: 'Pacific Tours & Travel Sdn Bhd',
      type: 'Travel Agent',
      charges: { 'Rental': 980.00, 'Electricity': 210.00 }
    },
    {
      code: 'CA008',
      name: 'Selangor State Services',
      type: 'Government',
      charges: { 'Rental': 1250.00, 'Water Charges': 175.00, 'Maintenance Charges': 125.00 }
    },
    {
      code: 'CA009',
      name: 'Urban Suites Management',
      type: 'Corporate',
      charges: { 'Rental': 1750.00, 'Electricity': 460.00, 'Maintenance Charges': 190.00 }
    },
    {
      code: 'CA010',
      name: 'Horizon Events & Catering',
      type: 'Others',
      charges: { 'Rental': 720.00, 'Electricity': 185.00, 'Miscellaneous Charges': 95.00 }
    }
  ];

  let doc;
  let win;
  let wrapped = false;

  const money = value => Number(value || 0).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function loadProfiles() {
    try {
      return JSON.parse(win.localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (e) {
      console.error(e);
      return {};
    }
  }

  function saveProfiles(profiles) {
    try {
      win.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch (e) {
      console.error(e);
    }
  }

  function seedExtraProfiles() {
    const profiles = loadProfiles();
    let changed = false;

    EXTRA_COMPANIES.forEach(company => {
      if (!profiles[company.code]) {
        profiles[company.code] = {
          enabled: true,
          charges: { ...company.charges },
          updatedAt: new Date().toISOString()
        };
        changed = true;
      }
    });

    if (changed) saveProfiles(profiles);
  }

  function ensureStyles() {
    if (doc.getElementById('hxDetailsExtraScrollStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxDetailsExtraScrollStyles';
    style.textContent = `
      /* Keep Details header, toolbar and footer fixed while records scroll. */
      #previewModalBg .modal {
        max-height: 88vh !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
      }

      #previewModalBg .modal-head,
      #previewModalBg .details-filter,
      #previewModalBg #detailsEditModeBar,
      #previewModalBg .modal-foot {
        flex: 0 0 auto !important;
      }

      #previewModalBg #previewBody,
      #previewModalBg .modal-body.details-scroll {
        flex: 1 1 auto !important;
        min-height: 0 !important;
        max-height: none !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        scrollbar-gutter: stable;
        padding-right: 10px !important;
      }

      #previewModalBg #previewBody::-webkit-scrollbar,
      #previewModalBg .modal-body.details-scroll::-webkit-scrollbar {
        width: 9px;
      }

      #previewModalBg #previewBody::-webkit-scrollbar-thumb,
      #previewModalBg .modal-body.details-scroll::-webkit-scrollbar-thumb {
        background: #bdbdbd;
        border-radius: 8px;
      }

      #previewModalBg #previewBody::-webkit-scrollbar-track,
      #previewModalBg .modal-body.details-scroll::-webkit-scrollbar-track {
        background: #f4f4f4;
      }

      #previewModalBg .hx-extra-company-card {
        border: 1px solid #e5e5e5;
        border-radius: 4px;
        margin-bottom: 5px !important;
        overflow: hidden;
      }
    `;
    doc.head.appendChild(style);
  }

  function getProfileCharges(code) {
    const profile = loadProfiles()[code];
    if (!profile || !profile.enabled || !profile.charges) return [];
    return Object.entries(profile.charges)
      .map(([name, amount]) => ({ name, amount: Number(amount || 0) }))
      .filter(item => Number.isFinite(item.amount));
  }

  function appendExtraCompanies() {
    const body = doc.getElementById('previewBody');
    if (!body) return;

    body.querySelectorAll('[data-hx-extra-company="1"]').forEach(node => node.remove());

    const keyword = String(doc.getElementById('detailsChargeSearch')?.value || '')
      .trim()
      .toLowerCase();

    EXTRA_COMPANIES.forEach(company => {
      let charges = getProfileCharges(company.code);
      if (!charges.length) return;

      const companyText = `${company.code} ${company.name} ${company.type}`.toLowerCase();
      const companyMatched = !keyword || companyText.includes(keyword);

      if (keyword && !companyMatched) {
        charges = charges.filter(charge =>
          `${charge.name} ${money(charge.amount)}`.toLowerCase().includes(keyword)
        );
      }

      if (!charges.length) return;

      const total = charges.reduce((sum, charge) => sum + charge.amount, 0);
      const items = charges.map((charge, index) => `
        <div class="detail-item">
          <span class="detail-item-name">${index + 1}. ${charge.name}</span>
          <span class="detail-item-actions">
            <span class="detail-item-amount">${money(charge.amount)}</span>
          </span>
        </div>
      `).join('');

      const card = doc.createElement('div');
      card.className = 'detail-card hx-extra-company-card';
      card.dataset.hxExtraCompany = '1';
      card.innerHTML = `
        <div class="detail-head" style="background:#fbf1e6;padding:5px 8px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <strong>${company.code} - ${company.name}</strong>
            <div class="detail-type" style="color:#666;font-size:11px;">${company.type}</div>
          </div>
          <strong>MYR ${money(total)}</strong>
        </div>
        <div class="detail-items">${items}</div>
      `;

      body.appendChild(card);
    });
  }

  function wrapDetailsRenderer() {
    if (wrapped || typeof win.renderPreviewDetails !== 'function') return false;

    const original = win.renderPreviewDetails;
    win.renderPreviewDetails = function (...args) {
      const result = original.apply(this, args);
      setTimeout(appendExtraCompanies, 0);
      return result;
    };

    wrapped = true;
    return true;
  }

  function patch() {
    doc = frame.contentDocument;
    win = frame.contentWindow;
    if (!doc || !win) return;

    ensureStyles();
    seedExtraProfiles();

    if (!wrapDetailsRenderer()) {
      setTimeout(patch, 300);
      return;
    }

    appendExtraCompanies();

    const popup = doc.getElementById('previewModalBg');
    if (popup) {
      const popupObserver = new MutationObserver(() => {
        if (popup.classList.contains('show')) {
          setTimeout(appendExtraCompanies, 0);
        }
      });
      popupObserver.observe(popup, { attributes: true, attributeFilter: ['class'] });
    }
  }

  frame.addEventListener('load', () => setTimeout(patch, 2200));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patch();
    } catch (e) {
      console.error(e);
    }
  }, 3800);
})();
