"""Tiny static server for the dashboard: python3 serve.py [port]

Threaded on purpose: the workbench loads ~36 scripts plus a 1.7 MB screener
index, and a single-threaded handler serves them one at a time — behind that
queue the browser times out on the tail and the page renders half-built
(untranslated labels, empty tables). One thread per connection fixes it.
"""
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "site"))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128   # the default of 5 resets connections in that burst
    allow_reuse_address = True


with Server(("127.0.0.1", PORT), Handler) as httpd:
    print(f"SignalRegime -> http://127.0.0.1:{PORT}/")
    httpd.serve_forever()
