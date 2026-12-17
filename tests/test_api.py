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
            self.req("/image", {"prompt": "gato astronauta", "ovh": False, "kavel": False, "horde": False, "freeOnly": True}); self.fail("devia dar 502")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code, 502)
            self.assertIn("rotas gratis", e.read().decode())
    def test_extract_image(self):
        self.assertTrue(api._extract_image({"data":[{"b64_json":"x"*200}]}).startswith("data:image/png"))
    def test_references_e_learn_e_export(self):
        self.assertEqual(self.req("/references", {"url": "https://youtube.com/watch?v=x", "theme": "stickman"})[0], 201)
        self.assertEqual(self.req("/learn", {"kind": "feedback", "text": "gostei"})[0], 201)
        code, j = self.req("/export")
        self.assertEqual(len(j["references"]), 1); self.assertEqual(len(j["learnings"]), 1)
    def test_nvidia_proxy_fixo_sem_guardar_chave(self):
        seen={}
        old=api._req_json
        def fake(url,payload,headers=None,timeout=110):
            seen.update(url=url,payload=payload,headers=headers)
            return {"choices":[{"message":{"content":"OK"}}]}
        api._req_json=fake
        try:
            out=api.nvidia_chat("nvapi-teste",[{"role":"user","content":"olá"}],0,16)
        finally:
            api._req_json=old
        self.assertEqual(out["choices"][0]["message"]["content"],"OK")
        self.assertEqual(seen["url"],"https://integrate.api.nvidia.com/v1/chat/completions")
        self.assertEqual(seen["payload"]["model"],"nvidia/nemotron-3-ultra-550b-a55b")
        self.assertEqual(seen["payload"]["reasoning_effort"],"none")
    def test_nvidia_sem_chave_401(self):
        r=urllib.request.Request(self.base+"/nvidia/chat",data=json.dumps({"messages":[{"role":"user","content":"olá"}]}).encode(),headers={"Content-Type":"application/json"})
        try:
            urllib.request.urlopen(r,timeout=10); self.fail("devia dar 401")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code,401)
    def test_meta_image_teto_duro_sem_gastar(self):
        # Sem chave: 401 e nenhuma chamada externa.
        r=urllib.request.Request(self.base+"/meta-image",data=json.dumps({"prompt":"gato","spentImages":0}).encode(),headers={"Content-Type":"application/json"})
        try:
            urllib.request.urlopen(r,timeout=10); self.fail("devia dar 401")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code,401)
        # No teto: recusa antes de chamar a Meta.
        old=api._req_json; called=[]
        api._req_json=lambda *a,**k: called.append(a) or {}
        try:
            with self.assertRaises(RuntimeError):
                api.meta_image("meta-key-teste","gato",spent_images=200,cap_images=999,cap_eur_cents=999)
            self.assertEqual(called,[])
            # Sucesso simulado: n=1, modelo fixo, custo contabilizado 1 cêntimo.
            api._req_json=lambda url,payload,headers=None,timeout=110: {"data":[{"b64_json":"x"*200}]}
            out=api.meta_image("meta-key-teste","gato",spent_images=199)
            self.assertEqual(out["spentImages"],200)
            self.assertEqual(out["costEurCentsAccounted"],1)
        finally:
            api._req_json=old

    def test_cors_v239_origem_estranha_bloqueada(self):
        r=urllib.request.Request(self.base+"/health",headers={"Origin":"https://site-mau.example"})
        try:
            urllib.request.urlopen(r,timeout=10); self.fail("devia dar 403")
        except urllib.error.HTTPError as e:
            self.assertEqual(e.code,403)
            self.assertNotEqual(e.headers.get("Access-Control-Allow-Origin"),"*")
        r=urllib.request.Request(self.base+"/health",headers={"Origin":"https://joao12gabrel.github.io"})
        with urllib.request.urlopen(r,timeout=10) as resp:
            self.assertEqual(resp.headers.get("Access-Control-Allow-Origin"),"https://joao12gabrel.github.io")
            self.assertEqual(resp.headers.get("X-Content-Type-Options"),"nosniff")
    def test_token_pessoa_mascarado_revogavel_v242(self):
        old=api.ADMIN_TOKEN; api.ADMIN_TOKEN="admin-teste-v242"
        def req(path,data=None,headers=None):
            r=urllib.request.Request(self.base+path,data=json.dumps(data).encode() if data is not None else None,headers={"Content-Type":"application/json",**(headers or {})})
            with urllib.request.urlopen(r,timeout=10) as resp: return resp.status,json.loads(resp.read())
        try:
            code,j=req("/tokens",{"label":"Pessoa Teste","scopes":["search"],"days":1},{"X-Space-Admin-Token":"admin-teste-v242"})
            self.assertEqual(code,201); raw=j["token"]; self.assertTrue(raw.startswith("smp_")); self.assertNotIn(raw[10:20],j["masked"])
            store=api.load_store(); rec=[x for x in store["person_tokens"] if x["id"]==j["id"]][0]
            self.assertNotIn(raw,json.dumps(rec)); self.assertEqual(rec["sha256"],api._token_hash(raw))
            self.assertEqual(req("/search?q=lisboa",headers={"X-Space-Token":raw})[0],200)
            try:
                req("/chat",{"message":"ola"},{"X-Space-Token":raw}); self.fail("sem escopo chat devia 401")
            except urllib.error.HTTPError as e: self.assertEqual(e.code,401)
            self.assertEqual(req("/tokens/revoke",{"id":j["id"]},{"X-Space-Admin-Token":"admin-teste-v242"})[0],200)
            try:
                req("/search?q=lisboa",headers={"X-Space-Token":raw}); self.fail("revogado devia 401")
            except urllib.error.HTTPError as e: self.assertEqual(e.code,401)
        finally: api.ADMIN_TOKEN=old
    def test_chat_vazio_400(self):
        try: self.req("/chat", {"message": ""}); self.fail("devia dar 400")
        except urllib.error.HTTPError as e: self.assertEqual(e.code, 400)

if __name__ == "__main__": unittest.main()


class TestVideoInbox(unittest.TestCase):
    """v372 recetor: sem token no servidor recusa; com token recebe,
    lista, descarrega e apaga; lixo não-vídeo é recusado."""
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), api.Handler)
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
    @classmethod
    def tearDownClass(cls): cls.srv.shutdown()
    def call(self, path, data=None, token=None, ctype="application/json"):
        h = {"Content-Type": ctype}
        if token: h["X-Space-Token"] = token
        r = urllib.request.Request(self.base + path, data=data, headers=h,
                                   method="POST" if data is not None else "GET")
        try:
            with urllib.request.urlopen(r, timeout=10) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()
    def test_recetor_com_token(self):
        mp4 = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 2000
        old, old_admin, old_persons = api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens
        try:
            api.TOKEN = ""; api.ADMIN_TOKEN = ""; api._all_person_tokens = lambda store=None: []
            code, _ = self.call("/video/inbox", mp4, ctype="video/mp4")
            self.assertEqual(code, 503)  # caixa fechada sem token
            api.TOKEN = "token-teste-v372"
            code, _ = self.call("/video/inbox", mp4, token="errado", ctype="video/mp4")
            self.assertEqual(code, 401)
            code, _ = self.call("/video/inbox", b"lixo" * 500, token="token-teste-v372", ctype="video/mp4")
            self.assertEqual(code, 415)
            code, body = self.call("/video/inbox?requestId=vid_1&title=gato", mp4,
                                   token="token-teste-v372", ctype="video/mp4")
            self.assertEqual(code, 201)
            vid = json.loads(body)["clip"]["id"]
            code, body = self.call("/video/inbox", token="token-teste-v372")
            self.assertEqual(code, 200)
            self.assertTrue(any(c["id"] == vid for c in json.loads(body)["clips"]))
            code, body = self.call(f"/video/inbox/{vid}", token="token-teste-v372")
            self.assertEqual(code, 200); self.assertEqual(body, mp4)
            code, _ = self.call("/video/inbox/delete", json.dumps({"id": vid}).encode(), token="token-teste-v372")
            self.assertEqual(code, 200)
            code, _ = self.call(f"/video/inbox/{vid}", token="token-teste-v372")
            self.assertEqual(code, 404)
        finally:
            api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens = old, old_admin, old_persons
    def test_recetor_imagem_sd_v385(self):
        png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 2000
        old, old_admin, old_persons = api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens
        try:
            api.TOKEN = ""; api.ADMIN_TOKEN = ""; api._all_person_tokens = lambda store=None: []
            code, _ = self.call("/image/inbox", png, ctype="image/png")
            self.assertEqual(code, 503)
            api.TOKEN = "token-teste-v385"
            code, _ = self.call("/image/inbox", b"lixo" * 500, token="token-teste-v385", ctype="image/png")
            self.assertEqual(code, 415)
            code, body = self.call("/image/inbox?requestId=img_1&title=gato&format=retrato&seed=42", png,
                token="token-teste-v385", ctype="image/png")
            self.assertEqual(code, 201)
            iid = json.loads(body)["image"]["id"]
            code, body = self.call("/image/inbox", token="token-teste-v385")
            self.assertEqual(code, 200)
            self.assertTrue(any(c["id"] == iid and c["seed"] == "42" for c in json.loads(body)["images"]))
            code, body = self.call(f"/image/inbox/{iid}", token="token-teste-v385")
            self.assertEqual(code, 200); self.assertEqual(body, png)
            code, _ = self.call("/image/inbox/delete", json.dumps({"id": iid}).encode(), token="token-teste-v385")
            self.assertEqual(code, 200)
        finally:
            api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens = old, old_admin, old_persons

    def test_fila_kaggle_v417(self):
        png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 2000
        old, old_admin, old_persons = api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens
        try:
            api.TOKEN = "token-teste-v417"; api.ADMIN_TOKEN = ""; api._all_person_tokens = lambda store=None: []
            code, _ = self.call("/image/requests", json.dumps({"prompt": "gato"}).encode())
            self.assertEqual(code, 401)
            code, body = self.call("/image/requests", json.dumps({"prompt": "a cute cat", "seed": 7}).encode(), token="token-teste-v417")
            self.assertEqual(code, 201)
            rid = json.loads(body)["request"]["id"]
            code, body = self.call("/image/requests", json.dumps({"prompt": "a cute cat", "seed": 7}).encode(), token="token-teste-v417")
            self.assertEqual(code, 200); self.assertTrue(json.loads(body)["duplicado"])
            code, body = self.call("/image/requests", token="token-teste-v417")
            self.assertTrue(any(r["id"] == rid for r in json.loads(body)["requests"]))
            code, _ = self.call(f"/image/inbox?requestId={rid}&title=gato", png, token="token-teste-v417", ctype="image/png")
            self.assertEqual(code, 201)
            code, body = self.call("/image/requests", token="token-teste-v417")
            self.assertFalse(any(r["id"] == rid for r in json.loads(body)["requests"]))
        finally:
            api.TOKEN, api.ADMIN_TOKEN, api._all_person_tokens = old, old_admin, old_persons
