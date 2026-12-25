"""Optional local API. Run with python bass/server.py, Python 3.9+."""
import json
import sqlite3
import webbrowser
import sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit
from mimetypes import guess_type

ROOT = Path(__file__).resolve().parents[1]
DB = Path.home() / '.music-training-bass.sqlite3'
LIMIT = 3_000_000

def initialize():
    with sqlite3.connect(DB) as db:
        db.execute('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)')
        db.execute("INSERT OR IGNORE INTO state VALUES(1,0,'null')")

class Handler(BaseHTTPRequestHandler):
    def send(self, code, payload, mime='application/json'):
        if not isinstance(payload, bytes):
            payload = json.dumps(payload,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def valid_host(self):
        return self.headers.get('Host') == '127.0.0.1:'+str(self.server.server_port)

    def do_GET(self):
        if not self.valid_host():
            return self.send(403,{})
        path = urlsplit(self.path).path
        if path == '/api/bass':
            with sqlite3.connect(DB) as db:
                rev,data = db.execute('SELECT rev,data FROM state WHERE id=1').fetchone()
            return self.send(200,dict(rev=rev,state=json.loads(data)))
        if path == '/':
            path = '/bass.html'
        target = (ROOT / path[1:]).resolve()
        if ROOT not in target.parents or target.suffix not in ('.html','.css','.js','.json','.png','.jpg','.svg','.webp','.gp','.gp5','.gpx','.musicxml','.mxl') or not target.is_file():
            return self.send(404,{})
        mime = {'.js':'text/javascript','.css':'text/css'}.get(target.suffix) or guess_type(str(target))[0] or 'application/octet-stream'
        self.send(200,target.read_bytes(),mime+'; charset=utf-8' if mime.startswith('text/') else mime)

    def do_PUT(self):
        if (not self.valid_host() or self.path!='/api/bass' or
            self.headers.get('Origin')!='http://'+self.headers['Host'] or
            self.headers.get_content_type()!='application/json'):
            return self.send(403,{})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=LIMIT:
                return self.send(413,{})
            body=json.loads(self.rfile.read(n))
            rev,state=body['rev'],body['state']
            if type(rev)!=int or state['version']!=2 or not isinstance(state['log'],list) or 'songs' in state or 'tracks' in state:
                return self.send(400,{})
            data=json.dumps(state,allow_nan=False,ensure_ascii=False)
            with sqlite3.connect(DB) as db:
                ok=db.execute('UPDATE state SET data=?,rev=rev+1 WHERE id=1 AND rev=?',(data,rev)).rowcount
            self.send(200,dict(rev=rev+1)) if ok else self.send(409,{'error':'revision'})
        except (ValueError,TypeError,KeyError,RecursionError,OverflowError):
            self.send(400,{})

if __name__=='__main__':
    initialize()
    with HTTPServer(('127.0.0.1',8765),Handler) as server:
        url='http://127.0.0.1:8765/bass.html'
        print('Music Training · '+url+'   Ctrl+C pour arrêter',flush=True)
        if '--no-browser' not in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
