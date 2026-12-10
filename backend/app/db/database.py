
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

storage_path = Path(settings.storage_dir)
storage_path.mkdir(parents=True, exist_ok=True)

# Use Neon PostgreSQL when DATABASE_URL is configured.
# Otherwise, retain the local SQLite database.
DATABASE_URL = settings.database_url or (
    f"sqlite:///{(storage_path / 'morphix.db').resolve()}"
)

# Use the psycopg 3 driver.
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1,
    )

engine_options = {"pool_pre_ping": True}

if DATABASE_URL.startswith("sqlite"):
    engine_options["connect_args"] = {
        "check_same_thread": False
    }

engine = create_engine(DATABASE_URL, **engine_options)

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
