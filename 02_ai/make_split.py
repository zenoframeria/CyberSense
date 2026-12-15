# ============================================
# make_split.py — Add `source` and `split` columns to the dataset (run once)
# Run: python 02_ai/make_split.py          (show counts only)
#      python 02_ai/make_split.py --write  (save the columns into the CSV)
#
# Why: most of the dataset was AI-generated from the real messages, so a random
# split can put near-copies of a test message in train. Here the test set is
# real messages only, and near-copies of test/validation are kept out of train.
# The test set is fixed: the script refuses to replace an existing split.
# ============================================

import argparse
import collections
import csv
import difflib
import os
import re
import sys

from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "Thai_sms_dataset_final_700_(last_version-CSV).csv")

SEED = 42
TEST_SIZE = 105
VALIDATION_SIZE = 105
SIMILARITY_LIMIT = 0.6  # at or above this, two messages count as near-copies

# Message numbers start at 1 (first row under the header).
# Checked against the original file of collected messages.
REAL_RANGES = [(1, 133), (351, 473)]
RESTORED = {398}  # text put back to the original after the test set was chosen, so never drawn for test
UNCERTAIN = {353, 358, 403}  # collected, but does not look like the real company


def get_source(number):
    if number in UNCERTAIN:
        return "uncertain"
    if any(start <= number <= end for start, end in REAL_RANGES):
        return "real"
    return "generated"


def normalize(text):
    """Hide links and numbers, so messages that differ only there look the same."""
    text = re.sub(r"https?://\S+|\b[\w.-]+\.[a-z]{2,}(/\S*)?|\[url\w*\]", "URL", text.lower())
    text = re.sub(r"\d+([.,]\d+)*|\[[a-z_]+\]", "0", text)  # [MONEY], [CODE] etc. count as numbers
    return re.sub(r"\s+", "", text)


def similarity(a, b):
    # ratio() can change with argument order, so use the higher of the two
    best = 0.0
    for x, y in ((a, b), (b, a)):
        matcher = difflib.SequenceMatcher(None, x, y, autojunk=False)
        if matcher.real_quick_ratio() >= SIMILARITY_LIMIT and matcher.quick_ratio() >= SIMILARITY_LIMIT:
            best = max(best, matcher.ratio())
    return best


def near_copies(candidates, references, texts):
    """Candidates that are near-copies of at least one reference message."""
    return {
        c for c in candidates
        if any(similarity(texts[c], texts[r]) >= SIMILARITY_LIMIT for r in references)
    }


def make_split(rows):
    """Return ({number: source}, {number: split}) for all messages."""
    numbers = range(1, len(rows) + 1)
    texts = {n: normalize(rows[n - 1]["Text"]) for n in numbers}
    labels = {n: rows[n - 1]["Label"] for n in numbers}
    source = {n: get_source(n) for n in numbers}

    real = [n for n in numbers if source[n] == "real" and n not in RESTORED]
    test, _ = train_test_split(
        real, train_size=TEST_SIZE, stratify=[labels[n] for n in real], random_state=SEED
    )
    test = set(test)

    rest = [n for n in numbers if n not in test]
    skip = near_copies(rest, test, texts)
    rest = [n for n in rest if n not in skip]

    validation, _ = train_test_split(
        rest, train_size=VALIDATION_SIZE, stratify=[labels[n] for n in rest], random_state=SEED
    )
    validation = set(validation)
    train = [n for n in rest if n not in validation]
    skip |= near_copies(train, validation, texts)
    skip |= UNCERTAIN  # if we are not sure about the label, we do not use the message

    split = {}
    for n in numbers:
        if n in test:
            split[n] = "test"
        elif n in skip:
            split[n] = "skip"
        elif n in validation:
            split[n] = "validation"
        else:
            split[n] = "train"
    return source, split


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="save the columns into the CSV")
    args = parser.parse_args()

    with open(DATASET_PATH, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = list(reader.fieldnames)
        rows = list(reader)

    if "split" in fields:
        sys.exit("The dataset already has a split. The test set is fixed, so nothing was changed.")

    source, split = make_split(rows)

    counts = collections.Counter(
        (split[n], source[n], rows[n - 1]["Label"]) for n in split
    )
    print(f"{'split':<12}{'source':<17}{'legit':>6}{'scam':>6}")
    for part in ("train", "validation", "test", "skip"):
        legit = scam = 0
        for kind in ("real", "generated", "uncertain"):
            a, b = counts[(part, kind, "0")], counts[(part, kind, "1")]
            legit, scam = legit + a, scam + b
            if a + b:
                print(f"{part:<12}{kind:<17}{a:>6}{b:>6}")
        print(f"{part:<12}{'TOTAL ' + str(legit + scam):<17}{legit:>6}{scam:>6}\n")

    if not args.write:
        print("Dry run: nothing saved. Add --write to save.")
        return

    for n, row in enumerate(rows, start=1):
        row["source"] = source[n]
        row["split"] = split[n]
    with open(DATASET_PATH, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields + ["source", "split"])
        writer.writeheader()
        writer.writerows(rows)
    print("Saved to", DATASET_PATH)


if __name__ == "__main__":
    main()
