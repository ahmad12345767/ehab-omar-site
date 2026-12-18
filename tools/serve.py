"""Serves the site on this computer the way it will sit on ehabomar.co.il, so every exam opens page by page:
the exam viewer may only read PDFs from its own site, and this passes /uploads/uploads/<name>.pdf through to
the institute's site (keeping a copy in _source/pdfcache/, so each file is fetched once).

    python3 tools/serve.py          then open  http://localhost:8790
    python3 tools/serve.py 8080     on another port
"""
import http.server, os, re, sys, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.path.join(ROOT, '_source', 'pdfcache')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8790


class Site(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def do_GET(self):
        m = re.match(r'^/uploads/uploads/([0-9a-f]{32})\.pdf$', self.path)
        if not m:
            return super().do_GET()
        path = os.path.join(CACHE, m[1] + '.pdf')
        try:
            if not os.path.exists(path):
                req = urllib.request.Request('https://ehabomar.co.il' + self.path, headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                os.makedirs(CACHE, exist_ok=True)
                open(path, 'wb').write(data)
            data = open(path, 'rb').read()
        except Exception as e:
            return self.send_error(502, str(e))
        self.send_response(200)
        self.send_header('Content-Type', 'application/pdf')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


print(f'The site is at http://localhost:{PORT}  (Ctrl+C to stop)', flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Site).serve_forever()
