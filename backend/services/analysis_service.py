from collections import Counter
from typing import Any

import numpy as np
import pandas as pd

from backend.config import settings
from backend.ml.preprocessing import load_raw_dataset, prepare_dataset, tokenize_for_eda


def get_analysis_overview() -> dict[str, Any]:
    """Compute exploratory data analysis (EDA) metrics directly from the loaded dataset."""
    raw_df = load_raw_dataset(settings.dataset_path)
    df, prep_stats = prepare_dataset(raw_df, drop_duplicates=False)

    spam_df = df[df["label"] == "spam"]
    ham_df = df[df["label"] == "ham"]

    total = int(len(df))
    spam_count = int(len(spam_df))
    ham_count = int(len(ham_df))

    def _length_stats(sub: pd.DataFrame) -> dict[str, Any]:
        if len(sub) == 0:
            return {
                "avg_chars": 0.0,
                "median_chars": 0.0,
                "min_chars": 0,
                "max_chars": 0,
                "p90_chars": 0.0,
                "avg_words": 0.0,
                "median_words": 0.0,
            }
        return {
            "avg_chars": round(float(sub["char_length"].mean()), 2),
            "median_chars": round(float(sub["char_length"].median()), 2),
            "min_chars": int(sub["char_length"].min()),
            "max_chars": int(sub["char_length"].max()),
            "p90_chars": round(float(np.percentile(sub["char_length"], 90)), 2),
            "avg_words": round(float(sub["word_count"].mean()), 2),
            "median_words": round(float(sub["word_count"].median()), 2),
        }

    # Message length histogram bins
    bins = [0, 30, 60, 90, 120, 150, 180, 220, 10000]
    bin_labels = ["0-30", "31-60", "61-90", "91-120", "121-150", "151-180", "181-220", "220+"]
    df["length_bin"] = pd.cut(df["char_length"], bins=bins, labels=bin_labels, include_lowest=True)

    length_distribution = []
    for label in bin_labels:
        bin_slice = df[df["length_bin"] == label]
        length_distribution.append({
            "range": label,
            "ham": int((bin_slice["label"] == "ham").sum()),
            "spam": int((bin_slice["label"] == "spam").sum()),
            "total": int(len(bin_slice)),
        })

    return {
        "total_messages": total,
        "unique_messages": prep_stats["final_records"],
        "duplicate_messages": prep_stats["duplicate_records_detected"],
        "class_distribution": [
            {
                "name": "Ham",
                "label": "ham",
                "count": ham_count,
                "percentage": round((ham_count / total) * 100, 2) if total else 0.0,
            },
            {
                "name": "Spam",
                "label": "spam",
                "count": spam_count,
                "percentage": round((spam_count / total) * 100, 2) if total else 0.0,
            },
        ],
        "length_comparison": {
            "spam": _length_stats(spam_df),
            "ham": _length_stats(ham_df),
            "overall": _length_stats(df),
        },
        "length_distribution": length_distribution,
    }


def get_word_frequency(top_n: int = 15) -> dict[str, Any]:
    """Compute top-N most frequent tokens in spam and ham messages."""
    raw_df = load_raw_dataset(settings.dataset_path)

    spam_tokens: list[str] = []
    ham_tokens: list[str] = []

    for _, row in raw_df.iterrows():
        tokens = tokenize_for_eda(row["message"])
        if row["label"] == "spam":
            spam_tokens.extend(tokens)
        else:
            ham_tokens.extend(tokens)

    spam_counter = Counter(spam_tokens)
    ham_counter = Counter(ham_tokens)

    spam_top = [
        {"word": word, "count": count}
        for word, count in spam_counter.most_common(top_n)
    ]
    ham_top = [
        {"word": word, "count": count}
        for word, count in ham_counter.most_common(top_n)
    ]

    return {
        "top_n": top_n,
        "spam_words": spam_top,
        "ham_words": ham_top,
        "vocabulary_stats": {
            "total_spam_tokens": len(spam_tokens),
            "unique_spam_words": len(spam_counter),
            "total_ham_tokens": len(ham_tokens),
            "unique_ham_words": len(ham_counter),
        },
    }
