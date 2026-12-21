from collections import deque
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler

from database import SessionLocal, Event

# In-memory очередь: сюда складываем сработавшие напоминания,
# фронтенд будет их забирать опросом /reminders/pending
pending_notifications = deque()

scheduler = BackgroundScheduler()


def check_reminders():
    """Запускается раз в минуту. Ищет напоминания, время которых наступило."""
    db = SessionLocal()
    try:
        now = datetime.now()
        due = (
            db.query(Event)
            .filter(
                Event.reminder_time.isnot(None),
                Event.reminder_time <= now,
                Event.notified == False,  # noqa: E712
            )
            .all()
        )

        for event in due:
            print(f"🔔 НАПОМИНАНИЕ: {event.title} — {event.description}")

            pending_notifications.append(
                {
                    "id": event.id,
                    "title": event.title,
                    "description": event.description,
                    "event_time": event.event_time.isoformat(),
                    "reminder_time": event.reminder_time.isoformat(),
                }
            )
            event.notified = True

        db.commit()
    except Exception as exc:
        print(f"Ошибка в планировщике: {exc}")
    finally:
        db.close()


def start_scheduler():
    """Регистрирует задачу и стартует планировщик."""
    scheduler.add_job(check_reminders, "interval", minutes=1, id="check_reminders")
    scheduler.start()


def pop_pending():
    """Возвращает накопившиеся уведомления и очищает очередь."""
    items = list(pending_notifications)
    pending_notifications.clear()
    return items