# ============================================
# baseline.py — Simple model to compare with WangchanBERTa
# Run: python 02_ai/baseline.py  (from project root, takes a few seconds)
#
# TF-IDF turns text into numbers, then Logistic Regression decides scam / legit.
# It learns from the same train rows and takes the same test as train.py.
# The app does not use this model. It only shows how hard the test is.
# ============================================

import json
import os

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    fbeta_score,
    precision_score,
    recall_score,
)
from sklearn.pipeline import make_pipeline

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "Thai_sms_dataset_final_700_(last_version-CSV).csv")
RESULTS_PATH = os.path.join(BASE_DIR, "results_v2", "baseline_metrics.json")
SEED = 42


def evaluate(inputs, df):
    """Learn from the train rows, then return the scores on the test rows."""
    train = df["split"] == "train"
    test = df["split"] == "test"

    # Thai has no spaces between words, so use pieces of 2-4 characters instead of words
    model = make_pipeline(
        TfidfVectorizer(analyzer="char", ngram_range=(2, 4)),
        LogisticRegression(max_iter=1000, random_state=SEED),
    )
    model.fit(inputs[train], df["Label"][train])

    answers = df["Label"][test]
    guesses = model.predict(inputs[test])
    tn, fp, fn, tp = confusion_matrix(answers, guesses, labels=[0, 1]).ravel()
    return {
        "metrics": {
            "accuracy": round(float(accuracy_score(answers, guesses)), 4),
            "precision": round(float(precision_score(answers, guesses, zero_division=0)), 4),
            "recall": round(float(recall_score(answers, guesses, zero_division=0)), 4),
            "f1": round(float(f1_score(answers, guesses, zero_division=0)), 4),
            "f2": round(float(fbeta_score(answers, guesses, beta=2, zero_division=0)), 4),
        },
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def main():
    df = pd.read_csv(DATASET_PATH)
    results = {
        "test_size": int((df["split"] == "test").sum()),
        "sender_only": evaluate(df["Sender"], df),
        "text_only": evaluate(df["Text"], df),
        # the same input that WangchanBERTa gets
        "sender_and_text": evaluate("Sender: " + df["Sender"] + " | " + df["Text"], df),
    }

    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(json.dumps(results, indent=2))
    print("Saved to", RESULTS_PATH)


if __name__ == "__main__":
    main()
