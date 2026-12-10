from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

# Ensure the storage directory exists.
storage_path = Path(settings.storage_dir)
storage_path.mkdir(parents=True, exist_ok=True)

# SQLite database location.
DATABASE_URL = f"sqlite:///{(storage_path / 'morphix.db').resolve()}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
