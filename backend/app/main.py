import logging
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import SessionLocal
from app.routers import (
    contact,
    health,
    portal_auth,
    portal_case,
    portal_delivery,
    portal_documents,
    portal_persons,
    portal_staff,
)
from app.seed_portal import seed_portal_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eternova")


def migrate() -> None:
    root = Path(__file__).resolve().parents[1]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("script_location", str(root / "alembic"))
    command.upgrade(config, "head")


@asynccontextmanager
async def lifespan(_: FastAPI):
    migrate()
    db = SessionLocal()
    try:
        seed_portal_data(db)
    finally:
        db.close()
    if settings.database_url.startswith("sqlite"):
        logger.warning("using SQLite; link Postgres on Railway for persistent leads")
    logger.info("database ready mail=%s portal_seed=%s", settings.mail_enabled, settings.portal_seed_enabled)
    yield


app = FastAPI(title="Eternova API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["content-type", "accept", "authorization"],
)
app.include_router(health.router, prefix="/api")
app.include_router(contact.router, prefix="/api")
app.include_router(portal_auth.router, prefix="/api")
app.include_router(portal_case.router, prefix="/api")
app.include_router(portal_documents.router, prefix="/api")
app.include_router(portal_persons.router, prefix="/api")
app.include_router(portal_delivery.router, prefix="/api")
app.include_router(portal_staff.router, prefix="/api")
