"""Check that the ONNX models give the same answers as the original v2 model.

Uses the same 105 test messages as train.py (split == "test"), one message at a time,
like the app does. Saves results to results_v2/onnx_compare.json.

Run after export_onnx.py: venv/Scripts/python 02_ai/compare_onnx.py
"""
import json
import logging
import os
import time

import numpy as np
import onnxruntime as ort
import pandas as pd
import torch
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, fbeta_score, precision_score, recall_score
from tokenizers import Tokenizer
from transformers import AutoModelForSequenceClassification, AutoTokenizer

logging.basicConfig(level=logging.INFO, format="%(message)s")

BASE_DIR = os.path.dirname(__file__)
DATASET_PATH = os.path.join(BASE_DIR, "Thai_sms_dataset_final_700_(last_version-CSV).csv")
V2_DIR = os.path.join(BASE_DIR, "cybersense_model_v2")
ONNX_DIR = os.path.join(BASE_DIR, "cybersense_model_onnx")
RESULTS_PATH = os.path.join(BASE_DIR, "results_v2", "onnx_compare.json")
MAX_LENGTH = 128

df = pd.read_csv(DATASET_PATH)
test = df[df["split"] == "test"]
texts = ("Sender: " + test["Sender"] + " | " + test["Text"]).tolist()
labels = test["Label"].tolist()
rows = (test.index + 1).tolist()  # message number counted from 1 (first row under the header = 1)
logging.info("Test messages: %d", len(texts))

# Original tokenizer (transformers) vs light tokenizer (tokenizers only, what the server will use)
hf_tok = AutoTokenizer.from_pretrained(V2_DIR)
light_tok = Tokenizer.from_file(os.path.join(ONNX_DIR, "tokenizer.json"))
light_tok.enable_truncation(MAX_LENGTH)
light_tok.no_padding()

token_mismatch = 0
for t in texts:
    a = hf_tok(t, truncation=True, max_length=MAX_LENGTH)["input_ids"]
    b = light_tok.encode(t).ids
    if a != b:
        token_mismatch += 1
logging.info("Messages where the light tokenizer differs: %d", token_mismatch)

torch_model = AutoModelForSequenceClassification.from_pretrained(V2_DIR)
torch_model.eval()


def scam_prob_torch(text):
    enc = hf_tok(text, return_tensors="pt", truncation=True, max_length=MAX_LENGTH)
    with torch.no_grad():
        logits = torch_model(**enc).logits
    return torch.softmax(logits, dim=1)[0][1].item()


def make_onnx_fn(path):
    session = ort.InferenceSession(path, providers=["CPUExecutionProvider"])

    def scam_prob(text):
        ids = light_tok.encode(text).ids
        feeds = {
            "input_ids": np.array([ids], dtype=np.int64),
            "attention_mask": np.ones((1, len(ids)), dtype=np.int64),
        }
        logits = session.run(["logits"], feeds)[0][0]
        e = np.exp(logits - logits.max())
        return float(e[1] / e.sum())

    return scam_prob


models = {
    "v2_pytorch": scam_prob_torch,
    "onnx_fp32": make_onnx_fn(os.path.join(ONNX_DIR, "model.onnx")),
    "onnx_int8": make_onnx_fn(os.path.join(ONNX_DIR, "model_int8.onnx")),
}

probs = {}
summary = {}
for name, fn in models.items():
    start = time.perf_counter()
    p = [fn(t) for t in texts]
    ms_per_msg = (time.perf_counter() - start) * 1000 / len(texts)
    preds = [int(x >= 0.5) for x in p]
    tn, fp, fn_, tp = confusion_matrix(labels, preds, labels=[0, 1]).ravel()
    probs[name] = p
    summary[name] = {
        "accuracy": round(accuracy_score(labels, preds), 4),
        "precision": round(precision_score(labels, preds), 4),
        "recall": round(recall_score(labels, preds), 4),
        "f1": round(f1_score(labels, preds), 4),
        "f2": round(fbeta_score(labels, preds, beta=2), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn_), "tp": int(tp)},
        "correct": int(tn + tp),
        "wrong_rows": [r for r, y, pr in zip(rows, labels, preds) if y != pr],
        "ms_per_message": round(ms_per_msg, 1),
    }

def app_label(prob):
    # Same cutoffs as sms_analyzer.py (score = int(prob * 100))
    score = int(prob * 100)
    return "SCAM" if score >= 80 else "SUSPICIOUS" if score >= 45 else "LEGIT"


base = np.array(probs["v2_pytorch"]) * 100
for name in ["onnx_fp32", "onnx_int8"]:
    summary[name]["big_score_changes"] = [
        {"row": r, "v2_score": int(a * 100), "new_score": int(b * 100), "v2_label": app_label(a), "new_label": app_label(b)}
        for r, a, b in zip(rows, probs["v2_pytorch"], probs[name])
        if abs(a - b) * 100 > 5
    ]
    summary[name]["app_label_changes"] = sum(app_label(a) != app_label(b) for a, b in zip(probs["v2_pytorch"], probs[name]))
    diff = np.abs(np.array(probs[name]) * 100 - base)
    summary[name]["score_diff_vs_v2"] = {
        "max": round(float(diff.max()), 2),
        "mean": round(float(diff.mean()), 2),
        "messages_over_5_points": int((diff > 5).sum()),
    }
    summary[name]["verdict_changes_vs_v2"] = int(
        sum((a >= 0.5) != (b >= 0.5) for a, b in zip(probs["v2_pytorch"], probs[name]))
    )

result = {"test_size": len(texts), "tokenizer_mismatches": token_mismatch, "models": summary}
os.makedirs(os.path.dirname(RESULTS_PATH), exist_ok=True)
with open(RESULTS_PATH, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2)

logging.info(json.dumps(result, indent=2))
