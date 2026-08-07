(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  function patch() {
    const doc = frame.contentDocument;
    if (!doc || doc.getElementById('hxEditOrangeNumericStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxEditOrangeNumericStyles';
    style.textContent = `
      /* HotelX orange Edit Mode theme */
      #detailsEditModeBar {
        background: #fff4eb !important;
        border-top: 1px solid #ffd1b0 !important;
        border-bottom: 1px solid #ffd1b0 !important;
        color: #8a4a10 !important;
      }

      #detailsEditModeBar .edit-mode-info-icon {
        background: #ff9800 !important;
        color: #fff !important;
      }

      #detailsEditModeBar .edit-mode-save {
        background: #ff6f00 !important;
        border: 1px solid #ff6f00 !important;
        color: #fff !important;
        box-shadow: 0 2px 5px rgba(255,111,0,.22) !important;
      }

      #detailsEditModeBar .edit-mode-save:hover {
        background: #e96500 !important;
        border-color: #e96500 !important;
      }

      #detailsEditModeBar .edit-mode-cancel {
        background: #fff !important;
        border: 1px solid #c8c8c8 !important;
        color: #333 !important;
      }

      #previewModalBg .hx-edit-rate-input,
      #previewModalBg .edit-rate-inline-input {
        border: 1px solid #aaa !important;
        color: #222 !important;
        background: #fff !important;
      }

      #previewModalBg .hx-edit-rate-input:focus,
      #previewModalBg .edit-rate-inline-input:focus {
        border-color: #ff9800 !important;
        box-shadow: 0 0 0 2px rgba(255,152,0,.15) !important;
      }

      #previewModalBg .detail-item.hx-edit-row:focus-within,
      #previewModalBg .detail-item.edit-mode-row:focus-within {
        background: #fffaf5 !important;
      }
    `;
    doc.head.appendChild(style);

    const selector = '#previewModalBg .hx-edit-rate-input, #previewModalBg .edit-rate-inline-input';

    function isAmountInput(target) {
      return target instanceof frame.contentWindow.HTMLInputElement && target.matches(selector);
    }

    function sanitizeValue(input) {
      const original = String(input.value || '');
      if (!original) return;

      let value = original.replace(/,/g, '').replace(/[^0-9.]/g, '');

      const firstDot = value.indexOf('.');
      if (firstDot !== -1) {
        value = value.slice(0, firstDot + 1) + value.slice(firstDot + 1).replace(/\./g, '');
        const parts = value.split('.');
        parts[1] = (parts[1] || '').slice(0, 2);
        value = parts[0] + '.' + parts[1];
      }

      if (value.startsWith('.')) value = '0' + value;

      if (input.value !== value) {
        input.value = value;
      }
    }

    function prepareInput(input) {
      if (!isAmountInput(input)) return;
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.setAttribute('pattern', '[0-9]*[.]?[0-9]{0,2}');
      input.setAttribute('aria-label', 'Amount');
    }

    doc.addEventListener('keydown', event => {
      if (!isAmountInput(event.target)) return;

      const allowedControlKeys = [
        'Backspace', 'Delete', 'Tab', 'Enter', 'Escape',
        'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'Home', 'End'
      ];

      if (allowedControlKeys.includes(event.key)) return;
      if ((event.ctrlKey || event.metaKey) && ['a', 'c', 'v', 'x'].includes(event.key.toLowerCase())) return;
      if (/^[0-9]$/.test(event.key)) return;

      if (event.key === '.') {
        const input = event.target;
        if (!String(input.value).includes('.')) return;
      }

      event.preventDefault();
    }, true);

    doc.addEventListener('input', event => {
      if (!isAmountInput(event.target)) return;
      sanitizeValue(event.target);
    }, true);

    doc.addEventListener('focusin', event => {
      if (!isAmountInput(event.target)) return;
      prepareInput(event.target);
    }, true);

    doc.addEventListener('paste', event => {
      if (!isAmountInput(event.target)) return;
      const text = event.clipboardData?.getData('text') || '';
      if (!/^\s*[0-9][0-9,]*(?:\.[0-9]{0,2})?\s*$/.test(text)) {
        event.preventDefault();
      }
    }, true);

    doc.querySelectorAll(selector).forEach(prepareInput);

    const observer = new MutationObserver(() => {
      doc.querySelectorAll(selector).forEach(prepareInput);
    });
    observer.observe(doc.body, { childList: true, subtree: true });
  }

  frame.addEventListener('load', () => setTimeout(patch, 2200));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patch();
    } catch (e) {
      console.error(e);
    }
  }, 4000);
})();
