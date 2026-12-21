// При деплое на Railway замените этот URL на адрес бекенд-сервиса
const API_URL = "http://localhost:8000";

const form = document.getElementById("event-form");
const eventsList = document.getElementById("events-list");
const notifyBtn = document.getElementById("enable-notifications");

// --- Запрос разрешения на браузерные уведомления ---
notifyBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Браузер не поддерживает уведомления");
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    notifyBtn.textContent = "🔔 Уведомления включены";
    notifyBtn.disabled = true;
  }
});

// --- Загрузка событий ---
async function loadEvents() {
  try {
    const res = await fetch(`${API_URL}/events`);
    const events = await res.json();

    eventsList.innerHTML = "";

    if (events.length === 0) {
      eventsList.innerHTML = '<p class="empty">Пока нет событий</p>';
      return;
    }

    events.forEach((event) => {
      const item = document.createElement("div");
      item.className = "event-item";

      const eventTime = new Date(event.event_time).toLocaleString("ru-RU");
      const reminderTime = event.reminder_time
        ? new Date(event.reminder_time).toLocaleString("ru-RU")
        : "—";

      item.innerHTML = `
        <div class="event-info">
          <h3>${escapeHtml(event.title)}</h3>
          <p>${escapeHtml(event.description || "")}</p>
          <p>🕒 Событие: ${eventTime}</p>
          <p>⏰ Напоминание: ${reminderTime}</p>
        </div>
        <button class="btn-danger" data-id="${event.id}">Удалить</button>
      `;

      eventsList.appendChild(item);
    });

    // Обработчики удаления
    document.querySelectorAll(".btn-danger").forEach((btn) => {
      btn.addEventListener("click", () => deleteEvent(btn.dataset.id));
    });
  } catch (err) {
    console.error("Ошибка загрузки событий:", err);
  }
}

// --- Создание события ---
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const event_time = document.getElementById("event_time").value;
  const reminder_time = document.getElementById("reminder_time").value || null;

  if (!title || !event_time) return;

  const payload = {
    title,
    description,
    event_time,
    reminder_time,
  };

  try {
    const res = await fetch(`${API_URL}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error("Ошибка сервера");

    form.reset();
    loadEvents();
  } catch (err) {
    alert("Не удалось создать событие: " + err.message);
  }
});

// --- Удаление события ---
async function deleteEvent(id) {
  try {
    await fetch(`${API_URL}/events/${id}`, { method: "DELETE" });
    loadEvents();
  } catch (err) {
    console.error("Ошибка удаления:", err);
  }
}

// --- Опрос сработавших напоминаний ---
async function pollReminders() {
  try {
    const res = await fetch(`${API_URL}/reminders/pending`);
    const reminders = await res.json();

    reminders.forEach((r) => {
      const text = r.description
        ? `${r.title} — ${r.description}`
        : r.title;

      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("⏰ Напоминание", { body: text });
      } else {
        alert(`⏰ Напоминание: ${text}`);
      }
    });
  } catch (err) {
    // Бекенд может быть ещё не запущен — молча пропускаем
  }
}

// --- Защита от XSS ---
function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// --- Старт ---
loadEvents();
setInterval(pollReminders, 30000); // опрос каждые 30 секунд

if ("Notification" in window && Notification.permission === "granted") {
  notifyBtn.textContent = "🔔 Уведомления включены";
  notifyBtn.disabled = true;
}