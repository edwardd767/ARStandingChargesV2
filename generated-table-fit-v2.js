(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  function patchGeneratedTableFit() {
    const doc = frame.contentDocument;
    if (!doc || doc.getElementById('hxGeneratedTableFitStyles')) return;

    const style = doc.createElement('style');
    style.id = 'hxGeneratedTableFitStyles';
    style.textContent = `
      /* Keep Generated Standing Charges fully visible at normal 100% desktop zoom. */
      @media (min-width: 769px) {
        .generated-table {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          table-layout: fixed !important;
        }

        .generated-table-wrap,
        .generated-table.closest-table-wrap,
        .generated-table + * {
          max-width: 100% !important;
        }

        .generated-table th,
        .generated-table td {
          padding: 8px 6px !important;
          font-size: 12px !important;
          line-height: 1.25 !important;
          white-space: normal !important;
          overflow-wrap: anywhere !important;
          word-break: normal !important;
          vertical-align: middle !important;
        }

        .generated-table th:nth-child(1),
        .generated-table td:nth-child(1) { width: 4% !important; }
        .generated-table th:nth-child(2),
        .generated-table td:nth-child(2) { width: 12% !important; }
        .generated-table th:nth-child(3),
        .generated-table td:nth-child(3) { width: 8% !important; }
        .generated-table th:nth-child(4),
        .generated-table td:nth-child(4) { width: 19% !important; }
        .generated-table th:nth-child(5),
        .generated-table td:nth-child(5) { width: 12% !important; }
        .generated-table th:nth-child(6),
        .generated-table td:nth-child(6) { width: 25% !important; }
        .generated-table th:nth-child(7),
        .generated-table td:nth-child(7) { width: 11% !important; }
        .generated-table th:nth-child(8),
        .generated-table td:nth-child(8) { width: 9% !important; }

        .generated-table th:nth-child(7),
        .generated-table td:nth-child(7),
        .generated-table th:nth-child(8),
        .generated-table td:nth-child(8) {
          white-space: nowrap !important;
        }

        .generated-table td:nth-child(7) {
          text-align: right !important;
        }

        .generated-table .badge,
        .generated-table .status-badge {
          max-width: 100% !important;
          font-size: 11px !important;
          padding: 5px 8px !important;
          white-space: nowrap !important;
        }

        .generated-table .checkbox {
          margin-left: auto !important;
          margin-right: auto !important;
        }

        /* Remove the horizontal scrollbar created by the old min-width rule. */
        .generated-table-wrapper,
        .generated-table-wrap,
        .section-card .table-wrap:has(.generated-table),
        .table-wrap:has(.generated-table) {
          width: 100% !important;
          max-width: 100% !important;
          overflow-x: hidden !important;
        }
      }
    `;
    doc.head.appendChild(style);
  }

  frame.addEventListener('load', () => setTimeout(patchGeneratedTableFit, 1800));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchGeneratedTableFit();
    } catch (e) {
      console.error(e);
    }
  }, 3400);
})();
