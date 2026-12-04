#!/usr/bin/env python3
"""Smoke test portal login → timeline (needs playwright: pip install playwright && playwright install chromium)."""
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3000"


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(f"{BASE}/portal/ingreso", wait_until="networkidle")
        page.fill('input[name="email"]', "cliente.demo@eternova.cl")
        page.fill('input[name="password"]', "demo-cliente")
        page.click('button[type="submit"]')
        page.wait_for_url("**/portal**", timeout=15000)
        page.wait_for_load_state("networkidle")
        body = page.inner_text("body")
        if "No encontramos esta página" in body:
            raise SystemExit("FAIL: landed on marketing 404 after login")
        if "Portal de familia" not in body and "Firma de contrato" not in body:
            raise SystemExit(f"FAIL: unexpected body snippet: {body[:200]!r}")
        print("OK: client portal timeline visible")
        browser.close()


if __name__ == "__main__":
    main()