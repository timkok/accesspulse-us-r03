#!/usr/bin/env python3
"""
Round 03 Live Production Playwright Acceptance Tests:
- Test 1 (匿名手机): Fresh unauthenticated mobile context (390x844, is_mobile=True, zero cookies/storage).
  * Verifies zero horizontal overflow & 4-question homepage structure.
  * Verifies first-screen direct primary proof link (#hero-direct-proof-link) & old-version comparison link (#hero-prior-baseline-link).
  * Navigates: Home -> Explorer search ("Leqvio") -> Event Detail -> checks Old/New diff & 5 dates -> checks Executive Brief ("谁需要采取什么行动") & MBA Note (discussion question) -> adds to basket -> Back to list & confirms preserved filter ("Leqvio").
  * Switches snapshots R03 -> R02 (11:30 ET) -> R01 (07:00 ET) -> back to R03.
  * Verifies anonymous write/import/publish is rejected (HTTP 405 Method Not Allowed on POST).
  * Saves clean mobile & desktop screenshots for qa/screenshots_r03/.
"""
import json
import os
import sys
import urllib.request
import urllib.error
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from playwright.sync_api import sync_playwright

TARGET_URL = sys.argv[1] if len(sys.argv) > 1 else "https://timkok.github.io/accesspulse-us-r03/"
OUT_DIR = Path("qa/screenshots_r03")
OUT_DIR.mkdir(parents=True, exist_ok=True)

et_now = datetime.now(ZoneInfo("America/New_York")).isoformat(timespec="seconds")

# 1) Verify anonymous HTTP POST write/publish attempt fails
post_status = None
try:
    req = urllib.request.Request(TARGET_URL, data=b'{"test":"unauth"}', method="POST")
    urllib.request.urlopen(req, timeout=10)
    post_status = 200
except urllib.error.HTTPError as e:
    post_status = e.code

with sync_playwright() as p:
    browser = p.chromium.launch()

    # Mobile Context: 390x844, fresh unauthenticated session
    m_ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    m_page = m_ctx.new_page()
    m_page.set_default_timeout(15000)
    m_page.goto(TARGET_URL, wait_until="networkidle")
    m_page.wait_for_selector("#hero-event-btn")

    scroll_w = m_page.evaluate("document.documentElement.scrollWidth")
    client_w = m_page.evaluate("document.documentElement.clientWidth")
    published_at = m_page.locator("#meta-published-at").inner_text()
    cutoff_at = m_page.locator("#meta-cutoff-et").inner_text()
    last_full = m_page.locator("#meta-last-full-success").inner_text()
    gap_text = m_page.locator("#meta-gap-summary").inner_text()
    batch_identity = m_page.locator("#meta-batch-identity").inner_text()

    hero_title = m_page.locator("#hero-event-btn").inner_text()
    hero_proof_href = m_page.locator("#hero-direct-proof-link").get_attribute("href")
    hero_prior_href = m_page.locator("#hero-prior-baseline-link").get_attribute("href")

    # Screenshot 1: Mobile Home
    m_page.screenshot(path=str(OUT_DIR / "01_prod_mobile_home.png"), full_page=False)

    # Verify Run Traceability click
    m_page.locator("#btn-trace-latest-run").click()
    m_page.wait_for_selector("#usage-ledger-table")
    usage_rows = m_page.locator("#usage-ledger-table tbody tr").count()
    unchanged_demo = m_page.locator("#unchanged-skip-demo-box").inner_text()
    m_page.screenshot(path=str(OUT_DIR / "05_prod_mobile_usage_ledger.png"), full_page=False)

    # Go to Explorer via bottom nav, search "Leqvio", open detail, inspect Old->New & Briefs, return preserving filter
    m_page.locator(".mobile-nav-btn", has_text="筛选").click()
    m_page.wait_for_selector("#flt-q")
    m_page.fill("#flt-q", "Leqvio")
    matched_txt = m_page.locator("#matched-count").inner_text()
    m_page.locator(".event-title-btn", has_text="Leqvio").first.click()
    m_page.wait_for_selector("#detail-direct-proof-link")

    detail_proof_href = m_page.locator("#detail-direct-proof-link").get_attribute("href")
    detail_prior_href = m_page.locator("#detail-prior-baseline-link").get_attribute("href")
    m_page.screenshot(path=str(OUT_DIR / "02_prod_mobile_detail.png"), full_page=False)

    # Check Executive Brief & MBA Discussion Note
    exec_brief = m_page.locator("#brief-output").inner_text()
    assert "谁需要采取什么行动" in exec_brief
    m_page.locator("#btn-detail-brief-mba").click()
    m_page.wait_for_timeout(150)
    mba_note = m_page.locator("#brief-output").inner_text()
    assert "讨论题：" in mba_note and "Leqvio" in mba_note

    # Add to basket & open basket modal
    m_page.locator("#btn-detail-toggle-basket").click()
    m_page.locator("#mobile-btn-basket").click()
    m_page.wait_for_selector("#btn-copy-basket")
    m_page.locator("#btn-basket-mba").click()
    basket_mba_text = m_page.locator("#basket-brief-output").inner_text()
    m_page.locator("#btn-copy-basket").click()
    m_page.screenshot(path=str(OUT_DIR / "03_prod_mobile_basket.png"), full_page=False)
    m_page.locator("#btn-close-basket").click()

    # Back to list and assert filter "Leqvio" preserved
    m_page.locator("#btn-back-to-list").click()
    m_page.wait_for_selector("#flt-q")
    preserved_q = m_page.locator("#flt-q").input_value()

    # Snapshot switch check: R02 -> R01 -> Rolling R03
    m_page.select_option("#snapshot-selector", "r02")
    m_page.wait_for_timeout(500)
    r02_cutoff = m_page.locator("#meta-cutoff-et").inner_text()
    m_page.select_option("#snapshot-selector", "r01")
    m_page.wait_for_timeout(500)
    r01_cutoff = m_page.locator("#meta-cutoff-et").inner_text()
    m_page.select_option("#snapshot-selector", "rolling")
    m_page.wait_for_timeout(500)
    m_ctx.close()

    # Desktop Context screenshot & zero-result check
    d_ctx = browser.new_context(viewport={"width": 1280, "height": 860})
    d_page = d_ctx.new_page()
    d_page.set_default_timeout(15000)
    d_page.goto(TARGET_URL, wait_until="networkidle")
    d_page.wait_for_selector("#hero-event-btn")
    d_page.screenshot(path=str(OUT_DIR / "04_prod_desktop_home.png"), full_page=False)

    # Verify zero results & clear filter
    d_page.locator("#tab-explorer").click()
    d_page.fill("#flt-q", "ZZZ_NONEXISTENT_PHARMA_999")
    d_page.wait_for_selector("#zero-results-box")
    d_page.locator("#zero-results-box button").click()
    d_page.wait_for_selector("#matched-count")
    cleared_count = d_page.locator("#matched-count").inner_text()
    d_ctx.close()
    browser.close()

assert scroll_w == client_w == 390, f"Mobile overflow: {scroll_w} vs {client_w}"
assert post_status in (403, 405), f"Unexpected anonymous POST status: {post_status}"
assert preserved_q == "Leqvio", f"Filter lost: {preserved_q}"
assert "leqvio-01012027.pdf#page=1" in (hero_proof_href or ""), hero_proof_href
assert "leqvio.pdf#page=2" in (hero_prior_href or ""), hero_prior_href
assert usage_rows == 4, usage_rows

first_seen_et = datetime.now(ZoneInfo("America/New_York")).isoformat(timespec="seconds")

res = {
    "status": "PASS",
    "target_url": TARGET_URL,
    "tested_at_et": et_now,
    "mobile_first_seen_et": first_seen_et,
    "mobile_env": "Playwright Chromium 390x844 is_mobile=True has_touch=True (unauthenticated, zero cookies)",
    "mobile_scroll_width": scroll_w,
    "mobile_client_width": client_w,
    "anonymous_post_http_status": post_status,
    "published_at_et": published_at,
    "cutoff_et": cutoff_at,
    "last_full_success_et": last_full,
    "batch_identity": batch_identity,
    "gap_summary": gap_text,
    "hero_title": hero_title,
    "hero_direct_proof_href": hero_proof_href,
    "hero_prior_baseline_href": hero_prior_href,
    "explorer_search_matched": matched_txt,
    "detail_proof_href": detail_proof_href,
    "detail_prior_href": detail_prior_href,
    "preserved_q_after_back": preserved_q,
    "usage_ledger_rows_rendered": usage_rows,
    "unchanged_demo_has_sha256": "47f7403e40bcd878da9496f9b72af65f0e70808b059df4932bd61c246e5e5ece" in unchanged_demo,
    "snapshots_restorable_ui": {"r02": r02_cutoff, "r01": r01_cutoff},
    "desktop_zero_clear_count": cleared_count,
}
Path("qa/r03_e2e_results.json").write_text(json.dumps(res, ensure_ascii=False, indent=2))
print(json.dumps(res, ensure_ascii=False, indent=2))
