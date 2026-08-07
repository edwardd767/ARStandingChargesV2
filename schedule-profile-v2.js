(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';

  const demoDebtors = [
    { code:'CA001', name:'ABC Travel Sdn Bhd', type:'Travel Agent' },
    { code:'CA002', name:'Cheras Corporate Account', type:'Corporate' },
    { code:'CA003', name:'Metro Event Services', type:'Government' },
    { code:'CA004', name:'Paradise Business Club', type:'Corporate' },
    { code:'CA005', name:'Sunrise Leisure Club', type:'Others' }
  ];

  const defaultProfiles = {
    CA001: { enabled:true, charges:{ 'Rental':1000.00, 'Electricity':280.00, 'Service Charges':120.00 } },
    CA002: { enabled:true, charges:{ 'Rental':1200.00, 'Electricity':350.00 } },
    CA003: { enabled:true, charges:{ 'Rental':900.00, 'Water Charges':150.00 } },
    CA004: { enabled:true, charges:{ 'Rental':1600.00, 'Electricity':420.00, 'Maintenance Charges':180.00 } },
    CA005: { enabled:true, charges:{ 'Rental':800.00, 'Electricity':240.00, 'Miscellaneous Charges':60.00 } }
  };

  function readProfiles(storage = window.localStorage) {
    try {
      return JSON.parse(storage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (e) {
      console.error(e);
      return {};
    }
  }

  function writeProfiles(profiles, storage = window.localStorage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch (e) {
      console.error(e);
    }
  }

  // This prototype represents the requirement that every eligible debtor has
  // Standing Charges predefined at Debtor Profile. Existing saved profiles are
  // never overwritten.
  const seededProfiles = readProfiles();
  Object.keys(defaultProfiles).forEach(code => {
    if (!seededProfiles[code]) {
      seededProfiles[code] = {
        ...defaultProfiles[code],
        updatedAt: new Date().toISOString()
      };
    }
  });
  writeProfiles(seededProfiles);

  const state = {
    visibleDebtors: [...demoDebtors],
    selectedCodes: new Set(demoDebtors.map(d => d.code)),
    generatedInvoices: [],
    selectedGeneratedInvoices: new Set(),
    previewSelectedDebtors: [],
    currentBatchNo: 0,
    sortKey: null,
    sortDirection: 'asc'
  };

  function patchApp() {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) return;

    const money = value => Number(value || 0).toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    function getProfiles() {
      return readProfiles(win.localStorage);
    }

    function getProfile(debtorCode) {
      const profiles = getProfiles();
      return profiles[debtorCode] || null;
    }

    function getChargeEntries(debtorCode) {
      const profile = getProfile(debtorCode);
      if (!profile || !profile.enabled || !profile.charges) return [];
      return Object.entries(profile.charges)
        .map(([name, amount]) => ({ name, amount:Number(amount || 0) }))
        .filter(item => Number.isFinite(item.amount));
    }

    function getDebtorTotal(debtorCode) {
      return getChargeEntries(debtorCode).reduce((sum, item) => sum + item.amount, 0);
    }

    function isEligible(debtor) {
      const profile = getProfile(debtor.code);
      return !!(profile && profile.enabled && profile.charges && Object.keys(profile.charges).length);
    }

    // Sidebar: keep only City Account and Hotel Settings.
    doc.querySelectorAll('.sidebar .nav-item').forEach(item => {
      const label = (item.textContent || '').replace(/\s+/g, ' ').trim();
      if (!label.includes('City Account') && !label.includes('Hotel Settings')) {
        item.remove();
      }
    });

    // Remove the manually entered Charge Item card from Schedule Standing Charges.
    const monthlyInvoice = doc.getElementById('monthlyInvoice');
    if (monthlyInvoice) {
      Array.from(monthlyInvoice.querySelectorAll(':scope > section.card')).forEach(card => {
        const head = card.querySelector('.charge-head');
        if (head && (head.textContent || '').includes('Charge Item')) {
          card.remove();
        }
      });
    }

    // Details is now profile-driven, so rate maintenance remains at Debtor Profile.
    doc.querySelector('.details-filter .advance-search-btn')?.remove();
    doc.querySelector('.details-filter .bulk-update-btn')?.remove();

    const profileNoteStyle = doc.createElement('style');
    profileNoteStyle.textContent = `
      #monthlyInvoice .profile-source-note {
        margin: 0 0 14px;
        padding: 10px 14px;
        border: 1px solid #ffd1b0;
        border-radius: 5px;
        background: #fff8f2;
        color: #8a4a10;
        font-size: 13px;
      }
    `;
    doc.head.appendChild(profileNoteStyle);

    // Add a compact explanation above the debtor filters, replacing the removed manual section.
    if (monthlyInvoice && !doc.getElementById('profileSourceNote')) {
      const filterCard = Array.from(monthlyInvoice.querySelectorAll(':scope > section.card'))
        .find(card => card.querySelector('#filterCode'));
      if (filterCard) {
        const note = doc.createElement('div');
        note.id = 'profileSourceNote';
        note.className = 'profile-source-note';
        note.textContent = 'Standing Charges and amounts are retrieved automatically from each Debtor Profile.';
        filterCard.parentNode.insertBefore(note, filterCard);
      }
    }

    win.renderDebtors = function () {
      const tbody = doc.getElementById('debtorRows');
      if (!tbody) return;

      if (!state.visibleDebtors.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty">No eligible debtor found.</td></tr>';
      } else {
        tbody.innerHTML = state.visibleDebtors.map(d => `
          <tr>
            <td><span class="checkbox ${state.selectedCodes.has(d.code) ? 'checked' : ''}" onclick="toggleDebtor('${d.code}')">${state.selectedCodes.has(d.code) ? '✓' : ''}</span></td>
            <td>${d.code}</td>
            <td>${d.name}</td>
            <td>${d.type}</td>
            <td class="amount">${money(getDebtorTotal(d.code))}</td>
          </tr>
        `).join('');
      }

      const checkAll = doc.getElementById('checkAll');
      if (checkAll) {
        const allChecked = state.visibleDebtors.length > 0 && state.visibleDebtors.every(d => state.selectedCodes.has(d.code));
        checkAll.className = 'checkbox ' + (allChecked ? 'checked' : '');
        checkAll.textContent = allChecked ? '✓' : '';
      }

      win.updateSummary();
    };

    win.toggleDebtor = function (code) {
      if (state.selectedCodes.has(code)) state.selectedCodes.delete(code);
      else state.selectedCodes.add(code);
      win.renderDebtors();
    };

    win.toggleAll = function () {
      const allChecked = state.visibleDebtors.length > 0 && state.visibleDebtors.every(d => state.selectedCodes.has(d.code));
      if (allChecked) state.selectedCodes.clear();
      else state.selectedCodes = new Set(state.visibleDebtors.map(d => d.code));
      win.renderDebtors();
    };

    win.loadDebtors = function () {
      const code = (doc.getElementById('filterCode')?.value || '').trim().toLowerCase();
      const name = (doc.getElementById('filterName')?.value || '').trim().toLowerCase();
      const type = (doc.getElementById('filterType')?.value || '').trim().toLowerCase();

      state.visibleDebtors = demoDebtors.filter(d => {
        if (!isEligible(d)) return false;
        const codeOk = !code || d.code.toLowerCase().includes(code);
        const nameOk = !name || d.name.toLowerCase().includes(name);
        const typeOk = !type || d.type.toLowerCase() === type;
        return codeOk && nameOk && typeOk;
      });

      state.selectedCodes = new Set(state.visibleDebtors.map(d => d.code));
      const list = doc.getElementById('debtorListSection');
      const summary = doc.getElementById('debtorSummarySection');
      if (list) list.style.display = 'block';
      if (summary) summary.style.display = 'block';
      win.renderDebtors();
      if (win.toast) win.toast(state.visibleDebtors.length + ' eligible debtor(s) retrieved from Debtor Profile');
    };

    win.resetFilters = function () {
      const code = doc.getElementById('filterCode');
      const name = doc.getElementById('filterName');
      const type = doc.getElementById('filterType');
      if (code) code.value = '';
      if (name) name.value = '';
      if (type) type.value = '';
      state.visibleDebtors = demoDebtors.filter(isEligible);
      state.selectedCodes = new Set(state.visibleDebtors.map(d => d.code));
      const list = doc.getElementById('debtorListSection');
      const summary = doc.getElementById('debtorSummarySection');
      if (list) list.style.display = 'none';
      if (summary) summary.style.display = 'none';
      win.renderDebtors();
      if (win.toast) win.toast('Filters reset');
    };

    win.updateSummary = function () {
      const eligible = doc.getElementById('eligibleDebtors');
      if (!eligible) return;
      const selected = state.visibleDebtors.filter(d => state.selectedCodes.has(d.code));
      const total = selected.reduce((sum, d) => sum + getDebtorTotal(d.code), 0);
      eligible.textContent = state.visibleDebtors.length;
      doc.getElementById('selectedDebtors').textContent = selected.length;
      doc.getElementById('totalInvoiceAmount').textContent = 'MYR ' + money(total);
    };

    win.previewRun = function () {
      const selected = state.visibleDebtors.filter(d => state.selectedCodes.has(d.code));
      if (!selected.length) {
        if (win.toast) win.toast('Please select at least one debtor');
        return;
      }

      state.previewSelectedDebtors = selected;
      const search = doc.getElementById('detailsChargeSearch');
      if (search) search.value = '';
      win.renderPreviewDetails();
      doc.getElementById('previewModalBg')?.classList.add('show');
    };

    win.renderPreviewDetails = function () {
      const keyword = (doc.getElementById('detailsChargeSearch')?.value || '').trim().toLowerCase();

      const rows = state.previewSelectedDebtors.map(d => {
        const debtorText = `${d.code} ${d.name} ${d.type}`.toLowerCase();
        const debtorMatched = !keyword || debtorText.includes(keyword);

        const charges = getChargeEntries(d.code).filter(c => {
          if (!keyword || debtorMatched) return true;
          return `${c.name} ${money(c.amount)}`.toLowerCase().includes(keyword);
        });

        if (!charges.length) return '';

        const itemRows = charges.map((c, i) => `
          <div class="detail-item">
            <span class="detail-item-name">${i + 1}. ${c.name}</span>
            <span class="detail-item-actions"><span class="detail-item-amount">${money(c.amount)}</span></span>
          </div>
        `).join('');

        const total = charges.reduce((sum, c) => sum + c.amount, 0);
        return `
          <div class="detail-card" style="border:1px solid #e5e5e5;border-radius:6px;margin-bottom:14px;overflow:hidden;">
            <div class="detail-head" style="background:#fbf1e6;padding:12px 14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div><strong>${d.code} - ${d.name}</strong><div class="detail-type" style="color:#666;font-size:13px;">${d.type}</div></div>
              <strong>MYR ${money(total)}</strong>
            </div>
            <div class="detail-items">${itemRows}</div>
          </div>
        `;
      }).join('');

      const body = doc.getElementById('previewBody');
      if (body) body.innerHTML = rows || '<div class="empty">No Standing Charges found.</div>';
    };

    win.openGenerateConfirm = function () {
      const selected = state.visibleDebtors.filter(d => state.selectedCodes.has(d.code));
      if (!selected.length) {
        if (win.toast) win.toast('Please select at least one debtor');
        return;
      }
      doc.getElementById('generateConfirmBg')?.classList.add('show');
    };

    win.confirmGenerateStandingCharges = function () {
      doc.getElementById('generateConfirmBg')?.classList.remove('show');
      win.generateInvoices();
    };

    win.generateInvoices = function () {
      const selected = state.visibleDebtors.filter(d => state.selectedCodes.has(d.code));
      if (!selected.length) {
        if (win.toast) win.toast('Please select at least one debtor');
        return;
      }

      const invoiceDate = doc.getElementById('billingDate')?.value || '';
      state.currentBatchNo += 1;

      selected.forEach(d => {
        const charges = getChargeEntries(d.code);
        state.generatedInvoices.push({
          invoiceNo: 'ARINV' + String(state.generatedInvoices.length + 1).padStart(5, '0'),
          batchNo: state.currentBatchNo,
          code: d.code,
          name: d.name,
          type: d.type,
          invoiceDate,
          charges: charges.map(c => c.name).join(', '),
          amount: charges.reduce((sum, c) => sum + c.amount, 0)
        });
      });

      state.selectedGeneratedInvoices = new Set(state.generatedInvoices.map(g => g.invoiceNo));
      win.renderGenerated();
      doc.getElementById('previewModalBg')?.classList.remove('show');
      if (win.toast) win.toast('Standing Charges generated from Debtor Profile');
    };

    function sortedGenerated() {
      const rows = [...state.generatedInvoices];
      if (!state.sortKey) return rows;
      rows.sort((a, b) => {
        const av = state.sortKey === 'status' ? 'Generated' : a[state.sortKey];
        const bv = state.sortKey === 'status' ? 'Generated' : b[state.sortKey];
        const result = (typeof av === 'number' && typeof bv === 'number')
          ? av - bv
          : String(av || '').localeCompare(String(bv || ''), undefined, { numeric:true });
        return state.sortDirection === 'asc' ? result : -result;
      });
      return rows;
    }

    win.sortGeneratedTable = function (key) {
      if (state.sortKey === key) state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = key; state.sortDirection = 'asc'; }
      win.renderGenerated();
    };

    win.updateGeneratedSortIcons = function () {
      const keys = ['invoiceNo','code','name','type','charges','amount','status','batchNo'];
      keys.forEach(key => {
        const icon = doc.getElementById('sortIcon_' + key);
        if (!icon) return;
        if (state.sortKey === key) {
          icon.textContent = state.sortDirection === 'asc' ? '▲' : '▼';
          icon.style.color = '#ff6f00';
        } else {
          icon.textContent = '⇅';
          icon.style.color = '#999';
        }
      });
    };

    win.renderGenerated = function () {
      const tbody = doc.getElementById('generatedRows');
      if (!tbody) return;

      if (!state.generatedInvoices.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty">No generated Standing Charges yet.</td></tr>';
        win.updateGeneratedCheckAll();
        win.updateGeneratedSortIcons();
        return;
      }

      tbody.innerHTML = sortedGenerated().map(g => `
        <tr>
          <td><span class="checkbox ${state.selectedGeneratedInvoices.has(g.invoiceNo) ? 'checked' : ''}" onclick="toggleGenerated('${g.invoiceNo}')">${state.selectedGeneratedInvoices.has(g.invoiceNo) ? '✓' : ''}</span></td>
          <td>${g.invoiceNo}</td>
          <td>${g.code}</td>
          <td>${g.name}</td>
          <td>${g.type}</td>
          <td>${g.charges}</td>
          <td class="amount">${money(g.amount)}</td>
          <td><span class="status">Generated</span></td>
          <td style="text-align:center;">${g.batchNo}</td>
        </tr>
      `).join('');

      win.updateGeneratedCheckAll();
      win.updateGeneratedSortIcons();
    };

    win.toggleGenerated = function (invoiceNo) {
      if (state.selectedGeneratedInvoices.has(invoiceNo)) state.selectedGeneratedInvoices.delete(invoiceNo);
      else state.selectedGeneratedInvoices.add(invoiceNo);
      win.renderGenerated();
    };

    win.toggleAllGenerated = function () {
      if (!state.generatedInvoices.length) return;
      const allSelected = state.generatedInvoices.every(g => state.selectedGeneratedInvoices.has(g.invoiceNo));
      state.selectedGeneratedInvoices = allSelected
        ? new Set()
        : new Set(state.generatedInvoices.map(g => g.invoiceNo));
      win.renderGenerated();
    };

    win.updateGeneratedCheckAll = function () {
      const check = doc.getElementById('generatedCheckAll');
      if (!check) return;
      const allSelected = state.generatedInvoices.length > 0 && state.generatedInvoices.every(g => state.selectedGeneratedInvoices.has(g.invoiceNo));
      check.className = 'checkbox ' + (allSelected ? 'checked' : '');
      check.textContent = allSelected ? '✓' : '';
    };

    win.getSelectedGeneratedInvoices = function () {
      return state.generatedInvoices.filter(g => state.selectedGeneratedInvoices.has(g.invoiceNo));
    };

    win.getShareText = function () {
      const selected = win.getSelectedGeneratedInvoices();
      return 'Generated Standing Charges\n\n' + selected
        .map(g => `${g.invoiceNo} | ${g.code} | ${g.name} | MYR ${money(g.amount)}`)
        .join('\n');
    };

    win.shareSelectedGenerated = function () {
      if (!win.getSelectedGeneratedInvoices().length) {
        if (win.toast) win.toast('Please select at least one generated Standing Charge');
        return;
      }
      doc.getElementById('shareModalBg')?.classList.add('show');
    };

    win.printSelectedGenerated = function () {
      const selected = win.getSelectedGeneratedInvoices();
      if (!selected.length) {
        if (win.toast) win.toast('Please select at least one generated Standing Charge');
        return;
      }

      const rows = selected.map(inv => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #ddd;">${inv.invoiceNo}</td>
          <td style="padding:8px;border-bottom:1px solid #ddd;">${inv.code}</td>
          <td style="padding:8px;border-bottom:1px solid #ddd;">${inv.name}</td>
          <td style="padding:8px;border-bottom:1px solid #ddd;">${inv.type}</td>
          <td style="padding:8px;border-bottom:1px solid #ddd;">${inv.charges}</td>
          <td style="padding:8px;border-bottom:1px solid #ddd;text-align:right;">${money(inv.amount)}</td>
        </tr>
      `).join('');
      const total = selected.reduce((sum, inv) => sum + inv.amount, 0);
      const w = win.open('', '_blank');
      if (!w) return;
      w.document.write(`<html><head><title>Generated Standing Charges</title></head><body><div style="font-family:Arial,sans-serif;padding:30px;color:#222;"><h2>HOTEL PARADISE</h2><div>Generated Standing Charges</div><table style="width:100%;border-collapse:collapse;margin-top:20px;"><thead><tr><th>Invoice No.</th><th>Debtor Code</th><th>Debtor Name</th><th>Debtor Type</th><th>Charges</th><th style="text-align:right;">Amount (MYR)</th></tr></thead><tbody>${rows}</tbody></table><div style="text-align:right;font-size:20px;font-weight:bold;margin-top:25px;">Total: MYR ${money(total)}</div></div></body></html>`);
      w.document.close();
      w.focus();
      w.print();
    };

    // Refresh profile-driven values whenever the user enters Schedule Standing Charges.
    const originalShowScreen = win.showScreen;
    win.showScreen = function (id) {
      originalShowScreen(id);
      if (id === 'monthlyInvoice') {
        state.visibleDebtors = demoDebtors.filter(isEligible);
        state.selectedCodes = new Set(state.visibleDebtors.map(d => d.code));
        win.renderDebtors();
      }
    };

    state.visibleDebtors = demoDebtors.filter(isEligible);
    state.selectedCodes = new Set(state.visibleDebtors.map(d => d.code));
    win.renderDebtors();
  }

  frame.addEventListener('load', () => setTimeout(patchApp, 150));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchApp();
    } catch (e) {
      console.error(e);
    }
  }, 1200);
})();