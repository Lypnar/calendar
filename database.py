import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

# По умолчанию используем SQLite — файл рядом с проектом.
# На Railway позже можно будет подставить DATABASE_URL от PostgreSQL.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./calendar.db")

# check_same_thread=False нужен только для SQLite, чтобы APScheduler
# из другого потока мог писать в БД.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, default="")
    event_time = Column(DateTime, nullable=False)        # когда само событие
    reminder_time = Column(DateTime, nullable=True)      # когда напомнить
    notified = Column(Boolean, default=False)            # уже напомнили?


# Создаём таблицу при импорте модуля
Base.metadata.create_all(bind=engine)