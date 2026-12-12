"""Testes: python -m unittest discover -s tests -v"""
import os
import sys
import tempfile
import unittest
from pathlib import Path

os.environ["SPACE_MEMORY_DB"] = str(Path(tempfile.mkdtemp()) / "test.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import app  # noqa: E402


class TestSpaceMemory(unittest.TestCase):
    def test_tokenize_remove_acentos_e_stopwords(self):
        self.assertEqual(app.tokenize("A memória do robô"), ["memoria", "robo"])

    def test_classify(self):
        self.assertEqual(app.classify("roteiro stickman para youtube"), "conteudo")
        self.assertEqual(app.classify("erro no servidor python"), "codigo")
        self.assertEqual(app.classify("treinar modelo no kaggle"), "treino_ia")

    def test_image_prompt(self):
        p = app.image_prompt("stickman na lua")
        self.assertIn("9:16", p["prompt_pt"])
        self.assertIn("no text", p["prompt_en"])

    def test_memoria_e_comando(self):
        con = app.db()
        app.seed_if_empty(con)
        self.assertGreater(len(app.all_items(con)), 5)
        reply = app.command(con, "lembra: gosto de vídeos de espaço")
        self.assertIn("Guardado", reply)
        found = app.relevant(con, "vídeos de espaço")
        self.assertTrue(any("espaço" in it["body"] for it in found))

    def test_resposta_local(self):
        reply = app.local_reply("ideia de vídeo stickman", [])
        self.assertIn("Gancho", reply)


if __name__ == "__main__":
    unittest.main()
