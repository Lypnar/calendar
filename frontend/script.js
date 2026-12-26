const API_URL = "";

const form = document.getElementById("event-form");
const eventsList = document.getElementById("events-list");
const eventsCount = document.getElementById("events-count");
const menuEventsCount = document.getElementById("menu-events-count");
const notifyBtn = document.getElementById("enable-notifications");
const calendarGrid = document.getElementById("calendar-grid");
const monthLabel = document.getElementById("month-label");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");
const todayBtn = document.getElementById("today-btn");
const countdownEl = document.getElementById("countdown");
const toastContainer = document.getElementById("toast-container");

const selectedDayTitle = document.getElementById("selected-day-title");
const selectedDaySub = document.getElementById("selected-day-sub");
const selectedDayList = document.getElementById("selected-day-list");
const selectedDayAddBtn = document.getElementById("selected-day-add-btn");

const menuButtons = document.querySelectorAll(".menu-btn");
const reminderChips = document.querySelectorAll(".chip[data-remind]");

let allEvents = [];
let currentMonthDate = new Date();
currentMonthDate.setDate(1);
let selectedDateKey = dateKeyFromDate(new Date());
let navDirection = 0;

const MONTHS_RU = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];
const MONTHS_GEN = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря"
];
const WEEKDAYS_SHORT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

/* --- Верхнее меню: переключение вкладок --- */
function setView(view) {
  document.body.dataset.view = view;
  menuButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

menuButtons.forEach((btn) => {
  btn.addEventListener("click", () => setView(btn.dataset.view));
});

/* --- Уведомления --- */
notifyBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showToast("Браузер не поддерживает уведомления", "reminder");
    return;
  }
  const permission = await Notification.requestPermission();
  updateNotifyButton(permission);
});

function updateNotifyButton(permission) {
  if (permission === "granted") {
    notifyBtn.innerHTML = "<span>✓</span> <span class='notify-label'>Включены</span>";
    notifyBtn.disabled = true;
  }
}

if ("Notification" in window && Notification.permission === "granted") {
  updateNotifyButton("granted");
}

/* --- Обратный отсчёт --- */
function updateCountdown() {
  const now = new Date();
  const nextNY = new Date(now.getFullYear() + 1, 0, 1);
  const diff = nextNY - now;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  countdownEl.textContent = `⏳ ${days} д. ${hours} ч. до НГ`;
}
updateCountdown();
setInterval(updateCountdown, 30000);

/* --- Утилиты дат --- */
function dateKeyFromDate(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dateKeyFromStr(str) {
  return dateKeyFromDate(new Date(str));
}

/* --- Загрузка событий --- */
async function loadEvents() {
  try {
    const res = await fetch(`${API_URL}/events`);
    if (!res.ok) throw new Error("Ошибка загрузки");
    allEvents = await res.json();
    renderCalendar();
    renderAgenda();
    renderSelectedDay();
  } catch (err) {
    console.error(err);
    showToast("Не удалось загрузить события", "reminder");
  }
}

/* --- Рендер календаря --- */
function renderCalendar(animate = false) {
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  monthLabel.textContent = `${MONTHS_RU[month]} ${year}`;
  calendarGrid.innerHTML = "";

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKeyFromDate(new Date());

  const byDay = {};
  allEvents.forEach((ev) => {
    const key = dateKeyFromStr(ev.event_time);
    if (!byDay[key]) byDay[key] = [];
    byDay[key].push(ev);
  });

  let idx = 0;

  for (let i = 0; i < startOffset; i++) {
    const cell = document.createElement("div");
    cell.className = "day-cell other-month";
    cell.style.setProperty("--i", idx++);
    calendarGrid.appendChild(cell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${month}-${day}`;
    const cell = document.createElement("div");
    cell.className = "day-cell";
    cell.style.setProperty("--i", idx++);

    if (key === todayKey) cell.classList.add("today");
    if (key === selectedDateKey) cell.classList.add("selected");

    const header = document.createElement("div");
    header.className = "day-header";
    const num = document.createElement("span");
    num.className = "day-number";
    num.textContent = day;
    header.appendChild(num);
    cell.appendChild(header);

    const dayEvents = byDay[key] || [];
    if (dayEvents.length > 0) {
      const wrap = document.createElement("div");
      wrap.className = "day-events";

      dayEvents.slice(0, 2).forEach((ev) => {
        const pill = document.createElement("div");
        pill.className = "day-pill" + (ev.reminder_time ? " has-reminder" : "");
        pill.textContent = ev.title;
        pill.title = ev.title;
        wrap.appendChild(pill);
      });

      if (dayEvents.length > 2) {
        const more = document.createElement("div");
        more.className = "day-more";
        more.textContent = `+${dayEvents.length - 2}`;
        wrap.appendChild(more);
      }

      cell.appendChild(wrap);
    }

    cell.addEventListener("click", () => {
      selectedDateKey = key;
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00`;
      document.getElementById("event_time").value = iso;
      renderCalendar();
      renderSelectedDay();
    });

    calendarGrid.appendChild(cell);
  }

  const total = startOffset + daysInMonth;
  const remaining = (7 - (total % 7)) % 7;
  for (let i = 0; i < remaining; i++) {
    const cell = document.createElement("div");
    cell.className = "day-cell other-month";
    cell.style.setProperty("--i", idx++);
    calendarGrid.appendChild(cell);
  }

  if (animate) {
    calendarGrid.classList.remove("anim-next", "anim-prev");
    void calendarGrid.offsetWidth;
    calendarGrid.classList.add(navDirection >= 0 ? "anim-next" : "anim-prev");
  }
}

/* --- Рендер панели выбранного дня --- */
function renderSelectedDay() {
  const [y, m, d] = selectedDateKey.split("-").map(Number);
  const dateObj = new Date(y, m, d);
  const today = new Date();

  const isToday = dateKeyFromDate(today) === selectedDateKey;
  selectedDayTitle.textContent = `${d} ${MONTHS_GEN[m]}, ${WEEKDAYS_SHORT[dateObj.getDay()]}`;
  selectedDaySub.textContent = isToday ? "Сегодня" : "Нажмите «+ Событие», чтобы добавить";

  const dayEvents = allEvents.filter((ev) => dateKeyFromStr(ev.event_time) === selectedDateKey);

  selectedDayList.innerHTML = "";

  if (dayEvents.length === 0) {
    selectedDayList.innerHTML = '<div class="selected-day-empty">На этот день событий нет</div>';
    return;
  }

  dayEvents.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "event-card" + (ev.reminder_time ? " has-reminder" : "");
    const timeStr = new Date(ev.event_time).toLocaleTimeString("ru-RU", {
      hour: "2-digit", minute: "2-digit"
    });
    card.innerHTML = `
      <div class="event-card-main">
        <h3>${escapeHtml(ev.title)}</h3>
        ${ev.description ? `<p>${escapeHtml(ev.description)}</p>` : ""}
        <div class="event-meta"><span>🕒 ${timeStr}</span></div>
      </div>
      <button class="btn-delete" title="Удалить">✕</button>
    `;
    card.querySelector(".btn-delete").addEventListener("click", () => deleteEvent(ev.id));
    selectedDayList.appendChild(card);
  });
}

/* --- Рендер общего списка событий --- */
function renderAgenda() {
  eventsList.innerHTML = "";
  eventsCount.textContent = allEvents.length;
  menuEventsCount.textContent = allEvents.length;

  if (allEvents.length === 0) {
    eventsList.innerHTML = '<div class="empty-state">Пока нет событий. Добавьте первое!</div>';
    return;
  }

  const sorted = [...allEvents].sort((a, b) => new Date(a.event_time) - new Date(b.event_time));

  sorted.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "event-card" + (ev.reminder_time ? " has-reminder" : "");

    const eventStr = new Date(ev.event_time).toLocaleString("ru-RU", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    });
    const reminderStr = ev.reminder_time
      ? new Date(ev.reminder_time).toLocaleString("ru-RU", {
          day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
        })
      : null;

    card.innerHTML = `
      <div class="event-card-main">
        <h3>${escapeHtml(ev.title)}</h3>
        ${ev.description ? `<p>${escapeHtml(ev.description)}</p>` : ""}
        <div class="event-meta">
          <span>📅 ${eventStr}</span>
          ${reminderStr ? `<span>⏰ ${reminderStr}</span>` : ""}
        </div>
      </div>
      <button class="btn-delete" title="Удалить">✕</button>
    `;

    card.querySelector(".btn-delete").addEventListener("click", () => deleteEvent(ev.id));
    eventsList.appendChild(card);
  });
}

/* --- Навигация по месяцам --- */
prevMonthBtn.addEventListener("click", () => {
  navDirection = -1;
  currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
  renderCalendar(true);
});

nextMonthBtn.addEventListener("click", () => {
  navDirection = 1;
  currentMonthDate.setMonth(currentMonthDate.getMonth() + 1);
  renderCalendar(true);
});

todayBtn.addEventListener("click", () => {
  const now = new Date();
  navDirection = 0;
  currentMonthDate = new Date(now.getFullYear(), now.getMonth(), 1);
  selectedDateKey = dateKeyFromDate(now);
  renderCalendar(true);
  renderSelectedDay();
});

/* --- Кнопка "+ Событие" из выбранного дня --- */
selectedDayAddBtn.addEventListener("click", () => {
  const [y, m, d] = selectedDateKey.split("-").map(Number);
  document.getElementById("event_time").value =
    `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}T12:00`;
  setView("add");
  setTimeout(() => document.getElementById("title").focus(), 100);
});

/* --- Быстрые пресеты напоминаний --- */
reminderChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const eventInput = document.getElementById("event_time");
    if (!eventInput.value) {
      showToast("Сначала укажите дату и время события", "reminder");
      return;
    }
    const minutes = Number(chip.dataset.remind);
    const base = new Date(eventInput.value);
    base.setMinutes(base.getMinutes() - minutes);

    const pad = (n) => String(n).padStart(2, "0");
    const formatted = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;
    document.getElementById("reminder_time").value = formatted;
  });
});

/* --- Создание события --- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const event_time = document.getElementById("event_time").value;
  const reminder_time = document.getElementById("reminder_time").value || null;

  if (!title || !event_time) return;

  try {
    const res = await fetch(`${API_URL}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, event_time, reminder_time }),
    });

    if (!res.ok) throw new Error("Ошибка сервера");

    form.reset();
    await loadEvents();
    showToast(`Событие «${title}» добавлено`, "success");

    // Если экран узкий — возвращаем в календарь
    if (window.innerWidth <= 1024) {
      setView("calendar");
    }
  } catch (err) {
    showToast("Не удалось создать событие", "reminder");
  }
});

/* --- Удаление --- */
async function deleteEvent(id) {
  try {
    await fetch(`${API_URL}/events/${id}`, { method: "DELETE" });
    await loadEvents();
    showToast("Событие удалено");
  } catch (err) {
    showToast("Ошибка удаления", "reminder");
  }
}

/* --- Напоминания --- */
async function pollReminders() {
  try {
    const res = await fetch(`${API_URL}/reminders/pending`);
    if (!res.ok) return;
    const reminders = await res.json();

    reminders.forEach((r) => {
      const text = r.description ? `${r.title} — ${r.description}` : r.title;

      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("⏰ Напоминание", { body: text });
      }
      showToast(`⏰ ${text}`, "reminder");
    });
  } catch (err) {}
}

/* --- Toast --- */
function showToast(message, type = "") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  toastContainer.appendChild(el);

  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "0.25s";
    setTimeout(() => el.remove(), 260);
  }, 3500);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/* --- Старт --- */
loadEvents();
setInterval(pollReminders, 20000);