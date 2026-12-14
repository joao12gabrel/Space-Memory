"""Space Memory — preparação e LoRA de imagem no Kaggle.

Entrada: space_memory_imagens.jsonl exportado pela app (galeria + feedback).
Saída: /kaggle/working/space-memory-images/{images,train.jsonl,validation.jsonl,
rejected_preferences.jsonl,metrics.json} e, só com RUN_LORA=1, LoRA SDXL.

Regras:
- feedback "nok" nunca entra como exemplo positivo; fica em preferências negativas.
- aprovadas/fixadas repetem x2 no metadata do treino.
- dedupe por SHA-256; split validação determinístico.
- RUN_LORA desligado por defeito para não gastar GPU sem dados suficientes.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import random
import subprocess
import sys
from pathlib import Path


def find_manifest() -> Path:
    candidates = [Path(p) for p in sys.argv[1:]]
    if Path("/kaggle/input").exists():
        candidates += list(Path("/kaggle/input").rglob("space_memory_imagens.jsonl"))
    candidates.append(Path("space_memory_imagens.jsonl"))
    for path in candidates:
        if path.exists():
            return path
    raise SystemExit("space_memory_imagens.jsonl não encontrado. Add Data com o pacote exportado da app.")


def prepare() -> tuple[Path, dict]:
    manifest = find_manifest()
    rows = [json.loads(line) for line in manifest.read_text(encoding="utf-8").splitlines() if line.strip()]
    out = Path("/kaggle/working/space-memory-images") if Path("/kaggle/working").exists() else Path("space-memory-images")
    images = out / "images"
    images.mkdir(parents=True, exist_ok=True)

    seen: set[str] = set()
    kept: list[dict] = []
    rejected: list[dict] = []
    skipped_remote = 0
    for row in rows:
        if row.get("feedback") == "nok":
            rejected.append(row)
            continue
        data = row.get("image_data_url")
        if not data or "," not in data:
            skipped_remote += 1
            continue
        raw = base64.b64decode(data.split(",", 1)[1])
        digest = hashlib.sha256(raw).hexdigest()
        if digest in seen:
            continue
        seen.add(digest)
        name = Path(row.get("file_name") or f"{row.get('id','image')}.png").name
        (images / name).write_bytes(raw)
        caption = str(row.get("caption") or row.get("prompt") or "").strip()
        (images / f"{Path(name).stem}.txt").write_text(caption, encoding="utf-8")
        kept.append({**row, "file_name": f"images/{name}", "sha256": digest, "caption": caption})

    random.Random(42).shuffle(kept)
    n_val = max(1, int(len(kept) * 0.12)) if len(kept) > 8 else 0
    validation, train = kept[:n_val], kept[n_val:]

    def write_jsonl(path: Path, items: list[dict]) -> None:
        path.write_text("\n".join(json.dumps(x, ensure_ascii=False) for x in items), encoding="utf-8")

    write_jsonl(out / "train.jsonl", train)
    write_jsonl(out / "validation.jsonl", validation)
    write_jsonl(out / "rejected_preferences.jsonl", rejected)
    metadata = []
    for row in train:
        repeats = 2 if row.get("feedback") == "ok" or row.get("pinned") else 1
        for _ in range(repeats):
            metadata.append({"file_name": Path(row["file_name"]).name, "text": row["caption"]})
    write_jsonl(images / "metadata.jsonl", metadata)

    metrics = {
        "total_exported": len(rows),
        "kept_positive": len(kept),
        "train": len(train),
        "validation": len(validation),
        "approved_or_pinned": sum(1 for r in kept if r.get("feedback") == "ok" or r.get("pinned")),
        "rejected_negative_only": len(rejected),
        "skipped_remote_without_pixels": skipped_remote,
        "metadata_rows_with_approved_repeat": len(metadata),
    }
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))
    return out, metrics


def run_lora(out: Path, metrics: dict) -> None:
    if metrics["train"] < 20:
        raise SystemExit("LoRA bloqueado: menos de 20 imagens positivas de treino. Junta mais feedback/imagens primeiro.")
    work = out.parent
    repo = work / "diffusers"
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "diffusers==0.35.2", "transformers", "accelerate", "peft", "datasets", "bitsandbytes"])
    if not repo.exists():
        subprocess.check_call(["git", "clone", "--depth", "1", "--branch", "v0.35.2", "https://github.com/huggingface/diffusers.git", str(repo)])
    script = repo / "examples/text_to_image/train_text_to_image_lora_sdxl.py"
    cmd = [
        "accelerate", "launch", str(script),
        "--pretrained_model_name_or_path=stabilityai/stable-diffusion-xl-base-1.0",
        f"--train_data_dir={out / 'images'}",
        "--caption_column=text",
        "--resolution=768",
        "--center_crop",
        "--random_flip",
        "--train_batch_size=1",
        "--gradient_accumulation_steps=4",
        "--gradient_checkpointing",
        "--mixed_precision=fp16",
        "--learning_rate=1e-4",
        "--lr_scheduler=cosine",
        "--lr_warmup_steps=20",
        "--rank=16",
        "--num_train_epochs=8",
        "--checkpointing_steps=250",
        "--seed=42",
        f"--output_dir={out / 'sdxl-lora'}",
        "--report_to=tensorboard",
    ]
    print("A iniciar LoRA SDXL:", " ".join(cmd))
    subprocess.check_call(cmd)


if __name__ == "__main__":
    prepared, stats = prepare()
    if os.environ.get("RUN_LORA") == "1":
        run_lora(prepared, stats)
    else:
        print("Preparação concluída. RUN_LORA!=1: nenhum treino GPU iniciado.")
