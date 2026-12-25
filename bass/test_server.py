import http.client,json,threading,tempfile,unittest
from pathlib import Path
import server

class TestServer(unittest.TestCase):
    def test_api(self):
        with tempfile.TemporaryDirectory() as folder:
            server.DB=Path(folder)/'db'
            server.initialize()
            with server.HTTPServer(('127.0.0.1',0),server.Handler) as httpd:
                threading.Thread(target=httpd.serve_forever,daemon=True).start()
                host='127.0.0.1:'+str(httpd.server_port)
                def req(path='/api/bass',data=None,origin='http://'+host):
                    conn=http.client.HTTPConnection(host,timeout=5)
                    conn.request('PUT' if data else 'GET',path,json.dumps(data) if data else None,{'Origin':origin,'Content-Type':'application/json'})
                    res=conn.getresponse()
                    result=(res.status,res.read())
                    conn.close()
                    return result
                try:
                    self.assertEqual(req('/bass.html')[0],200)
                    self.assertEqual(req('/bass/server.py')[0],404)
                    self.assertEqual(json.loads(req()[1])['rev'],0)
                    self.assertEqual(req(data={'bad':1})[0],400)
                    obj={'rev':0,'state':{'version':2,'log':[]}}
                    self.assertEqual(req(data=obj,origin='https://example.org')[0],403)
                    self.assertEqual(req(data=obj)[0],200)
                    self.assertEqual(req(data=obj)[0],409)
                    self.assertEqual(json.loads(req()[1]),dict(rev=1,state=obj['state']))
                finally:
                    httpd.shutdown()
if __name__=='__main__':unittest.main()
