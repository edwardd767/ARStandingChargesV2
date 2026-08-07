(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  function applyCalendarIconSize() {
    const doc = frame.contentDocument;
    if (!doc || doc.getElementById('hxCalendarIconSizeV2')) return;

    const style = doc.createElement('style');
    style.id = 'hxCalendarIconSizeV2';
    style.textContent = `
      .date-picker-btn {
        width:38px !important;
        height:38px !important;
      }
      .date-picker-btn img.hx-calendar-field-icon {
        width:25px !important;
        height:22px !important;
        object-fit:contain !important;
      }
      .date-display {
        padding-right:48px !important;
      }
    `;
    doc.head.appendChild(style);
  }

  function loadDesktopDensityNavFix() {
    if (document.getElementById('hxDesktopDensityNavLoader')) return;
    const script = document.createElement('script');
    script.id = 'hxDesktopDensityNavLoader';
    script.src = 'desktop-density-nav-fix-v2.js?v=13';
    document.head.appendChild(script);
  }

  function loadGeneratedTableFit() {
    if (document.getElementById('hxGeneratedTableFitLoader')) return;
    const script = document.createElement('script');
    script.id = 'hxGeneratedTableFitLoader';
    script.src = 'generated-table-fit-v2.js?v=13';
    document.head.appendChild(script);
  }

  function loadDebtorInfoLayout() {
    if (document.getElementById('hxDebtorInfoLayoutLoader')) return;
    const script = document.createElement('script');
    script.id = 'hxDebtorInfoLayoutLoader';
    script.src = 'debtor-info-layout-v2.js?v=13';
    document.head.appendChild(script);
  }

  loadDesktopDensityNavFix();
  loadGeneratedTableFit();
  loadDebtorInfoLayout();

  frame.addEventListener('load', () => setTimeout(applyCalendarIconSize, 900));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') applyCalendarIconSize();
    } catch (e) {
      console.error(e);
    }
  }, 2400);
})();
