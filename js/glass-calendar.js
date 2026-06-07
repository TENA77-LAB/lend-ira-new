(function (window) {
  'use strict';

  var monthOnlyFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long' });
  var fullDateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  var WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function sameDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function isToday(date) {
    return sameDay(date, new Date());
  }

  function toDateKey(date) {
    var month = String(date.getMonth() + 1);
    var day = String(date.getDate());
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return date.getFullYear() + '-' + month + '-' + day;
  }

  function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function getMonthStartOffset(year, month) {
    return (new Date(year, month, 1).getDay() + 6) % 7;
  }

  function shiftMonth(date, delta) {
    return new Date(date.getFullYear(), date.getMonth() + delta, 1);
  }

  function monthKey(date) {
    return date.getFullYear() + '-' + date.getMonth();
  }

  function buildMonthGrid(year, month, options) {
    var today = options.today;
    var selectedDate = options.selectedDate;
    var grid = document.createElement('div');
    grid.className = 'calendar-panel__days';

    var weekdayRow = document.createElement('div');
    weekdayRow.className = 'calendar-panel__weekdays';
    weekdayRow.setAttribute('aria-hidden', 'true');
    WEEKDAYS.forEach(function (label) {
      var span = document.createElement('span');
      span.textContent = label;
      weekdayRow.appendChild(span);
    });
    grid.appendChild(weekdayRow);

    var cells = document.createElement('div');
    cells.className = 'calendar-panel__cells';

    var offset = getMonthStartOffset(year, month);
    for (var i = 0; i < offset; i++) {
      var empty = document.createElement('div');
      empty.className = 'calendar-panel__cell calendar-panel__cell--empty';
      empty.setAttribute('aria-hidden', 'true');
      cells.appendChild(empty);
    }

    var totalDays = getDaysInMonth(year, month);
    for (var day = 1; day <= totalDays; day++) {
      var date = new Date(year, month, day);
      var isPast = date < today;
      var cell = document.createElement('div');
      cell.className = 'calendar-panel__cell';

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-panel__day';
      button.textContent = String(day);
      button.dataset.date = toDateKey(date);
      button.disabled = isPast;
      button.setAttribute('aria-label', fullDateFormatter.format(date));

      if (sameDay(date, selectedDate)) button.classList.add('is-selected');
      if (isToday(date) && !sameDay(date, selectedDate)) button.classList.add('is-today');

      cell.appendChild(button);
      cells.appendChild(cell);
    }

    grid.appendChild(cells);
    return grid;
  }

  function renderPanel(panel, monthDate, state) {
    panel.innerHTML = '';

    var title = document.createElement('p');
    title.className = 'calendar-panel__title';
    title.textContent = capitalize(monthOnlyFormatter.format(monthDate));

    var year = document.createElement('p');
    year.className = 'calendar-panel__year';
    year.textContent = String(monthDate.getFullYear());

    panel.appendChild(title);
    panel.appendChild(year);
    panel.appendChild(buildMonthGrid(
      monthDate.getFullYear(),
      monthDate.getMonth(),
      {
        today: state.today,
        selectedDate: state.selectedDate,
      }
    ));
  }

  function initGlassCalendar(root) {
    var currentPanel = root.querySelector('[data-calendar-panel="current"]');
    var selectedEl = root.querySelector('[data-calendar-selected]');
    var prevBtn = root.querySelector('[data-calendar-prev]');
    var nextBtn = root.querySelector('[data-calendar-next]');
    var hiddenInput = document.getElementById('preferred-date');
    var displayInput = document.getElementById('preferred-date-display');

    if (!currentPanel) return;

    var today = new Date();
    today.setHours(0, 0, 0, 0);

    var minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    var centerMonth = new Date(minMonth);
    var selectedDate = new Date(today);

    function emitChange() {
      var formattedDate = fullDateFormatter.format(selectedDate);
      if (hiddenInput) hiddenInput.value = toDateKey(selectedDate);
      if (displayInput) displayInput.value = formattedDate;
      if (selectedEl) {
        selectedEl.textContent = 'Выбрано: ' + formattedDate;
      }
      root.dispatchEvent(new CustomEvent('calendar:select', {
        detail: { date: new Date(selectedDate) },
      }));
    }

    function canGoPrev() {
      return monthKey(centerMonth) !== monthKey(minMonth);
    }

    function renderAll() {
      renderPanel(currentPanel, centerMonth, {
        today: today,
        selectedDate: selectedDate,
      });

      if (prevBtn) prevBtn.disabled = !canGoPrev();
      if (nextBtn) nextBtn.disabled = false;
      emitChange();
    }

    function goPrev() {
      if (!canGoPrev()) return;
      centerMonth = shiftMonth(centerMonth, -1);
      renderAll();
    }

    function goNext() {
      centerMonth = shiftMonth(centerMonth, 1);
      renderAll();
    }

    currentPanel.addEventListener('click', function (event) {
      var button = event.target.closest('.calendar-panel__day');
      if (!button || button.disabled) return;

      selectedDate = new Date(button.dataset.date + 'T12:00:00');
      renderAll();
    });

    if (prevBtn) prevBtn.addEventListener('click', goPrev);
    if (nextBtn) nextBtn.addEventListener('click', goNext);

    renderAll();
  }

  function boot() {
    document.querySelectorAll('[data-glass-calendar]').forEach(initGlassCalendar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
