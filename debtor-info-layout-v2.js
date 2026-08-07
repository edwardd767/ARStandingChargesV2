(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  let attempts = 0;

  function patchInfoLayout() {
    const doc = frame.contentDocument;
    if (!doc) return;

    const debtorSection = doc.getElementById('debtorProfile');
    const select = doc.getElementById('debtorStandingChargeSelect');
    const info = debtorSection?.querySelector('.debtor-options-row > .info-tip, .hx-standing-select-info-row .info-tip');

    if (!debtorSection || !select || !info) {
      attempts += 1;
      if (attempts < 30) setTimeout(patchInfoLayout, 250);
      return;
    }

    if (!doc.getElementById('hxDebtorInfoLayoutStyles')) {
      const style = doc.createElement('style');
      style.id = 'hxDebtorInfoLayoutStyles';
      style.textContent = `
        #debtorProfile .debtor-options-row {
          align-items:center !important;
          column-gap:18px !important;
          row-gap:10px !important;
        }

        #debtorProfile .hx-standing-select-info-row {
          display:flex !important;
          align-items:center !important;
          gap:10px !important;
          flex:1 1 520px !important;
          min-width:360px !important;
          max-width:760px !important;
          margin:0 !important;
        }

        #debtorProfile .hx-standing-select-info-row .standing-charge-select {
          flex:1 1 auto !important;
          width:auto !important;
          min-width:0 !important;
          margin:0 !important;
        }

        #debtorProfile .hx-standing-select-info-row .info-tip {
          position:relative !important;
          flex:0 0 30px !important;
          width:30px !important;
          height:30px !important;
          min-width:30px !important;
          min-height:30px !important;
          margin:0 !important;
          padding:0 !important;
          display:inline-flex !important;
          align-items:center !important;
          justify-content:center !important;
          border:1px solid #ff8a1f !important;
          border-radius:50% !important;
          background:#fff !important;
          color:#ff7a00 !important;
          font-size:14px !important;
          font-weight:700 !important;
          line-height:1 !important;
          cursor:help !important;
          box-shadow:none !important;
        }

        #debtorProfile .hx-standing-select-info-row .info-tip .info-text {
          position:absolute !important;
          top:calc(100% + 9px) !important;
          left:50% !important;
          transform:translateX(-50%) !important;
          width:300px !important;
          max-width:min(300px, calc(100vw - 32px)) !important;
          padding:9px 11px !important;
          margin:0 !important;
          border-radius:4px !important;
          background:#333 !important;
          color:#fff !important;
          font-size:12px !important;
          font-weight:400 !important;
          line-height:1.35 !important;
          white-space:normal !important;
          text-align:left !important;
          z-index:10020 !important;
          box-shadow:0 3px 10px rgba(0,0,0,.18) !important;
          visibility:hidden !important;
          opacity:0 !important;
          pointer-events:none !important;
          transition:opacity .12s ease !important;
        }

        #debtorProfile .hx-standing-select-info-row .info-tip .info-text::before {
          content:'' !important;
          position:absolute !important;
          top:-6px !important;
          left:50% !important;
          transform:translateX(-50%) !important;
          border-left:6px solid transparent !important;
          border-right:6px solid transparent !important;
          border-bottom:6px solid #333 !important;
        }

        #debtorProfile .hx-standing-select-info-row .info-tip:hover .info-text,
        #debtorProfile .hx-standing-select-info-row .info-tip:focus .info-text,
        #debtorProfile .hx-standing-select-info-row .info-tip:focus-within .info-text {
          visibility:visible !important;
          opacity:1 !important;
        }

        @media (max-width:768px) {
          #debtorProfile .hx-standing-select-info-row {
            width:100% !important;
            max-width:100% !important;
            min-width:0 !important;
            flex:1 1 100% !important;
          }

          #debtorProfile .hx-standing-select-info-row .info-tip .info-text {
            left:auto !important;
            right:0 !important;
            transform:none !important;
          }

          #debtorProfile .hx-standing-select-info-row .info-tip .info-text::before {
            left:auto !important;
            right:9px !important;
            transform:none !important;
          }
        }
      `;
      doc.head.appendChild(style);
    }

    let wrapper = debtorSection.querySelector('.hx-standing-select-info-row');
    if (!wrapper) {
      wrapper = doc.createElement('div');
      wrapper.className = 'hx-standing-select-info-row';
      select.parentNode.insertBefore(wrapper, select);
      wrapper.appendChild(select);
      wrapper.appendChild(info);
    } else {
      if (select.parentNode !== wrapper) wrapper.appendChild(select);
      if (info.parentNode !== wrapper) wrapper.appendChild(info);
    }

    info.setAttribute('tabindex', '0');
    info.setAttribute('aria-label', 'Standing Charges information');
  }

  frame.addEventListener('load', () => {
    attempts = 0;
    setTimeout(patchInfoLayout, 1200);
  });

  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchInfoLayout();
    } catch (e) {
      console.error(e);
    }
  }, 3000);
})();
