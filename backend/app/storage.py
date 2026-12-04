import re
import uuid
from pathlib import Path

from app.config import settings

_SAFE_SEGMENT = re.compile(r"[^a-zA-Z0-9._-]+")


def storage_root() -> Path:
    root = Path(settings.portal_storage_dir)
    root.mkdir(parents=True, exist_ok=True)
    return root


def _safe_name(name: str) -> str:
    return _SAFE_SEGMENT.sub("_", name)[:120] or "file"


def save_case_file(case_id: uuid.UUID, kind: str, original_filename: str, data: bytes) -> str:
    ext = Path(original_filename).suffix.lower()
    if ext not in {".jpg", ".jpeg", ".pdf"}:
        ext = ".bin"
    key = f"{case_id}/{kind}/{uuid.uuid4()}_{_safe_name(Path(original_filename).stem)}{ext}"
    path = storage_root() / key
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return key


def open_case_file(storage_key: str) -> Path:
    root = storage_root().resolve()
    path = (root / storage_key).resolve()
    if not str(path).startswith(str(root)):
        raise FileNotFoundError("invalid storage key")
    if not path.is_file():
        raise FileNotFoundError("missing file")
    return path