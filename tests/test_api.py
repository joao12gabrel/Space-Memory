"""Testes da API: python -m unittest discover -s tests -v"""
import json, os, sys, tempfile, threading, unittest, urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path
os.environ["API_STORE"] = str(Path(tempfile.mkdtemp()) / "api.json")
import importlib.util
_spec = importlib.util.spec_from_file_location("sm_api", Path(__file__).resolve().parent.parent / "api" / "app.py")
api = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(api)

class TestApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), api.Handler)
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
    @classmethod
    def tearDownClass(cls): cls.srv.shutdown()
    def req(self, path, data=None):
        r = urllib.request.Request(self.base + path,
            data=json.dumps(data).encode() if data is not None else None,
            headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(r, timeout=10) as resp:
            return resp.status, json.loads(resp.read())
    def test_health(self):
        code, j = self.req("/health"); self.assertEqual(code, 200); self.assertTrue(j["ok"])
    def test_image_url(self):
        # sem chaves Cloudflare/HF: erro honesto 502, nunca sucesso falso
        try:
            self.req("/image", {"prompt": "gato astronauta", "ovh": False}); self.fail("devia dar 502")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code, 502)
            self.assertIn("sem chaves", e.read().decode())
    def test_extract_image(self):
        self.assertTrue(api._extract_image({"data":[{"b64_json":"x"*200}]}).startswith("data:image/png"))
    def test_references_e_learn_e_export(self):
        self.assertEqual(self.req("/references", {"url": "https://youtube.com/watch?v=x", "theme": "stickman"})[0], 201)
        self.assertEqual(self.req("/learn", {"kind": "feedback", "text": "gostei"})[0], 201)
        code, j = self.req("/export")
        self.assertEqual(len(j["references"]), 1); self.assertEqual(len(j["learnings"]), 1)
    def test_chat_vazio_400(self):
        try: self.req("/chat", {"message": ""}); self.fail("devia dar 400")
        except urllib.error.HTTPError as e: self.assertEqual(e.code, 400)

if __name__ == "__main__": unittest.main()
