(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';
  let doc;
  let win;
  let editMode = false;
  let editDraft = {};
  let observer = null;
  let applying = false;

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
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }

  function debtorCodeFromCard(card) {
    const header = card?.querySelector('.detail-head strong');
    return String(header?.textContent || '').split(' - ')[0].trim();
  }

  function chargeNameFromItem(item) {
    return String(item?.querySelector('.detail-item-name')?.textContent || '')
      .replace(/^\s*\d+\.\s*/, '')
      .trim();
  }

  function ensureStyles() {
    if (doc.getElementById('hxDetailsEditModeFixStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxDetailsEditModeFixStyles';
    style.textContent = `
      /* Pencil editing is replaced by the single Edit Rates workflow. */
      #previewModalBg .detail-edit-btn {
        display:none !important;
        visibility:hidden !important;
        pointer-events:none !important;
      }

      #previewModalBg .details-filter {
        gap:12px !important;
        overflow:visible !important;
      }

      #previewModalBg .details-filter .edit-rates-btn {
        position:relative !important;
        z-index:30 !important;
        pointer-events:auto !important;
        min-width:90px !important;
        height:36px !important;
        flex:0 0 auto !important;
        margin:0 !important;
        cursor:pointer !important;
      }

      #previewModalBg .details-filter .advance-search-btn {
        position:relative !important;
        z-index:10 !important;
        flex:0 0 38px !important;
        width:38px !important;
        min-width:38px !important;
        margin:0 !important;
      }

      #previewModalBg .details-filter .bulk-update-btn {
        position:relative !important;
        z-index:10 !important;
        flex:0 0 auto !important;
        margin:0 !important;
      }

      #detailsEditModeBar {
        position:relative !important;
        z-index:20 !important;
      }

      #previewModalBg .detail-item-actions.hx-edit-mode-active {
        min-width:160px !important;
        justify-content:flex-end !important;
      }

      #previewModalBg .hx-edit-rate-input {
        width:150px !important;
        height:29px !important;
        border:1px solid #aaa !important;
        border-radius:3px !important;
        background:#fff !important;
        padding:0 8px !important;
        font-size:12px !important;
        text-align:right !important;
        color:#222 !important;
        outline:none !important;
      }

      #previewModalBg .hx-edit-rate-input:focus {
        border-color:#2f78d3 !important;
        box-shadow:0 0 0 2px rgba(47,120,211,.15) !important;
      }

      #previewModalBg .detail-item.hx-edit-row {
        min-height:34px !important;
      }

      #previewModalBg .detail-item.hx-edit-row:focus-within {
        background:#f6faff !important;
      }
    `;
    doc.head.appendChild(style);
  }

  function removePencils(root = doc) {
    root.querySelectorAll?.('#previewModalBg .detail-edit-btn').forEach(btn => btn.remove());
  }

  function ensureEditButton() {
    const filter = doc.querySelector('#previewModalBg .details-filter');
    if (!filter) return null;

    let button = filter.querySelector('.edit-rates-btn');
    if (!button) {
      button = doc.createElement('button');
      button.type = 'button';
      button.className = 'edit-rates-btn';
      button.textContent = 'Edit Rates';

      const advanced = filter.querySelector('.advance-search-btn');
      if (advanced) filter.insertBefore(button, advanced);
      else filter.appendChild(button);
    }

    button.removeAttribute('onclick');
    if (!button.dataset.hxDirectBound) {
      button.dataset.hxDirectBound = '1';
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        startEditMode();
      }, true);
    }

    button.style.display = editMode ? 'none' : '';
    return button;
  }

  function ensureEditBar() {
    const filter = doc.querySelector('#previewModalBg .details-filter');
    if (!filter) return null;

    let bar = doc.getElementById('detailsEditModeBar');
    if (!bar) {
      bar = doc.createElement('div');
      bar.id = 'detailsEditModeBar';
      bar.innerHTML = `
        <div class="edit-mode-info">
          <span class="edit-mode-info-icon">i</span>
          <span><strong>Edit Mode is ON.</strong> Modify the amounts below, then click Save Changes.</span>
        </div>
        <div class="edit-mode-actions">
          <button type="button" class="edit-mode-cancel">Cancel</button>
          <button type="button" class="edit-mode-save">Save Changes</button>
        </div>`;
      filter.insertAdjacentElement('afterend', bar);
    }

    const cancel = bar.querySelector('.edit-mode-cancel');
    const save = bar.querySelector('.edit-mode-save');

    cancel?.removeAttribute('onclick');
    save?.removeAttribute('onclick');

    if (cancel && !cancel.dataset.hxDirectBound) {
      cancel.dataset.hxDirectBound = '1';
      cancel.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        cancelEditMode();
      }, true);
    }

    if (save && !save.dataset.hxDirectBound) {
      save.dataset.hxDirectBound = '1';
      save.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        saveEditMode();
      }, true);
    }

    bar.classList.toggle('show', editMode);
    return bar;
  }

  function buildDraft() {
    const profiles = loadProfiles();
    editDraft = {};

    doc.querySelectorAll('#previewBody .detail-card').forEach(card => {
      const debtorCode = debtorCodeFromCard(card);
      if (!debtorCode) return;
      const charges = profiles[debtorCode]?.charges || {};
      editDraft[debtorCode] = {};
      Object.entries(charges).forEach(([name, amount]) => {
        editDraft[debtorCode][name] = Number(amount || 0);
      });
    });
  }

  function recalcCard(card, debtorCode) {
    const values = editDraft[debtorCode] || {};
    const total = Object.values(values).reduce((sum, raw) => {
      const value = Number(raw);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    const headerAmount = card.querySelector('.detail-head > strong:last-child');
    if (headerAmount) headerAmount.textContent = `MYR ${money(total)}`;
  }

  function applyInputs() {
    if (!editMode || applying) return;
    applying = true;

    try {
      const profiles = loadProfiles();

      doc.querySelectorAll('#previewBody .detail-card').forEach(card => {
        const debtorCode = debtorCodeFromCard(card);
        if (!debtorCode) return;

        if (!editDraft[debtorCode]) {
          editDraft[debtorCode] = {};
          Object.entries(profiles[debtorCode]?.charges || {}).forEach(([name, amount]) => {
            editDraft[debtorCode][name] = Number(amount || 0);
          });
        }

        card.querySelectorAll('.detail-item').forEach(item => {
          const chargeName = chargeNameFromItem(item);
          const actions = item.querySelector('.detail-item-actions');
          if (!chargeName || !actions) return;

          actions.querySelectorAll('.detail-edit-btn').forEach(btn => btn.remove());

          let input = actions.querySelector('.hx-edit-rate-input');
          if (!input) {
            actions.innerHTML = '';
            actions.classList.add('hx-edit-mode-active');
            item.classList.add('hx-edit-row');

            if (editDraft[debtorCode][chargeName] === undefined) {
              editDraft[debtorCode][chargeName] = Number(profiles[debtorCode]?.charges?.[chargeName] || 0);
            }

            input = doc.createElement('input');
            input.type = 'text';
            input.inputMode = 'decimal';
            input.className = 'hx-edit-rate-input';
            input.value = money(editDraft[debtorCode][chargeName]);
            input.dataset.debtorCode = debtorCode;
            input.dataset.chargeName = chargeName;

            input.addEventListener('focus', () => input.select());
            input.addEventListener('input', () => {
              const raw = String(input.value || '').replace(/,/g, '').trim();
              const value = Number(raw);
              editDraft[debtorCode][chargeName] = Number.isFinite(value) ? value : raw;
              recalcCard(card, debtorCode);
            });
            input.addEventListener('blur', () => {
              const raw = String(input.value || '').replace(/,/g, '').trim();
              const value = Number(raw);
              if (Number.isFinite(value) && value >= 0) {
                const fixed = Number(value.toFixed(2));
                editDraft[debtorCode][chargeName] = fixed;
                input.value = money(fixed);
                recalcCard(card, debtorCode);
              }
            });

            actions.appendChild(input);
          }
        });

        recalcCard(card, debtorCode);
      });
    } finally {
      applying = false;
    }
  }

  function cleanupNormalMode() {
    removePencils();
    doc.querySelectorAll('#previewBody .detail-item-actions').forEach(actions => {
      actions.classList.remove('hx-edit-mode-active');
    });
    doc.querySelectorAll('#previewBody .detail-item').forEach(item => {
      item.classList.remove('hx-edit-row');
    });
  }

  function refreshNormalDetails() {
    if (typeof win.renderPreviewDetails === 'function') {
      try { win.renderPreviewDetails(); } catch (e) { console.error(e); }
    }
    setTimeout(() => {
      removePencils();
      ensureEditButton();
      ensureEditBar();
    }, 0);
  }

  function startEditMode() {
    if (editMode) return;
    buildDraft();
    editMode = true;
    ensureEditButton();
    ensureEditBar();
    applyInputs();

    const first = doc.querySelector('#previewBody .hx-edit-rate-input');
    if (first) setTimeout(() => {
      first.focus();
      first.select();
    }, 30);
  }

  function cancelEditMode() {
    editMode = false;
    editDraft = {};
    refreshNormalDetails();
    cleanupNormalMode();
    if (win.toast) win.toast('Rate changes cancelled');
  }

  function saveEditMode() {
    if (!editMode) return;

    const profiles = loadProfiles();
    let changed = 0;

    for (const [debtorCode, charges] of Object.entries(editDraft)) {
      const profile = profiles[debtorCode];
      if (!profile?.charges) continue;

      for (const [chargeName, rawValue] of Object.entries(charges)) {
        const value = Number(String(rawValue).replace(/,/g, '').trim());
        if (!Number.isFinite(value) || value < 0) {
          if (win.toast) win.toast(`Please enter a valid amount for ${debtorCode} - ${chargeName}`);
          const bad = Array.from(doc.querySelectorAll('#previewBody .hx-edit-rate-input')).find(input =>
            input.dataset.debtorCode === debtorCode && input.dataset.chargeName === chargeName
          );
          bad?.focus();
          bad?.select();
          return;
        }

        if (!Object.prototype.hasOwnProperty.call(profile.charges, chargeName)) continue;
        const next = Number(value.toFixed(2));
        if (Number(profile.charges[chargeName]) !== next) changed += 1;
        profile.charges[chargeName] = next;
      }

      profile.updatedAt = new Date().toISOString();
    }

    if (!saveProfiles(profiles)) {
      if (win.toast) win.toast('Unable to save rate changes');
      return;
    }

    editMode = false;
    editDraft = {};
    refreshNormalDetails();
    cleanupNormalMode();
    if (typeof win.renderDebtors === 'function') win.renderDebtors();
    if (win.toast) win.toast(changed ? `${changed} rate(s) updated successfully` : 'No rate changes detected');
  }

  function maintainUi() {
    if (!doc) return;
    ensureStyles();
    removePencils();
    ensureEditButton();
    ensureEditBar();
    if (editMode) applyInputs();
  }

  function patch() {
    doc = frame.contentDocument;
    win = frame.contentWindow;
    if (!doc || !win) return;

    ensureStyles();

    // Replace the older global handlers with reliable direct implementations.
    win.startDetailsEditMode = startEditMode;
    win.cancelDetailsEditMode = cancelEditMode;
    win.saveDetailsEditMode = saveEditMode;

    maintainUi();

    if (observer) observer.disconnect();
    observer = new MutationObserver(() => {
      if (applying) return;
      setTimeout(maintainUi, 0);
    });
    observer.observe(doc.body, { childList:true, subtree:true });

    // Capture click before any older toolbar handler can intercept it.
    doc.addEventListener('click', event => {
      const editButton = event.target.closest?.('#previewModalBg .edit-rates-btn');
      if (!editButton) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      startEditMode();
    }, true);
  }

  frame.addEventListener('load', () => setTimeout(patch, 1800));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patch();
    } catch (e) {
      console.error(e);
    }
  }, 3200);
})();
