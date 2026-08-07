(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const ACTIVE_DEBTOR_PROFILE_CODE = 'CA002';
  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';
  const chargeOptions = [
    'Rental',
    'Electricity',
    'Water Charges',
    'Service Charges',
    'Maintenance Charges',
    'Miscellaneous Charges'
  ];

  const css = `
    #debtorProfile .debtor-standing-area{margin-top:22px;padding-bottom:80px}
    #debtorProfile .debtor-options-row{display:flex;align-items:flex-start;gap:24px;flex-wrap:wrap}
    #debtorProfile .debtor-option{display:inline-flex;align-items:center;min-height:44px;white-space:nowrap}
    #debtorProfile .debtor-option .checkbox{margin-right:8px}
    #debtorProfile .standing-value-card{margin-top:18px;border:1px solid #e3e3e3;border-radius:6px;overflow:visible;background:#fff;max-width:920px;box-shadow:0 1px 5px rgba(0,0,0,.04)}
    #debtorProfile .standing-value-card.disabled{opacity:.55;pointer-events:none}
    #debtorProfile .standing-value-header{min-height:64px;padding:12px 18px;background:#fbf1e6;display:flex;align-items:center;justify-content:space-between;gap:16px;border-radius:6px 6px 0 0}
    #debtorProfile .standing-value-title{color:#f57c00;font-size:16px;font-weight:700}
    #debtorProfile .standing-value-subtitle{color:#666;font-size:12px;margin-top:4px;font-weight:400}
    #debtorProfile .standing-value-table-wrap{width:100%;overflow-x:auto}
    #debtorProfile .standing-value-table{width:100%;border-collapse:collapse;table-layout:fixed}
    #debtorProfile .standing-value-table th{background:#fafafa;color:#666;font-size:13px;font-weight:700;padding:12px 14px;border-bottom:1px solid #e5e5e5}
    #debtorProfile .standing-value-table td{padding:10px 14px;border-bottom:1px solid #eee;vertical-align:middle}
    #debtorProfile .standing-value-table th:first-child,#debtorProfile .standing-value-table td:first-child{width:60px;text-align:center}
    #debtorProfile .standing-value-table th:nth-child(2),#debtorProfile .standing-value-table td:nth-child(2){width:auto}
    #debtorProfile .standing-value-table th:nth-child(3),#debtorProfile .standing-value-table td:nth-child(3){width:230px}
    #debtorProfile .standing-charge-name{font-weight:700;color:#222}
    #debtorProfile .standing-amount-wrap{display:flex;align-items:center;border-bottom:1px solid #999;min-height:40px}
    #debtorProfile .standing-amount-prefix{color:#777;font-size:13px;padding-right:8px}
    #debtorProfile .standing-amount-input{width:100%;height:40px;border:none;outline:none;background:transparent;font-size:15px;text-align:right;padding:0 4px}
    #debtorProfile .standing-value-empty{padding:24px!important;text-align:center!important;color:#777}
    #debtorProfile .standing-value-footer{padding:14px 18px;display:flex;justify-content:flex-end;align-items:center;gap:18px;background:#fff;border-radius:0 0 6px 6px}
    #debtorProfile .standing-save-status{color:#888;font-size:12px;margin-right:auto}
    #debtorProfile .standing-save-status.saved{color:#268a3e;font-weight:700}
    @media(max-width:980px){
      #debtorProfile .debtor-options-row{flex-direction:column;gap:8px}
      #debtorProfile .standing-charge-select{width:100%}
      #debtorProfile .standing-value-card{max-width:100%}
      #debtorProfile .standing-value-table{min-width:580px}
      #debtorProfile .standing-value-footer{flex-direction:column;align-items:stretch}
      #debtorProfile .standing-save-status{margin-right:0}
      #debtorProfile .standing-value-footer .orange-btn{width:100%}
    }
  `;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function patchApp() {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) return;

    const debtorSection = doc.getElementById('debtorProfile');
    if (!debtorSection) return;

    if (!doc.getElementById('debtorStandingV2Styles')) {
      const style = doc.createElement('style');
      style.id = 'debtorStandingV2Styles';
      style.textContent = css;
      doc.head.appendChild(style);
    }

    const cardBody = debtorSection.querySelector('.card .card-body');
    const formGrid = cardBody?.querySelector('.form-grid');
    if (!cardBody || !formGrid) return;

    Array.from(cardBody.children).forEach(child => {
      if (child !== formGrid) child.remove();
    });

    const optionHtml = chargeOptions.map((name, i) => `
      <label class="standing-option">
        <input type="checkbox" class="standing-charge-option" value="${escapeHtml(name)}" ${i < 2 ? 'checked' : ''} onchange="updateStandingChargeText()">
        ${escapeHtml(name)}
      </label>
    `).join('');

    const area = doc.createElement('div');
    area.className = 'debtor-standing-area';
    area.innerHTML = `
      <div class="debtor-options-row">
        <span class="debtor-option"><span class="checkbox"></span>IsGroupInvoice</span>
        <span class="debtor-option"><span class="checkbox"></span>Reminder Letter</span>
        <span class="debtor-option"><span id="debtorStandingToggle" class="checkbox checked" onclick="toggleDebtorStandingCharges()">✓</span>Standing Charges</span>

        <div id="debtorStandingChargeSelect" class="standing-charge-select">
          <div class="standing-charge-display" onclick="toggleStandingChargeDropdown()">
            <span id="standingChargeSelectedText">Rental, Electricity</span><span>▾</span>
          </div>
          <div id="standingChargePanel" class="standing-charge-panel">
            <label class="standing-option"><input type="checkbox" id="standingSelectAll" onchange="toggleAllStandingCharges(this.checked)">Select All</label>
            ${optionHtml}
          </div>
        </div>

        <span class="info-tip">i<span class="info-text">Select the applicable Standing Charges and define the default amount for each charge.</span></span>
      </div>

      <div id="debtorStandingValueSection" class="standing-value-card">
        <div class="standing-value-header">
          <div>
            <div class="standing-value-title">Standing Charge Values</div>
            <div class="standing-value-subtitle">Define the default incidental charge amount for this debtor.</div>
          </div>
          <span id="standingValueCount" class="badge">0 Charges</span>
        </div>

        <div class="standing-value-table-wrap">
          <table class="standing-value-table">
            <thead><tr><th>No.</th><th>Incidental Charge</th><th>Amount (MYR)</th></tr></thead>
            <tbody id="debtorStandingValueRows"></tbody>
          </table>
        </div>

        <div class="standing-value-footer">
          <span id="debtorStandingSaveStatus" class="standing-save-status">Changes not saved</span>
          <button type="button" class="orange-btn" onclick="saveDebtorStandingChargeProfile()">Save Standing Charges</button>
        </div>
      </div>
    `;
    cardBody.appendChild(area);

    let draft = {};

    const loadProfiles = () => {
      try {
        const value = win.localStorage.getItem(STORAGE_KEY);
        return value ? (JSON.parse(value) || {}) : {};
      } catch (e) {
        console.error(e);
        return {};
      }
    };

    const storeProfiles = profiles => {
      try {
        win.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        return true;
      } catch (e) {
        console.error(e);
        return false;
      }
    };

    const markUnsaved = () => {
      const status = doc.getElementById('debtorStandingSaveStatus');
      if (!status) return;
      status.textContent = 'Changes not saved';
      status.classList.remove('saved');
    };

    win.getSelectedStandingCharges = () => Array.from(doc.querySelectorAll('.standing-charge-option:checked')).map(x => x.value);

    win.toggleStandingChargeDropdown = () => {
      const selectBox = doc.getElementById('debtorStandingChargeSelect');
      if (selectBox?.classList.contains('standing-charge-disabled')) return;
      doc.getElementById('standingChargePanel')?.classList.toggle('show');
    };

    win.toggleAllStandingCharges = checked => {
      doc.querySelectorAll('.standing-charge-option').forEach(x => x.checked = checked);
      win.updateStandingChargeText();
    };

    win.setDebtorStandingChargeAmount = (chargeName, value) => {
      draft[chargeName] = value;
      markUnsaved();
    };

    win.formatDebtorStandingChargeInput = input => {
      if (!input) return;
      const clean = String(input.value || '').replace(/,/g, '').trim();
      const amount = Number(clean);
      if (clean === '' || Number.isNaN(amount) || amount < 0) return;
      input.value = amount.toFixed(2);
    };

    win.renderDebtorStandingChargeValues = () => {
      const tbody = doc.getElementById('debtorStandingValueRows');
      const count = doc.getElementById('standingValueCount');
      if (!tbody) return;

      const selected = win.getSelectedStandingCharges();
      if (count) count.textContent = `${selected.length} ${selected.length === 1 ? 'Charge' : 'Charges'}`;

      if (!selected.length) {
        tbody.innerHTML = '<tr><td colspan="3" class="standing-value-empty">No Standing Charge selected.</td></tr>';
        return;
      }

      tbody.innerHTML = selected.map((chargeName, index) => {
        if (draft[chargeName] === undefined) draft[chargeName] = '0.00';
        const safeName = chargeName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        return `
          <tr>
            <td>${index + 1}</td>
            <td><div class="standing-charge-name">${escapeHtml(chargeName)}</div></td>
            <td>
              <div class="standing-amount-wrap">
                <span class="standing-amount-prefix">MYR</span>
                <input type="text" inputmode="decimal" class="standing-amount-input" value="${escapeHtml(draft[chargeName])}" oninput="setDebtorStandingChargeAmount('${safeName}', this.value)" onblur="formatDebtorStandingChargeInput(this)">
              </div>
            </td>
          </tr>
        `;
      }).join('');
    };

    win.updateStandingChargeText = () => {
      const options = Array.from(doc.querySelectorAll('.standing-charge-option'));
      const selected = options.filter(x => x.checked);
      const selectAll = doc.getElementById('standingSelectAll');
      const text = doc.getElementById('standingChargeSelectedText');

      if (selectAll) selectAll.checked = options.length > 0 && selected.length === options.length;
      if (text) {
        if (!selected.length) text.textContent = 'Select Standing Charges';
        else if (selected.length === options.length) text.textContent = 'All Standing Charges';
        else text.textContent = selected.map(x => x.value).join(', ');
      }

      win.renderDebtorStandingChargeValues();
      markUnsaved();
    };

    win.toggleDebtorStandingCharges = () => {
      const toggle = doc.getElementById('debtorStandingToggle');
      const selectBox = doc.getElementById('debtorStandingChargeSelect');
      const valueSection = doc.getElementById('debtorStandingValueSection');
      const panel = doc.getElementById('standingChargePanel');
      if (!toggle || !selectBox) return;

      if (toggle.classList.contains('checked')) {
        toggle.classList.remove('checked');
        toggle.textContent = '';
        selectBox.classList.add('standing-charge-disabled');
        valueSection?.classList.add('disabled');
        panel?.classList.remove('show');
      } else {
        toggle.classList.add('checked');
        toggle.textContent = '✓';
        selectBox.classList.remove('standing-charge-disabled');
        valueSection?.classList.remove('disabled');
      }
      markUnsaved();
    };

    win.saveDebtorStandingChargeProfile = () => {
      const toggle = doc.getElementById('debtorStandingToggle');
      const enabled = !!toggle?.classList.contains('checked');
      const selected = win.getSelectedStandingCharges();

      if (enabled && !selected.length) {
        win.toast ? win.toast('Please select at least one Standing Charge') : alert('Please select at least one Standing Charge');
        return;
      }

      const charges = {};
      for (const chargeName of selected) {
        const clean = String(draft[chargeName] ?? '').replace(/,/g, '').trim();
        const amount = Number(clean);
        if (clean === '' || Number.isNaN(amount) || amount < 0) {
          win.toast ? win.toast('Please enter a valid amount for ' + chargeName) : alert('Please enter a valid amount for ' + chargeName);
          return;
        }
        charges[chargeName] = Number(amount.toFixed(2));
      }

      const profiles = loadProfiles();
      profiles[ACTIVE_DEBTOR_PROFILE_CODE] = { enabled, charges, updatedAt: new Date().toISOString() };
      if (!storeProfiles(profiles)) {
        win.toast ? win.toast('Unable to save Standing Charges') : alert('Unable to save Standing Charges');
        return;
      }

      Object.keys(charges).forEach(name => draft[name] = Number(charges[name]).toFixed(2));
      win.renderDebtorStandingChargeValues();

      const status = doc.getElementById('debtorStandingSaveStatus');
      if (status) {
        status.textContent = 'Saved successfully';
        status.classList.add('saved');
      }
      if (win.toast) win.toast('Standing Charges saved successfully');
    };

    win.getSavedDebtorStandingChargeValue = (chargeName, debtorCode = ACTIVE_DEBTOR_PROFILE_CODE) => {
      const profile = loadProfiles()[debtorCode];
      if (!profile?.charges || !Object.prototype.hasOwnProperty.call(profile.charges, chargeName)) return null;
      return Number(profile.charges[chargeName]);
    };

    const init = () => {
      const profile = loadProfiles()[ACTIVE_DEBTOR_PROFILE_CODE];
      if (!profile) {
        draft = { Rental: '0.00', Electricity: '0.00' };
        win.updateStandingChargeText();
        return;
      }

      const toggle = doc.getElementById('debtorStandingToggle');
      const selectBox = doc.getElementById('debtorStandingChargeSelect');
      const valueSection = doc.getElementById('debtorStandingValueSection');

      if (profile.enabled) {
        toggle?.classList.add('checked');
        if (toggle) toggle.textContent = '✓';
        selectBox?.classList.remove('standing-charge-disabled');
        valueSection?.classList.remove('disabled');
      } else {
        toggle?.classList.remove('checked');
        if (toggle) toggle.textContent = '';
        selectBox?.classList.add('standing-charge-disabled');
        valueSection?.classList.add('disabled');
      }

      const savedCharges = profile.charges || {};
      doc.querySelectorAll('.standing-charge-option').forEach(option => {
        option.checked = Object.prototype.hasOwnProperty.call(savedCharges, option.value);
      });

      draft = {};
      Object.keys(savedCharges).forEach(name => draft[name] = Number(savedCharges[name] || 0).toFixed(2));
      win.updateStandingChargeText();

      const status = doc.getElementById('debtorStandingSaveStatus');
      if (status) {
        status.textContent = 'Saved locally';
        status.classList.add('saved');
      }
    };

    doc.addEventListener('click', event => {
      const selectBox = doc.getElementById('debtorStandingChargeSelect');
      const panel = doc.getElementById('standingChargePanel');
      if (selectBox && panel && !selectBox.contains(event.target)) panel.classList.remove('show');
    });

    init();
    if (typeof win.showScreen === 'function') win.showScreen('debtorProfile');
    document.getElementById('loading')?.classList.add('hidden');
  }

  frame.addEventListener('load', () => setTimeout(patchApp, 50));
})();
