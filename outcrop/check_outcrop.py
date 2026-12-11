#!/usr/bin/env python3
"""Pre-deploy QA & compliance check for the Outcrop Silver static site."""
import glob
import json
import os
import re
import subprocess
import sys

PUBLIC_HTML = [
    f for f in sorted(glob.glob("*.html"))
    if f not in ("preview.html", "review.html")
]

errors = []

# 1. Validate news.json and all local PDFs
try:
    with open("data/news.json", "r", encoding="utf-8") as fp:
        news = json.load(fp)
    items = news.get("items", [])
    if not items:
        errors.append("data/news.json has 0 items")
    for idx, item in enumerate(items):
        pdf = item.get("pdfUrl") or item.get("link")
        if pdf and not pdf.startswith("http"):
            clean = pdf.split("?")[0].lstrip("/")
            if not os.path.exists(clean):
                errors.append(f"news.json[{idx}] missing PDF: {clean}")
except Exception as exc:
    errors.append(f"data/news.json invalid JSON: {exc}")

# 2. Validate JS syntax
for js_file in ("script.js", "../server.js"):
    res = subprocess.run(["node", "-c", js_file], capture_output=True, text=True)
    if res.returncode != 0:
        errors.append(f"JS syntax error in {js_file}: {res.stderr.strip()}")

# 3. Scan public HTML files for legacy links, old phones, NI 43-101 violations, and missing local assets
for html in PUBLIC_HTML:
    with open(html, "r", encoding="utf-8") as fp:
        content = fp.read()

    # Non-mailto outcropsilver.com links
    for m in re.finditer(r'(?:href|src|onclick)=["\']([^"\']*outcropsilver\.com[^"\']*)["\']', content, re.I):
        target = m.group(1)
        if not target.startswith("mailto:"):
            errors.append(f"{html}: legacy outcropsilver.com reference: {target}")

    # Legacy phone
    if "609-6110" in content:
        errors.append(f"{html}: contains legacy phone 609-6110")

    # NI 43-101 forbidden combined sum
    if "57.8" in content:
        errors.append(f"{html}: contains combined 57.8 Moz sum")

    # Removed directory entries
    if html in ("corporate.html", "contact.html"):
        if "Computershare" in content:
            errors.append(f"{html}: still references Computershare")
        if html == "contact.html" and "Smythe" in content:
            errors.append(f"{html}: still references Smythe")

    # Local img/poster/video src existence
    for m in re.finditer(r'(?:src|poster)=["\']([^"\']+)["\']', content):
        src = m.group(1)
        if src.startswith(("http", "data:", "mailto:", "#")):
            continue
        clean = src.split("?")[0].lstrip("/")
        if not os.path.exists(clean):
            errors.append(f"{html}: missing local asset {clean}")

# 4. Verify SEO & 404 artifacts exist
for required in ("404.html", "robots.txt", "sitemap.xml"):
    if not os.path.exists(required):
        errors.append(f"Missing required file: {required}")

if errors:
    print(f"PRE-DEPLOY CHECK FAILED ({len(errors)} issues):")
    for e in errors:
        print("  -", e)
    sys.exit(1)

print(f"PRE-DEPLOY CHECK PASSED: {len(PUBLIC_HTML)} HTML files, {len(items)} news items, JS syntax, and local assets verified.")
