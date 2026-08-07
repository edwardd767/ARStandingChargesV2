(() => {
  const frame = document.getElementById('appFrame');
  if (!frame) return;

  const ICON_DATA = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAfCAYAAACPvW/2AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAAFiUAABYlAUlSJPAAAADMSURBVFhH7ZaxDcQgDEWdm8MVUzBLhnDJEAzCIFRMQcUeXHVScJSzibgcBU+i+RDp6YMIW621wkS8ePBvlpDEEpK4JWSMAWMMj09o1x25JfRLNu09lFIC5xyUUviUCkQE7z1Ya/lUg1po33dIKfG4C0SEGCOPG9RCvWfhipwzjxqmO0PTCXVvmVT5Fdrvp2toCUkMFfr8Ko6jl6FCI1hCEtMJrYtRQt3QiOeHtRZCCDxuUDdEROLj6huICETE4xPqhp5C3dBTLCGJ6YTef1ZLPTJE5S0AAAAASUVORK5CYII=';

  const MONTHS = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  const WEEKDAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

  function patchCalendar() {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win || doc.getElementById('hxInvoiceCalendarStyles')) return;

    const input = doc.getElementById('billingDate');
    const nativeInput = doc.getElementById('billingDatePicker');
    const pickerBtn = doc.querySelector('.date-input-wrap .date-picker-btn');
    if (!input || !pickerBtn) return;

    const style = doc.createElement('style');
    style.id = 'hxInvoiceCalendarStyles';
    style.textContent = `
      .date-picker-btn {
        color:#222 !important;
        width:32px !important;
        height:32px !important;
      }
      .date-picker-btn:hover { color:#222 !important; background:transparent !important; }
      .date-picker-btn img.hx-calendar-field-icon {
        width:20px;
        height:18px;
        object-fit:contain;
        display:block;
      }
      #hxInvoiceCalendar {
        position:fixed;
        z-index:1000005;
        width:309px;
        height:452px;
        background:#fff;
        border-radius:3px;
        overflow:hidden;
        box-shadow:0 4px 18px rgba(0,0,0,.32);
        display:none;
        font-family:Arial,Helvetica,sans-serif;
        color:#333;
        user-select:none;
      }
      #hxInvoiceCalendar.show { display:block; }
      .hx-cal-header {
        height:99px;
        background:#ff982f;
        color:#fff;
        padding:17px 23px 13px;
      }
      .hx-cal-year {
        font-size:16px;
        line-height:20px;
        opacity:.82;
        margin-bottom:7px;
      }
      .hx-cal-selected-label {
        font-size:33px;
        line-height:40px;
        font-weight:400;
        letter-spacing:-.5px;
        white-space:nowrap;
      }
      .hx-cal-body {
        height:292px;
        background:#fff;
        padding:0 17px;
      }
      .hx-cal-monthbar {
        height:55px;
        display:grid;
        grid-template-columns:32px 1fr 32px;
        align-items:center;
      }
      .hx-cal-nav {
        width:32px;
        height:32px;
        padding:0;
        border:none;
        background:transparent;
        color:#777;
        font-size:28px;
        line-height:30px;
        cursor:pointer;
        font-weight:300;
      }
      .hx-cal-nav:hover { color:#ff7f00; }
      .hx-cal-month-title {
        text-align:center;
        font-size:16px;
        font-weight:400;
        color:#3f3f3f;
      }
      .hx-cal-weekdays,
      .hx-cal-days {
        display:grid;
        grid-template-columns:repeat(7,1fr);
        text-align:center;
      }
      .hx-cal-weekdays {
        height:37px;
        align-items:center;
      }
      .hx-cal-weekday {
        color:#aaa;
        font-size:13px;
        font-weight:400;
      }
      .hx-cal-days {
        grid-auto-rows:35px;
        align-items:center;
      }
      .hx-cal-day {
        width:36px;
        height:36px;
        margin:auto;
        border:none;
        border-radius:50%;
        background:transparent;
        color:#333;
        font-size:14px;
        font-weight:400;
        cursor:pointer;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:0;
      }
      .hx-cal-day:hover { background:#fff3e8; }
      .hx-cal-day.selected {
        background:#ff982f;
        color:#fff;
      }
      .hx-cal-day.blank { cursor:default; }
      .hx-cal-day.blank:hover { background:transparent; }
      .hx-cal-footer {
        height:61px;
        display:flex;
        align-items:center;
        justify-content:space-between;
        padding:0 20px 0 20px;
        background:#fff;
      }
      .hx-cal-footer-right {
        display:flex;
        align-items:center;
        gap:32px;
      }
      .hx-cal-action {
        border:none;
        background:transparent;
        color:#ff7f00;
        font-size:15px;
        font-weight:600;
        padding:8px 0;
        cursor:pointer;
      }
      @media(max-width:420px) {
        #hxInvoiceCalendar {
          width:309px;
          max-width:calc(100vw - 12px);
          left:6px !important;
        }
      }
    `;
    doc.head.appendChild(style);

    pickerBtn.innerHTML = `<img class="hx-calendar-field-icon" src="${ICON_DATA}" alt="">`;
    pickerBtn.setAttribute('aria-label', 'Choose invoice date');
    if (nativeInput) nativeInput.style.display = 'none';

    const popup = doc.createElement('div');
    popup.id = 'hxInvoiceCalendar';
    popup.innerHTML = `
      <div class="hx-cal-header">
        <div class="hx-cal-year" id="hxCalYear"></div>
        <div class="hx-cal-selected-label" id="hxCalSelectedLabel"></div>
      </div>
      <div class="hx-cal-body">
        <div class="hx-cal-monthbar">
          <button type="button" class="hx-cal-nav" id="hxCalPrev" aria-label="Previous month">‹</button>
          <div class="hx-cal-month-title" id="hxCalMonthTitle"></div>
          <button type="button" class="hx-cal-nav" id="hxCalNext" aria-label="Next month">›</button>
        </div>
        <div class="hx-cal-weekdays">
          ${WEEKDAYS.map(d => `<div class="hx-cal-weekday">${d}</div>`).join('')}
        </div>
        <div class="hx-cal-days" id="hxCalDays"></div>
      </div>
      <div class="hx-cal-footer">
        <button type="button" class="hx-cal-action" id="hxCalToday">Today</button>
        <div class="hx-cal-footer-right">
          <button type="button" class="hx-cal-action" id="hxCalCancel">Cancel</button>
          <button type="button" class="hx-cal-action" id="hxCalOk">OK</button>
        </div>
      </div>
    `;
    doc.body.appendChild(popup);

    let selectedDate = parseDisplayDate(input.value) || new Date();
    let pendingDate = cloneDate(selectedDate);
    let viewYear = pendingDate.getFullYear();
    let viewMonth = pendingDate.getMonth();

    function cloneDate(d) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function parseDisplayDate(value) {
      const m = String(value || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (!m) return null;
      const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
      return Number.isNaN(d.getTime()) ? null : d;
    }

    function formatDisplayDate(d) {
      const dd = String(d.getDate()).padStart(2,'0');
      const mm = String(d.getMonth()+1).padStart(2,'0');
      return `${dd}/${mm}/${d.getFullYear()}`;
    }

    function formatNativeDate(d) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth()+1).padStart(2,'0');
      const dd = String(d.getDate()).padStart(2,'0');
      return `${yyyy}-${mm}-${dd}`;
    }

    function headerLabel(d) {
      const dayName = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
      const monthShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
      return `${dayName}, ${monthShort} ${d.getDate()}`;
    }

    function sameDate(a,b) {
      return a && b && a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
    }

    function render() {
      doc.getElementById('hxCalYear').textContent = pendingDate.getFullYear();
      doc.getElementById('hxCalSelectedLabel').textContent = headerLabel(pendingDate);
      doc.getElementById('hxCalMonthTitle').textContent = `${MONTHS[viewMonth]} ${viewYear}`;

      const daysWrap = doc.getElementById('hxCalDays');
      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const cells = [];

      for (let i=0; i<firstDay; i++) cells.push('<span class="hx-cal-day blank"></span>');
      for (let day=1; day<=daysInMonth; day++) {
        const current = new Date(viewYear, viewMonth, day);
        const selected = sameDate(current, pendingDate) ? ' selected' : '';
        cells.push(`<button type="button" class="hx-cal-day${selected}" data-day="${day}">${day}</button>`);
      }
      while (cells.length < 42) cells.push('<span class="hx-cal-day blank"></span>');
      daysWrap.innerHTML = cells.join('');

      daysWrap.querySelectorAll('.hx-cal-day[data-day]').forEach(btn => {
        btn.addEventListener('click', () => {
          pendingDate = new Date(viewYear, viewMonth, Number(btn.dataset.day));
          render();
        });
      });
    }

    function positionPopup() {
      const rect = input.closest('.date-input-wrap').getBoundingClientRect();
      const width = 309;
      const height = 452;
      let left = rect.left;
      let top = rect.bottom + 7;
      if (left + width > win.innerWidth - 8) left = win.innerWidth - width - 8;
      if (left < 8) left = 8;
      if (top + height > win.innerHeight - 8) {
        top = Math.max(8, rect.top - height - 7);
      }
      popup.style.left = `${Math.round(left)}px`;
      popup.style.top = `${Math.round(top)}px`;
    }

    function openCalendar() {
      selectedDate = parseDisplayDate(input.value) || selectedDate || new Date();
      pendingDate = cloneDate(selectedDate);
      viewYear = pendingDate.getFullYear();
      viewMonth = pendingDate.getMonth();
      render();
      positionPopup();
      popup.classList.add('show');
    }

    function closeCalendar() {
      popup.classList.remove('show');
    }

    win.openBillingDatePicker = openCalendar;

    input.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openCalendar();
    };
    pickerBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      openCalendar();
    };

    doc.getElementById('hxCalPrev').onclick = () => {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      render();
    };
    doc.getElementById('hxCalNext').onclick = () => {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      render();
    };
    doc.getElementById('hxCalToday').onclick = () => {
      pendingDate = new Date();
      pendingDate = new Date(pendingDate.getFullYear(), pendingDate.getMonth(), pendingDate.getDate());
      viewYear = pendingDate.getFullYear();
      viewMonth = pendingDate.getMonth();
      render();
    };
    doc.getElementById('hxCalCancel').onclick = closeCalendar;
    doc.getElementById('hxCalOk').onclick = () => {
      selectedDate = cloneDate(pendingDate);
      input.value = formatDisplayDate(selectedDate);
      if (nativeInput) nativeInput.value = formatNativeDate(selectedDate);
      input.dispatchEvent(new win.Event('change', { bubbles:true }));
      closeCalendar();
    };

    doc.addEventListener('mousedown', (e) => {
      if (!popup.classList.contains('show')) return;
      if (popup.contains(e.target) || input.contains(e.target) || pickerBtn.contains(e.target)) return;
      closeCalendar();
    });

    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCalendar();
    });

    win.addEventListener('resize', () => {
      if (popup.classList.contains('show')) positionPopup();
    });
    win.addEventListener('scroll', () => {
      if (popup.classList.contains('show')) positionPopup();
    }, true);
  }

  frame.addEventListener('load', () => setTimeout(patchCalendar, 350));
  setTimeout(() => {
    try {
      if (frame.contentDocument?.readyState === 'complete') patchCalendar();
    } catch (e) {
      console.error(e);
    }
  }, 1600);
})();
