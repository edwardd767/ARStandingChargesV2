(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const STORAGE_KEY = 'HotelX_ARStandingChargesV2_DebtorProfiles';
  let editMode = false;
  let editDraft = {};
  let patched = false;

  function patchEditMode() {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win || patched) return;

    if (typeof win.renderPreviewDetails !== 'function' || typeof win.previewRun !== 'function') {
      setTimeout(patchEditMode, 250);
      return;
    }

    patched = true;

    const originalRenderPreviewDetails = win.renderPreviewDetails;
    const originalPreviewRun = win.previewRun;
    const originalOpenBulkUpdateModal = win.openBulkUpdateModal;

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

    const style = doc.createElement('style');
    style.id = 'hxDetailsEditModeStyles';
    style.textContent = `
      #previewModalBg .details-filter .edit-rates-btn {
        height:36px;
        border:1px solid #ff7a20;
        border-radius:4px;
        background:#fff;
        color:#ff6f00;
        font-weight:700;
        padding:0 14px;
        cursor:pointer;
        white-space:nowrap;
        flex-shrink:0;
      }
      #previewModalBg .details-filter .edit-rates-btn:hover {
        background:#fff4eb;
      }
      #previewModalBg .details-filter .edit-rates-btn.active {
        display:none;
      }
      #detailsEditModeBar {
        display:none;
        align-items:center;
        gap:12px;
        padding:9px 12px;
        border-bottom:1px solid #c9dcf8;
        background:#edf5ff;
        color:#24568e;
        font-size:12px;
      }
      #detailsEditModeBar.show {
        display:flex;
      }
      #detailsEditModeBar .edit-mode-info {
        flex:1;
        display:flex;
        align-items:center;
        gap:8px;
        min-width:0;
      }
      #detailsEditModeBar .edit-mode-info-icon {
        width:18px;
        height:18px;
        border-radius:50%;
        display:inline-flex;
        align-items:center;
        justify-content:center;
        flex:0 0 auto;
        background:#2f78d3;
        color:#fff;
        font-size:11px;
        font-weight:700;
      }
      #detailsEditModeBar .edit-mode-actions {
        display:flex;
        align-items:center;
        gap:8px;
        flex-shrink:0;
      }
      #detailsEditModeBar .edit-mode-cancel,
      #detailsEditModeBar .edit-mode-save {
        height:32px;
        border-radius:4px;
        padding:0 14px;
        font-weight:700;
        cursor:pointer;
      }
      #detailsEditModeBar .edit-mode-cancel {
        border:1px solid #c8c8c8;
        background:#fff;
        color:#333;
      }
      #detailsEditModeBar .edit-mode-save {
        border:none;
        background:#1671df;
        color:#fff;
        box-shadow:0 2px 5px rgba(22,113,223,.25);
      }
      #previewModalBg .detail-item-actions.edit-mode-active {
        min-width:155px;
        justify-content:flex-end;
      }
      #previewModalBg .edit-rate-inline-input {
        width:148px;
        height:28px;
        border:1px solid #b9b9b9;
        border-radius:3px;
        background:#fff;
        padding:0 8px;
        font-size:12px;
        text-align:right;
        color:#222;
        outline:none;
      }
      #previewModalBg .edit-rate-inline-input:focus {
        border-color:#4c8fe8;
        box-shadow:0 0 0 2px rgba(76,143,232,.14);
      }
      #previewModalBg .detail-item.edit-mode-row {
        min-height:33px;
      }
      #previewModalBg .detail-item.edit-mode-row:focus-within {
        background:#f7fbff;
      }
      @media(max-width:980px) {
        #previewModalBg .details-filter {
          flex-wrap:wrap;
        }
        #previewModalBg .details-filter .edit-rates-btn {
          width:100%;
          order:4;
        }
        #detailsEditModeBar {
          align-items:stretch;
          flex-direction:column;
        }
        #detailsEditModeBar .edit-mode-actions {
          width:100%;
        }
        #detailsEditModeBar .edit-mode-cancel,
        #detailsEditModeBar .edit-mode-save {
          flex:1;
        }
      }
    `;
    doc.head.appendChild(style);

    function ensureEditModeUI() {
      const filter = doc.querySelector('#previewModalBg .details-filter');
      if (!filter) return;

      let editButton = filter.querySelector('.edit-rates-btn');
      if (!editButton) {
        editButton = doc.createElement('button');
        editButton.type = 'button';
        editButton.className = 'edit-rates-btn';
        editButton.textContent = 'Edit Rates';
        editButton.setAttribute('onclick', 'startDetailsEditMode()');

        const advanced = filter.querySelector('.advance-search-btn');
        if (advanced) filter.insertBefore(editButton, advanced);
        else filter.appendChild(editButton);
      }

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
            <button type="button" class="edit-mode-cancel" onclick="cancelDetailsEditMode()">Cancel</button>
            <button type="button" class="edit-mode-save" onclick="saveDetailsEditMode()">Save Changes</button>
          </div>`;
        filter.insertAdjacentElement('afterend', bar);
      }

      editButton.classList.toggle('active', editMode);
      bar.classList.toggle('show', editMode);
    }

    function buildDraft() {
      const profiles = loadProfiles();
      editDraft = {};

      doc.querySelectorAll('#previewBody .detail-card').forEach(card => {
        const header = card.querySelector('.detail-head strong');
        if (!header) return;
        const debtorCode = String(header.textContent || '').split(' - ')[0].trim();
        const charges = profiles[debtorCode]?.charges;
        if (!charges) return;
        editDraft[debtorCode] = {};
        Object.entries(charges).forEach(([name, amount]) => {
          editDraft[debtorCode][name] = Number(amount || 0);
        });
      });
    }

    function recalcCard(card, debtorCode) {
      const values = editDraft[debtorCode] || {};
      const total = Object.values(values).reduce((sum, value) => {
        const n = Number(value);
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0);

      const headerAmount = card.querySelector('.detail-head > strong:last-child');
      if (headerAmount) headerAmount.textContent = `MYR ${money(total)}`;
    }

    function enhanceRenderedDetails() {
      ensureEditModeUI();

      const profiles = loadProfiles();

      doc.querySelectorAll('#previewBody .detail-card').forEach(card => {
        const header = card.querySelector('.detail-head strong');
        if (!header) return;
        const debtorCode = String(header.textContent || '').split(' - ')[0].trim();

        card.querySelectorAll('.detail-item').forEach(item => {
          const nameNode = item.querySelector('.detail-item-name');
          const actions = item.querySelector('.detail-item-actions');
          if (!nameNode || !actions) return;

          const chargeName = String(nameNode.textContent || '').replace(/^\s*\d+\.\s*/, '').trim();
          actions.querySelectorAll('.detail-edit-btn').forEach(btn => btn.remove());

          if (!editMode) {
            actions.classList.remove('edit-mode-active');
            item.classList.remove('edit-mode-row');
            return;
          }

          if (!editDraft[debtorCode]) editDraft[debtorCode] = {};
          if (editDraft[debtorCode][chargeName] === undefined) {
            editDraft[debtorCode][chargeName] = Number(profiles[debtorCode]?.charges?.[chargeName] || 0);
          }

          actions.classList.add('edit-mode-active');
          item.classList.add('edit-mode-row');
          actions.innerHTML = '';

          const input = doc.createElement('input');
          input.type = 'text';
          input.inputMode = 'decimal';
          input.className = 'edit-rate-inline-input';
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
              editDraft[debtorCode][chargeName] = Number(value.toFixed(2));
              input.value = money(value);
              recalcCard(card, debtorCode);
            }
          });

          actions.appendChild(input);
        });

        if (editMode) recalcCard(card, debtorCode);
      });
    }

    win.renderPreviewDetails = function () {
      originalRenderPreviewDetails();
      enhanceRenderedDetails();
    };

    win.previewRun = function () {
      editMode = false;
      editDraft = {};
      originalPreviewRun();
      setTimeout(enhanceRenderedDetails, 0);
    };

    win.startDetailsEditMode = function () {
      if (editMode) return;
      buildDraft();
      editMode = true;
      win.renderPreviewDetails();
      const firstInput = doc.querySelector('#previewBody .edit-rate-inline-input');
      if (firstInput) setTimeout(() => { firstInput.focus(); firstInput.select(); }, 50);
    };

    win.cancelDetailsEditMode = function () {
      editMode = false;
      editDraft = {};
      win.renderPreviewDetails();
      if (win.toast) win.toast('Rate changes cancelled');
    };

    win.saveDetailsEditMode = function () {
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
            const badInput = Array.from(doc.querySelectorAll('#previewBody .edit-rate-inline-input')).find(input =>
              input.dataset.debtorCode === debtorCode && input.dataset.chargeName === chargeName
            );
            if (badInput) {
              badInput.focus();
              badInput.select();
            }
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
      win.renderPreviewDetails();
      if (typeof win.renderDebtors === 'function') win.renderDebtors();
      if (win.toast) win.toast(changed ? `${changed} rate(s) updated successfully` : 'No rate changes detected');
    };

    if (typeof originalOpenBulkUpdateModal === 'function') {
      win.openBulkUpdateModal = function () {
        if (editMode) {
          if (win.toast) win.toast('Please Save Changes or Cancel Edit Mode before using Bulk Update Rate');
          return;
        }
        originalOpenBulkUpdateModal();
      };
    }

    ensureEditModeUI();
  }

  frame.addEventListener('load', () => setTimeout(patchEditMode, 700));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchEditMode();
    } catch (e) {
      console.error(e);
    }
  }, 2200);
})();
