from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./data/eternova.db"
    cors_origins: str = "http://localhost:3000,http://localhost"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_use_tls: bool = True
    smtp_use_ssl: bool = False
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    contact_to: str = ""

    jwt_secret: str = "dev-change-me"
    jwt_expire_hours: int = 168
    portal_storage_dir: str = "./data/portal-files"
    virtual_shop_url: str = "https://tienda.eternova.cl"
    portal_seed_enabled: bool = True
    portal_seed_client_email: str = "cliente.demo@eternova.cl"
    portal_seed_client_password: str = "demo-cliente"
    portal_seed_staff_email: str = "staff@eternova.cl"
    portal_seed_staff_password: str = "demo-staff"

    @field_validator("database_url", mode="before")
    @classmethod
    def use_psycopg_driver(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        if value.startswith("postgres://"):
            value = "postgresql://" + value.removeprefix("postgres://")
        if value.startswith("postgresql://"):
            return "postgresql+psycopg://" + value.removeprefix("postgresql://")
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def mail_enabled(self) -> bool:
        return bool(self.smtp_host and self.contact_to)


settings = Settings()

if settings.database_url.startswith("sqlite:///./"):
    Path("data").mkdir(parents=True, exist_ok=True)

Path(settings.portal_storage_dir).mkdir(parents=True, exist_ok=True)
