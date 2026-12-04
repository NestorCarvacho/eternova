# Probar el portal en local (sin Docker)

Si no tienes Docker, levanta API y front en dos terminales:

```bash
# Terminal 1 — API
cd backend
export PATH="$HOME/.local/bin:$PATH"
export JWT_SECRET=local-dev
export PORTAL_SEED_ENABLED=true
export DATABASE_URL=sqlite:///./data/eternova.db
export PORTAL_STORAGE_DIR=./data/portal-files
export PYTHONPATH=.
pip install -r requirements.txt   # solo la primera vez
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

```bash
# Terminal 2 — Front
cd frontend
npm install   # solo la primera vez
API_URL=http://127.0.0.1:8000 NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000 npm run dev -- -H 127.0.0.1 -p 3000
```

Abrir en el navegador:

- Ingreso: http://127.0.0.1:3000/portal/ingreso
- Cliente demo: `cliente.demo@eternova.cl` / `demo-cliente`
- Staff demo: `staff@eternova.cl` / `demo-staff`

Con Docker: desde la raíz, `docker compose up --build` y usar http://localhost/portal/ingreso