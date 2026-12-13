#!/usr/bin/env python3
"""Local preview that answers addresses the way GitHub Pages does.

The pages link to each other without ".html" (`technology`, not `technology.html`).
GitHub Pages serves `technology.html` for `/technology`; Python's plain http.server
does not, so this adds that one rule. Standard library only.

    python3 tools/serve.py [port]      # default 8000
"""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        found = super().translate_path(path)
        if not os.path.exists(found) and os.path.isfile(found + ".html"):
            return found + ".html"
        return found


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=ROOT))
    print(f"http://localhost:{port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
