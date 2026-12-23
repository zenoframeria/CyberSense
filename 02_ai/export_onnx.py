"""Convert the v2 model to ONNX and make a smaller INT8 copy.

The original model in cybersense_model_v2/ is only read, never changed.
Output: cybersense_model_onnx/
    model.onnx        full-size ONNX (float32), same numbers as PyTorch
    model_int8.onnx   quantized copy (INT8), about 4x smaller
    tokenizer files   copied so the folder works on its own

Run: venv/Scripts/python 02_ai/export_onnx.py
"""
import logging
import os
import shutil

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModelForSequenceClassification

logging.basicConfig(level=logging.INFO, format="%(message)s")

BASE_DIR = os.path.dirname(__file__)
SOURCE_DIR = os.path.join(BASE_DIR, "cybersense_model_v2")
OUTPUT_DIR = os.path.join(BASE_DIR, "cybersense_model_onnx")
FP32_PATH = os.path.join(OUTPUT_DIR, "model.onnx")
INT8_PATH = os.path.join(OUTPUT_DIR, "model_int8.onnx")
TOKENIZER_FILES = ["tokenizer.json", "tokenizer_config.json", "config.json"]


def size_mb(path):
    return os.path.getsize(path) / (1024 * 1024)


os.makedirs(OUTPUT_DIR, exist_ok=True)

model = AutoModelForSequenceClassification.from_pretrained(SOURCE_DIR)
model.eval()

# A dummy input only shows the exporter the shapes; batch size and length can change at run time.
dummy_ids = torch.ones(1, 16, dtype=torch.long)
dummy_mask = torch.ones(1, 16, dtype=torch.long)

logging.info("Exporting to ONNX...")
torch.onnx.export(
    model,
    (dummy_ids, dummy_mask),
    FP32_PATH,
    input_names=["input_ids", "attention_mask"],
    output_names=["logits"],
    dynamic_axes={
        "input_ids": {0: "batch", 1: "sequence"},
        "attention_mask": {0: "batch", 1: "sequence"},
        "logits": {0: "batch"},
    },
    opset_version=17,
    dynamo=False,
)

logging.info("Quantizing to INT8...")
quantize_dynamic(FP32_PATH, INT8_PATH, weight_type=QuantType.QInt8)

for name in TOKENIZER_FILES:
    shutil.copy(os.path.join(SOURCE_DIR, name), OUTPUT_DIR)

logging.info("Original (PyTorch): %.1f MB", size_mb(os.path.join(SOURCE_DIR, "model.safetensors")))
logging.info("ONNX float32:       %.1f MB", size_mb(FP32_PATH))
logging.info("ONNX INT8:          %.1f MB", size_mb(INT8_PATH))
