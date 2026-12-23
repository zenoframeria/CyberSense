import threading
import logging
import os

# On Vercel only /tmp can be written to (Vercel sets VERCEL=1). Point all Hugging Face
# caches there, including the separate "xet" download cache. Must run before huggingface_hub is imported.
if os.environ.get("VERCEL"):
    os.environ.setdefault("HF_HOME", "/tmp/hf_home")
    os.environ.setdefault("HF_XET_CACHE", "/tmp/hf_home/xet")

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

from xai import detect_signals, highlight_text

# The server runs the small INT8 ONNX copy of the v2 model (made by export_onnx.py).
# It gives the same 102/105 test result as the PyTorch model (see results_v2/onnx_compare.json)
# and needs no PyTorch, so the server stays small. Training still uses PyTorch (train.py).
LOCAL_MODEL_DIR = os.path.join(os.path.dirname(__file__), "cybersense_model_onnx")
MODEL_FILE = "model_int8.onnx"
TOKENIZER_FILE = "tokenizer.json"
# No local model (e.g. cloned from GitHub or running on a server) → download from Hugging Face Hub
HF_MODEL_REPO = os.environ.get("CYBERSENSE_MODEL_REPO", "FRAMERIA/cybersense-wangchanberta")
HF_ONNX_FOLDER = "onnx"
MAX_LENGTH = 128

# Risk score thresholds
RISK_THRESHOLD_SCAM = 80
RISK_THRESHOLD_SUSPICIOUS = 45

# Fallback risk scores for rule-based layer (bypasses model for OOD cases)
RISK_SCORE_UNKNOWN_WITH_LINK = 80
RISK_SCORE_UNKNOWN_WITH_FINANCIAL = 55
RISK_SCORE_UNKNOWN_SAFE = 15
RISK_SCORE_UNKNOWN_MIN = 45

_tokenizer = None
_session = None
_model_lock = threading.Lock()


def _model_files():
    local_model = os.path.join(LOCAL_MODEL_DIR, MODEL_FILE)
    local_tokenizer = os.path.join(LOCAL_MODEL_DIR, TOKENIZER_FILE)
    if os.path.isfile(local_model) and os.path.isfile(local_tokenizer):
        return local_model, local_tokenizer

    from huggingface_hub import hf_hub_download
    logging.info("No local model, downloading from %s...", HF_MODEL_REPO)
    model_path = hf_hub_download(HF_MODEL_REPO, f"{HF_ONNX_FOLDER}/{MODEL_FILE}")
    tokenizer_path = hf_hub_download(HF_MODEL_REPO, f"{HF_ONNX_FOLDER}/{TOKENIZER_FILE}")
    return model_path, tokenizer_path


def _load_model():
    global _tokenizer, _session
    if _tokenizer is None:
        with _model_lock:
            if _tokenizer is None:  # double-checked: re-verify inside lock
                logging.info("Loading model...")
                model_path, tokenizer_path = _model_files()
                tokenizer = Tokenizer.from_file(tokenizer_path)
                tokenizer.enable_truncation(MAX_LENGTH)
                tokenizer.no_padding()
                _session = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
                _tokenizer = tokenizer  # set last: other threads only skip the lock once both are ready
                logging.info("Model ready!")


def predict(text, sender=""):
    _load_model() # ห้ามลบเด็ดขาด!

    if not sender or sender.lower() in ["unknown", "unknow", "null", "ทั่วไป"]:
        current_sender = "SMS" # ใช้คำว่า "SMS" แทนเพื่อลด Bias ของโมเดล
    else:
        current_sender = sender

    input_text = f"Sender: {current_sender} | {text}"

    assert _tokenizer is not None and _session is not None
    ids = _tokenizer.encode(input_text).ids
    feeds = {
        "input_ids": np.array([ids], dtype=np.int64),
        "attention_mask": np.ones((1, len(ids)), dtype=np.int64),
    }
    logits = np.asarray(_session.run(["logits"], feeds)[0])[0]

    # softmax → chance that the message is a scam
    e = np.exp(logits - logits.max())
    return int(e[1] / e.sum() * 100)


# High-risk keywords สำหรับเลเยอร์ Rule-based (ดักหน้าโมเดล)
# แยกเป็นหมวด: การเงิน + ลิงก์ + บัญชี
FINANCIAL_RISK_KEYWORDS = [
    "โอนเงิน", "โอนตัง", "โอนตังค์", "โอนเข้า", "ขอตัง", "ขอตังค์",
    "ขอยืม", "ยืมเงิน", "โอนด่วน", "โอนให้หน่อย", "ช่วยโอน",
    "เลขบัญชี", "เลขที่บัญชี", "บัญชีธนาคาร", "พร้อมเพย์", "promptpay",
    "เบอร์พร้อมเพย์", "สแกนจ่าย", "qr", "กดรับเงิน", "รับโอน"
]


def analyze_sms(text, sender=""):
    # ===== Rule 0: แยก sender จากช่องเดียว (รูปแบบ "sender | text") =====
    # ทำก่อนทุก logic เพื่อให้ rule-based layer เห็น sender ด้วย
    if "|" in text and not sender:
        parts = text.split("|", 1)
        sender = parts[0].strip()
        text = parts[1].strip()

    # ===== Rule 1: ถ้าไม่มี sender ให้ default เป็น "unknown" =====
    if not sender or not sender.strip():
        sender = "unknown"

    # 3. จัดการกรณี "unknown"/"unknow" → มองเป็นค่าว่างเพื่อเข้า Zero Trust
    if sender.lower() in ["unknown", "unknow", "null", "ทั่วไป"]:
        sender = ""

    is_unknown_sender = not sender or sender.strip() == ""

    # ===== Rule 2: Rule-based Fallback Layer (ดักหน้าโมเดล) =====
    # ตรวจ keyword ความเสี่ยงสูง "ก่อน" ปล่อยให้โมเดลเดา
    text_lower = text.lower()
    has_link = any(link in text_lower for link in ["http", "https", "www.", ".com", ".ly", ".cc", ".xyz", ".top", ".click", "คลิก", "👉"])
    has_financial_risk = any(kw in text_lower for kw in FINANCIAL_RISK_KEYWORDS)
    has_high_risk = has_link or has_financial_risk

    safe_words = ["แม่", "พ่อ", "ลูก", "พี่", "น้อง", "แฟน", "เพื่อน", "กินข้าว", "ค่าข้าว", "กลับบ้าน", "ตื่นยัง", "รักนะ", "คิดถึง", "ถึงแล้ว"]
    has_safe_word = any(word in text for word in safe_words)

    # ถ้า unknown + high-risk → ข้ามโมเดลไปเลย ตัดเป็น SUSPICIOUS ทันที
    # ไม่ปล่อยให้โมเดลเดาสุ่ม เพราะเคสนี้อยู่นอก Dataset (OOD)
    fallback_triggered = False
    if is_unknown_sender and has_high_risk:
        fallback_triggered = True
        # ลิงก์เสี่ยงกว่าการขอเงินเปล่าๆ → ให้คะแนนต่างกัน
        if has_link:
            risk_score = RISK_SCORE_UNKNOWN_WITH_LINK
        else:
            risk_score = RISK_SCORE_UNKNOWN_WITH_FINANCIAL
    else:
        # เคสปกติ: ปล่อยให้โมเดลทำงาน
        risk_score = predict(text, sender)

        # Zero Trust เดิม: unknown ที่ไม่ติด keyword เสี่ยง
        if is_unknown_sender:
            if has_safe_word and not has_link:
                risk_score = RISK_SCORE_UNKNOWN_SAFE
            else:
                risk_score = max(risk_score, RISK_SCORE_UNKNOWN_MIN)

    # 5. สรุป Label
    if risk_score >= RISK_THRESHOLD_SCAM: label = "SCAM"
    elif risk_score >= RISK_THRESHOLD_SUSPICIOUS: label = "SUSPICIOUS"
    else: label = "LEGIT"

    signals = detect_signals(text, sender)
    highlights = highlight_text(text, sender)

    # แอบเติม Warning ใน Signals
    if is_unknown_sender and label in ["SUSPICIOUS", "SCAM"]:
        signals.append({"type": "sender_warning", "label": "⚠️ ไม่พบผู้ส่งที่ยืนยันได้ โปรดระวัง"})

    # เพิ่ม signal บอกว่า rule-based ทำงาน (โปร่งใส/อธิบายได้)
    if fallback_triggered:
        reason = "พบลิงก์น่าสงสัย" if has_link else "พบการขอเงิน/ข้อมูลบัญชี"
        signals.append({
            "type": "rule_fallback",
            "label": f"🛡️ ระบบตรวจจับกฎ: {reason} จากผู้ส่งไม่ทราบที่มา"
        })

    return {
        "risk": risk_score,
        "label": label,
        "signals": signals,
        "highlights": highlights
    }


if __name__ == "__main__":
    test_sms = "ท่านมีพัสดุค้างที่ไปรษณีย์ไทย กรุณายืนยันที่อยู่ภายใน 24 ชม. คลิก: cutt.ly/9xbb"

    result = analyze_sms(test_sms, "ไปรษณีย์ไทย")

    print(f"Risk: {result['risk']}%")
    print(f"Label: {result['label']}")
    print(f"\nSignals ({len(result['signals'])} found):")
    for s in result['signals']:
        print(f"  [{s['type']}] {s['label']}")
    print(f"\nHighlights ({len(result['highlights'])} chunks):")
    for h in result['highlights']:
        if h['type']:
            print(f"  🔴 [{h['type']}] '{h['text']}'")
