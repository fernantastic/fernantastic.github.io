#!/usr/bin/env python3
"""Regenerate the downloadable portfolio PDF using headless Chrome."""

from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from shutil import which
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread


ROOT = Path(__file__).resolve().parent


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("portfolio", choices=("portfolio", "portfolio_mercor", "portfolio_mercor_2"),
                        nargs="?", default="portfolio")
    portfolio = parser.parse_args().portfolio
    mac_chrome = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    chrome = os.environ.get("CHROME_BIN") or which("google-chrome") or which("chromium")
    if not chrome and mac_chrome.is_file():
        chrome = str(mac_chrome)
    if not chrome:
        raise SystemExit("Install Chrome or set CHROME_BIN to a Chrome executable.")

    with TemporaryDirectory() as work:
        work = Path(work)
        site = work / "site"
        handler = partial(SimpleHTTPRequestHandler, directory=site)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            base_url = f"http://127.0.0.1:{server.server_port}/"
            subprocess.run(
                ["hugo", "--baseURL", base_url, "--destination", str(site)],
                cwd=ROOT, check=True,
            )
            thread = Thread(target=server.serve_forever)
            thread.start()
            pdf = work / "portfolio.pdf"
            try:
                subprocess.run(
                    [chrome, "--headless", f"--user-data-dir={work / 'chrome'}",
                     "--no-pdf-header-footer", f"--print-to-pdf={pdf}",
                     base_url + portfolio + "/"],
                    check=True, timeout=60,
                )
            finally:
                server.shutdown()
                thread.join()

        destination = ROOT / "static" / portfolio / f"{portfolio}.pdf"
        data = pdf.read_bytes()
        if not data.startswith(b"%PDF-"):
            raise SystemExit("Chrome did not produce a PDF.")
        destination.parent.mkdir(exist_ok=True)
        destination.write_bytes(data)
        print(f"Updated {destination.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
