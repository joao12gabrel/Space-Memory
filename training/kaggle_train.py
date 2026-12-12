"""Treino gratuito do Space Memory no Kaggle.

Como usar no Kaggle:
1. New Notebook > File > Import Notebook (training/space_memory_kaggle.ipynb)
   ou cola este ficheiro numa celula e corre.
2. Opcional: Add Data com a exportacao space-memory-export.json da app.
3. Run All. Resultados em /kaggle/working/outputs/ (ou ./outputs local).

O que treina (leve, CPU chega, GPU nao e obrigatoria):
- Classificador de intencao (conteudo/imagem/codigo/estudo/tarefas/treino_ia/geral)
- Dataset JSONL limpo, pronto para fine-tuning LoRA futuro de modelo pequeno
- Metricas honestas com divisao treino/teste

Privacidade: usa so dados teus ou publicos com licenca compativel.
Nunca treines com dados pessoais de terceiros sem consentimento.
"""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

SYNTHETIC = [
    ("faz um roteiro para um video stickman", "conteudo"),
    ("ideia para um shorts do youtube", "conteudo"),
    ("titulo e thumbnail para o tiktok", "conteudo"),
    ("cria um prompt de imagem de um planeta", "imagem"),
    ("desenha um robo no espaco", "imagem"),
    ("ilustracao vertical para capa", "imagem"),
    ("corrige este erro de python", "codigo"),
    ("como publico o site no github", "codigo"),
    ("o servidor nao arranca", "codigo"),
    ("explica-me a fotossintese para a escola", "estudo"),
    ("faz um resumo desta aula", "estudo"),
    ("ajuda-me a estudar matematica", "estudo"),
    ("organiza as minhas tarefas de hoje", "tarefas"),
    ("lembra-me de regar as plantas", "tarefas"),
    ("faz um plano para a semana", "tarefas"),
    ("como treino um modelo no kaggle", "treino_ia"),
    ("prepara um dataset para fine-tuning lora", "treino_ia"),
    ("avalia o modelo com metricas", "treino_ia"),
    ("ola, tudo bem", "geral"),
    ("o que sabes fazer", "geral"),
    ("conta-me uma curiosidade", "geral"),
]

KEYWORDS = {
    "conteudo": ["video", "youtube", "tiktok", "stickman", "roteiro", "thumbnail", "shorts"],
    "imagem": ["imagem", "desenha", "foto", "ilustracao"],
    "codigo": ["codigo", "python", "github", "bug", "erro", "servidor", "site"],
    "estudo": ["estuda", "explica", "escola", "aula", "resumo"],
    "tarefas": ["tarefa", "agenda", "plano", "organiza"],
    "treino_ia": ["kaggle", "treina", "dataset", "modelo", "lora"],
}


def label(text: str) -> str:
    t = text.lower()
    best, score = "geral", 0
    for name, words in KEYWORDS.items():
        hits = sum(1 for w in words if w in t)
        if hits > score:
            best, score = name, hits
    return best


def load_export() -> list[tuple[str, str]]:
    candidates = [Path(p) for p in sys.argv[1:]]
    candidates += list(Path("/kaggle/input").rglob("*export*.json")) if Path("/kaggle/input").exists() else []
    candidates += [Path("space-memory-export.json")]
    rows = []
    for path in candidates:
        if not path.exists():
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        for m in data.get("messages", []):
            if m.get("role") == "user" and m.get("body"):
                rows.append((m["body"], m.get("intent") or label(m["body"])))
        for it in data.get("items", []):
            text = (it.get("title", "") + " " + it.get("body", "")).strip()
            if text:
                rows.append((text, label(text)))
        print(f"Exportacao lida: {path} ({len(rows)} exemplos)")
        break
    return rows


def main() -> None:
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.linear_model import LogisticRegression
        from sklearn.metrics import accuracy_score, classification_report
        from sklearn.model_selection import train_test_split
        from sklearn.pipeline import Pipeline
    except ImportError:
        print("Instala: pip install scikit-learn  (no Kaggle ja vem instalado)")
        raise SystemExit(1)
    data = SYNTHETIC * 4 + load_export()  # sintetico reforca classes raras no inicio
    texts = [t for t, _ in data]
    labels = [y for _, y in data]
    print("Exemplos:", len(data), dict(Counter(labels)))
    x_train, x_test, y_train, y_test = train_test_split(texts, labels, test_size=0.25, random_state=42, stratify=labels)
    model = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])
    model.fit(x_train, y_train)
    pred = model.predict(x_test)
    acc = accuracy_score(y_test, pred)
    print(f"Accuracy (teste): {acc:.3f}")
    print(classification_report(y_test, pred, zero_division=0))
    out = Path("/kaggle/working/outputs") if Path("/kaggle/working").exists() else Path("outputs")
    out.mkdir(parents=True, exist_ok=True)
    import pickle
    with open(out / "intent_model.pkl", "wb") as f:
        pickle.dump(model, f)
    (out / "metrics.json").write_text(json.dumps({"accuracy": acc, "examples": len(data), "classes": dict(Counter(labels))}, indent=2), encoding="utf-8")
    with open(out / "dataset_lora.jsonl", "w", encoding="utf-8") as f:
        for text, y in data:
            f.write(json.dumps({"instruction": text, "intent": y, "output": ""}, ensure_ascii=False) + "\n")
    for probe in ["roteiro stickman para shorts", "erro no servidor python", "treinar no kaggle"]:
        print(probe, "->", model.predict([probe])[0])
    print("Guardado em", out)
    print("Proximo passo opcional: fine-tuning LoRA de modelo pequeno com dataset_lora.jsonl, sempre com dados proprios/consentidos e avaliacao antes de usar.")


if __name__ == "__main__":
    main()
