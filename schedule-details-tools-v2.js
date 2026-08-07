(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';
  let previewDebtors = [];
  let activeChargeFilters = null;
  let bulkProcessing = false;

  function patchTools() {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) return;

    const money = value => Number(value || 0).toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    const loadProfiles = () => {
      try {
        return JSON.parse(win.localStorage.getItem(STORAGE_KEY) || '{}') || {};
      } catch (e) {
        console.error(e);
        return {};
      }
    };

    const saveProfiles = profiles => {
      try {
        win.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return true;
      } catch (e) {
        console.error(e);
        return false;
      }
    };

    const getProfileCharges = debtorCode => {
      const profile = loadProfiles()[debtorCode];
      if (!profile || !profile.enabled || !profile.charges) return [];
      return Object.entries(profile.charges)
        .map(([name, amount]) => ({ name, amount: Number(amount || 0) }))
        .filter(item => Number.isFinite(item.amount));
    };

    const getSelectedDebtorsFromPage = () => {
      const rows = Array.from(doc.querySelectorAll('#debtorRows tr'));
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        const checkbox = cells[0]?.querySelector('.checkbox');
        if (!checkbox || !checkbox.classList.contains('checked') || cells.length < 4) return null;
        return {
          code: (cells[1]?.textContent || '').trim(),
          name: (cells[2]?.textContent || '').trim(),
          type: (cells[3]?.textContent || '').trim()
        };
      }).filter(Boolean);
    };

    function ensureToolbarButtons() {
      const filter = doc.querySelector('#previewModalBg .details-filter');
      if (!filter) return;

      let advanced = filter.querySelector('.advance-search-btn');
      if (!advanced) {
        advanced = doc.createElement('button');
        advanced.type = 'button';
        advanced.className = 'advance-search-btn';
        advanced.title = 'Advanced Search';
        advanced.setAttribute('onclick', 'openAdvancedChargeModal()');
        advanced.innerHTML = `
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h10"></path>
            <path d="M18 6h2"></path>
            <path d="M16 4v4"></path>
            <path d="M4 12h3"></path>
            <path d="M11 12h9"></path>
            <path d="M9 10v4"></path>
            <path d="M4 18h12"></path>
            <path d="M18 16v4"></path>
          </svg>`;
        filter.appendChild(advanced);
      }

      let bulk = filter.querySelector('.bulk-update-btn');
      if (!bulk) {
        bulk = doc.createElement('button');
        bulk.type = 'button';
        bulk.className = 'bulk-update-btn';
        bulk.textContent = 'Bulk Update Rate';
        bulk.setAttribute('onclick', 'openBulkUpdateModal()');
        filter.appendChild(bulk);
      }
    }

    function getAvailableChargeNames() {
      return [...new Set(previewDebtors.flatMap(d => getProfileCharges(d.code).map(c => c.name)))];
    }

    win.previewRun = function () {
      previewDebtors = getSelectedDebtorsFromPage();
      if (!previewDebtors.length) {
        if (win.toast) win.toast('Please select at least one debtor');
        return;
      }
      activeChargeFilters = null;
      const search = doc.getElementById('detailsChargeSearch');
      if (search) search.value = '';
      ensureToolbarButtons();
      win.renderPreviewDetails();
      doc.getElementById('previewModalBg')?.classList.add('show');
    };

    win.renderPreviewDetails = function () {
      ensureToolbarButtons();
      const keyword = (doc.getElementById('detailsChargeSearch')?.value || '').trim().toLowerCase();

      const rows = previewDebtors.map(d => {
        const debtorText = `${d.code} ${d.name} ${d.type}`.toLowerCase();
        const debtorMatched = !keyword || debtorText.includes(keyword);

        const charges = getProfileCharges(d.code).filter(c => {
          const filterOk = activeChargeFilters === null || activeChargeFilters.has(c.name);
          if (!filterOk) return false;
          if (!keyword || debtorMatched) return true;
          return `${c.name} ${money(c.amount)}`.toLowerCase().includes(keyword);
        });

        if (!charges.length) return '';

        const items = charges.map((c, i) => {
          const safeCode = d.code.replace(/'/g, "\\'");
          const safeName = c.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
            <div class="detail-item">
              <span class="detail-item-name">${i + 1}. ${c.name}</span>
              <span class="detail-item-actions">
                <span class="detail-item-amount">${money(c.amount)}</span>
                <button type="button" class="detail-edit-btn" title="Edit rate" onclick="openProfileChargeEdit('${safeCode}','${safeName}')">
                  <i class="fa-solid fa-pen"></i>
                </button>
              </span>
            </div>`;
        }).join('');

        const total = charges.reduce((sum, c) => sum + c.amount, 0);
        return `
          <div class="detail-card" style="border:1px solid #e5e5e5;border-radius:6px;margin-bottom:14px;overflow:hidden;">
            <div class="detail-head" style="background:#fbf1e6;padding:12px 14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <strong>${d.code} - ${d.name}</strong>
                <div class="detail-type" style="color:#666;font-size:13px;">${d.type}</div>
              </div>
              <strong>MYR ${money(total)}</strong>
            </div>
            <div class="detail-items">${items}</div>
          </div>`;
      }).join('');

      const body = doc.getElementById('previewBody');
      if (body) body.innerHTML = rows || '<div class="empty">No Standing Charges found.</div>';
    };

    win.openProfileChargeEdit = function (debtorCode, chargeName) {
      const debtor = previewDebtors.find(d => d.code === debtorCode);
      const charge = getProfileCharges(debtorCode).find(c => c.name === chargeName);
      if (!debtor || !charge) {
        if (win.toast) win.toast('Standing Charge not found');
        return;
      }

      const indexField = doc.getElementById('detailRateEditIndex');
      const codeField = doc.getElementById('detailRateEditDebtorCode');
      const debtorField = doc.getElementById('detailRateEditDebtor');
      const nameField = doc.getElementById('detailRateEditName');
      const amountField = doc.getElementById('detailRateEditAmount');

      if (indexField) indexField.value = '';
      if (codeField) codeField.value = debtorCode;
      if (debtorField) debtorField.value = `${debtor.code} - ${debtor.name}`;
      if (nameField) nameField.value = chargeName;
      if (amountField) {
        amountField.value = money(charge.amount);
        setTimeout(() => { amountField.focus(); amountField.select(); }, 50);
      }

      doc.getElementById('detailRateEditModalBg')?.classList.add('show');
    };

    win.saveDetailRateEdit = function () {
      const debtorCode = doc.getElementById('detailRateEditDebtorCode')?.value || '';
      const chargeName = doc.getElementById('detailRateEditName')?.value || '';
      const amountField = doc.getElementById('detailRateEditAmount');
      const amount = Number(String(amountField?.value || '').replace(/,/g, '').trim());

      if (!debtorCode || !chargeName || !Number.isFinite(amount) || amount < 0) {
        if (win.toast) win.toast('Please enter a valid amount');
        amountField?.focus();
        return;
      }

      const profiles = loadProfiles();
      if (!profiles[debtorCode]?.charges || !Object.prototype.hasOwnProperty.call(profiles[debtorCode].charges, chargeName)) {
        if (win.toast) win.toast('Standing Charge not found in Debtor Profile');
        return;
      }

      profiles[debtorCode].charges[chargeName] = Number(amount.toFixed(2));
      profiles[debtorCode].updatedAt = new Date().toISOString();
      if (!saveProfiles(profiles)) {
        if (win.toast) win.toast('Unable to update amount');
        return;
      }

      doc.getElementById('detailRateEditModalBg')?.classList.remove('show');
      win.renderPreviewDetails();
      if (typeof win.renderDebtors === 'function') win.renderDebtors();
      if (win.toast) win.toast('Debtor Profile Standing Charge updated');
    };

    win.openAdvancedChargeModal = function () {
      const modal = doc.getElementById('advancedChargeModalBg');
      const body = modal?.querySelector('.adv-charge-body');
      if (!modal || !body) return;

      const names = getAvailableChargeNames();
      body.innerHTML = names.map(name => {
        const checked = activeChargeFilters === null || activeChargeFilters.has(name);
        return `<label class="adv-charge-option"><input type="checkbox" class="details-filter-option" value="${name.replace(/"/g, '&quot;')}" ${checked ? 'checked' : ''}>${name}</label>`;
      }).join('') || '<div class="empty">No Standing Charges available.</div>';

      modal.classList.add('show');
    };

    win.closeAdvancedChargeModal = function () {
      doc.getElementById('advancedChargeModalBg')?.classList.remove('show');
    };

    win.selectAllDetailsAdvancedFilter = function () {
      doc.querySelectorAll('#advancedChargeModalBg .details-filter-option').forEach(x => x.checked = true);
    };

    win.clearDetailsAdvancedFilter = function () {
      doc.querySelectorAll('#advancedChargeModalBg .details-filter-option').forEach(x => x.checked = false);
    };

    win.applyAdvancedChargeFilter = function () {
      const selected = Array.from(doc.querySelectorAll('#advancedChargeModalBg .details-filter-option:checked')).map(x => x.value);
      activeChargeFilters = new Set(selected);
      win.renderPreviewDetails();
      win.closeAdvancedChargeModal();
    };

    win.toggleDetailsAdvancedFilter = win.openAdvancedChargeModal;

    win.openBulkUpdateModal = function () {
      if (!previewDebtors.length) {
        previewDebtors = getSelectedDebtorsFromPage();
      }
      if (!previewDebtors.length) {
        if (win.toast) win.toast('Please select at least one debtor');
        return;
      }

      const names = getAvailableChargeNames();
      const box = doc.getElementById('bulkChargeOptions');
      if (box) {
        box.innerHTML = names.map(name => `
          <label>
            <input type="checkbox" class="bulk-charge-check" value="${name.replace(/"/g, '&quot;')}" checked>
            ${name}
          </label>`).join('');
      }

      const typeSelect = doc.getElementById('bulkDebtorType');
      if (typeSelect) {
        const types = [...new Set(previewDebtors.map(d => d.type))];
        typeSelect.innerHTML = types.map(t => `<option>${t}</option>`).join('');
        typeSelect.disabled = true;
      }

      doc.querySelectorAll('input[name="bulkApplyTo"]').forEach(r => {
        r.checked = r.value === 'all';
      });

      doc.getElementById('bulkPreviewBox')?.classList.remove('show');
      const previewBody = doc.getElementById('bulkPreviewBody');
      if (previewBody) previewBody.innerHTML = '';
      doc.getElementById('bulkUpdateModalBg')?.classList.add('show');
    };

    win.closeBulkUpdateModal = function () {
      doc.getElementById('bulkUpdateModalBg')?.classList.remove('show');
    };

    function getBulkSelectedChargeNames() {
      return Array.from(doc.querySelectorAll('.bulk-charge-check:checked')).map(x => x.value);
    }

    function getBulkTargetDebtors() {
      const applyTo = doc.querySelector('input[name="bulkApplyTo"]:checked')?.value || 'all';
      const debtorType = doc.getElementById('bulkDebtorType')?.value || '';
      return applyTo === 'type' ? previewDebtors.filter(d => d.type === debtorType) : previewDebtors;
    }

    function calculateNewRate(current) {
      const method = doc.getElementById('bulkUpdateMethod')?.value || 'replace';
      const value = Number(String(doc.getElementById('bulkUpdateValue')?.value || '').replace(/,/g, '').trim());
      if (!Number.isFinite(value)) return null;
      if (method === 'replace') return Math.max(0, value);
      if (method === 'increaseAmount') return Math.max(0, current + value);
      if (method === 'decreaseAmount') return Math.max(0, current - value);
      if (method === 'increasePercent') return Math.max(0, current + (current * value / 100));
      if (method === 'decreasePercent') return Math.max(0, current - (current * value / 100));
      return current;
    }

    win.previewBulkUpdate = function () {
      const names = getBulkSelectedChargeNames();
      const debtors = getBulkTargetDebtors();
      if (!names.length) {
        if (win.toast) win.toast('Please select at least one incidental charge');
        return;
      }

      const rows = [];
      debtors.forEach(d => {
        const charges = getProfileCharges(d.code);
        names.forEach(name => {
          const charge = charges.find(c => c.name === name);
          if (!charge) return;
          const newRate = calculateNewRate(charge.amount);
          if (newRate === null) return;
          rows.push(`
            <tr>
              <td>${d.code}</td>
              <td>${d.name}</td>
              <td>${d.type}</td>
              <td>${name}</td>
              <td class="amount">${money(charge.amount)}</td>
              <td class="amount">${money(newRate)}</td>
            </tr>`);
        });
      });

      const body = doc.getElementById('bulkPreviewBody');
      if (body) body.innerHTML = rows.join('') || '<tr><td colspan="6" class="empty">No matching debtor Standing Charges.</td></tr>';
      doc.getElementById('bulkPreviewBox')?.classList.add('show');
    };

    win.performBulkUpdateNow = function () {
      if (bulkProcessing) return;
      bulkProcessing = true;
      try {
        const names = getBulkSelectedChargeNames();
        const debtors = getBulkTargetDebtors();
        const testValue = Number(String(doc.getElementById('bulkUpdateValue')?.value || '').replace(/,/g, '').trim());

        if (!names.length) {
          if (win.toast) win.toast('Please select at least one incidental charge');
          return;
        }
        if (!Number.isFinite(testValue)) {
          if (win.toast) win.toast('Please enter a valid rate/value');
          return;
        }

        const profiles = loadProfiles();
        let updated = 0;
        debtors.forEach(d => {
          const profile = profiles[d.code];
          if (!profile?.charges) return;
          names.forEach(name => {
            if (!Object.prototype.hasOwnProperty.call(profile.charges, name)) return;
            const current = Number(profile.charges[name] || 0);
            const next = calculateNewRate(current);
            if (next === null) return;
            profile.charges[name] = Number(next.toFixed(2));
            updated += 1;
          });
          profile.updatedAt = new Date().toISOString();
        });

        if (!updated) {
          if (win.toast) win.toast('No matching Standing Charges to update');
          return;
        }
        if (!saveProfiles(profiles)) {
          if (win.toast) win.toast('Unable to update Standing Charges');
          return;
        }

        win.closeBulkUpdateModal();
        win.renderPreviewDetails();
        if (typeof win.renderDebtors === 'function') win.renderDebtors();
        if (win.toast) win.toast(`${updated} Standing Charge rate(s) updated`);
      } finally {
        setTimeout(() => { bulkProcessing = false; }, 350);
      }
    };

    win.confirmBulkUpdate = win.performBulkUpdateNow;

    doc.querySelectorAll('input[name="bulkApplyTo"]').forEach(radio => {
      if (radio.dataset.profileToolsBound === '1') return;
      radio.dataset.profileToolsBound = '1';
      radio.addEventListener('change', () => {
        const select = doc.getElementById('bulkDebtorType');
        if (select) select.disabled = radio.value !== 'type';
      });
    });

    ensureToolbarButtons();
  }

  frame.addEventListener('load', () => setTimeout(patchTools, 350));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchTools();
    } catch (e) {
      console.error(e);
    }
  }, 1600);
})();
