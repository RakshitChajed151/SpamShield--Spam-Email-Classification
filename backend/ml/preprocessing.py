import csv
import re
import string
from pathlib import Path
from typing import Tuple

import nltk
import pandas as pd
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS


class DatasetNotFoundError(FileNotFoundError):
    """Raised when the UCI SMS Spam Collection dataset file is not found."""


def get_stopwords() -> set[str]:
    """Return English stopwords using NLTK when available, falling back to sklearn."""
    try:
        from nltk.corpus import stopwords
        try:
            return set(stopwords.words("english"))
        except LookupError:
            nltk.download("stopwords", quiet=True)
            return set(stopwords.words("english"))
    except Exception:
        return set(ENGLISH_STOP_WORDS)


STOPWORDS = get_stopwords()

URL_RE = re.compile(r"(https?://\S+|www\.\S+)", re.IGNORECASE)
EMAIL_RE = re.compile(r"\b[\w\.-]+@[\w\.-]+\.\w+\b", re.IGNORECASE)
PHONE_RE = re.compile(r"\b(?:\+?\d[\d\-\s]{6,}\d)\b")
CURRENCY_RE = re.compile(r"[$£€]")
NUMBER_RE = re.compile(r"\b\d+(?:\.\d+)?\b")
WHITESPACE_RE = re.compile(r"\s+")
PUNCT_TABLE = str.maketrans("", "", string.punctuation)


def clean_text(text: str, remove_stopwords: bool = False) -> str:
    """
    Normalize SMS text for TF-IDF vectorization and exploratory analysis.

    - Lowercases text
    - Replaces URLs, emails, phone numbers, and currency symbols with semantic tokens
      so spam structural signals are preserved without vocabulary explosion
    - Strips punctuation and collapses whitespace
    """
    if not isinstance(text, str):
        return ""

    cleaned = text.lower().strip()
    cleaned = URL_RE.sub(" urltoken ", cleaned)
    cleaned = EMAIL_RE.sub(" emailtoken ", cleaned)
    cleaned = CURRENCY_RE.sub(" currencytoken ", cleaned)
    cleaned = PHONE_RE.sub(" phonetoken ", cleaned)
    cleaned = cleaned.translate(PUNCT_TABLE)
    cleaned = NUMBER_RE.sub(" numtoken ", cleaned)
    cleaned = WHITESPACE_RE.sub(" ", cleaned).strip()

    if remove_stopwords:
        tokens = [
            tok for tok in cleaned.split()
            if tok not in STOPWORDS and len(tok) > 1
        ]
        return " ".join(tokens)

    return cleaned


def tokenize_for_eda(text: str) -> list[str]:
    """Tokenize message for word-frequency EDA, excluding stopwords and synthetic tokens."""
    if not isinstance(text, str):
        return []
    cleaned = text.lower()
    cleaned = URL_RE.sub(" ", cleaned)
    cleaned = EMAIL_RE.sub(" ", cleaned)
    cleaned = cleaned.translate(PUNCT_TABLE)
    tokens = [
        tok for tok in cleaned.split()
        if tok not in STOPWORDS and len(tok) > 2 and not tok.isdigit()
    ]
    return tokens


def load_raw_dataset(dataset_path: str | Path) -> pd.DataFrame:
    """
    Load the UCI SMS Spam Collection dataset.
    Supports both the standard tab-separated `SMSSpamCollection` file
    and CSV variants (`v1,v2` or `label,message`).
    """
    path = Path(dataset_path)
    if not path.exists():
        raise DatasetNotFoundError(
            f"Dataset file not found at '{path}'. "
            "Download the UCI SMS Spam Collection dataset via the UI or place "
            "'SMSSpamCollection' in backend/data/."
        )

    if path.suffix.lower() == ".csv":
        df = pd.read_csv(path, encoding="latin-1")
        if {"v1", "v2"}.issubset(df.columns):
            df = df[["v1", "v2"]].rename(columns={"v1": "label", "v2": "message"})
        elif {"label", "message"}.issubset(df.columns):
            df = df[["label", "message"]]
        else:
            raise ValueError("CSV dataset must contain 'label' and 'message' (or 'v1' and 'v2') columns.")
    else:
        read_kwargs = dict(
            sep="\t",
            header=None,
            names=["label", "message"],
            quoting=csv.QUOTE_NONE,
            on_bad_lines="skip",
        )
        try:
            df = pd.read_csv(path, encoding="utf-8", **read_kwargs)
        except UnicodeDecodeError:
            df = pd.read_csv(path, encoding="latin-1", **read_kwargs)

    df["label"] = df["label"].astype(str).str.strip().str.lower()
    df["message"] = df["message"].astype(str)
    df = df[df["label"].isin(["ham", "spam"])].copy()
    df = df[df["message"].str.strip().str.len() > 0].copy()
    df.reset_index(drop=True, inplace=True)
    return df


def prepare_dataset(
    df: pd.DataFrame,
    drop_duplicates: bool = True,
) -> Tuple[pd.DataFrame, dict]:
    """
    Clean messages, handle duplicate records, encode labels, and compute text statistics.
    Returns (processed_df, preprocessing_stats).
    """
    raw_count = int(len(df))
    duplicate_count = int(df.duplicated(subset=["label", "message"]).sum())

    processed = df.copy()
    if drop_duplicates:
        processed = processed.drop_duplicates(subset=["label", "message"]).copy()

    processed.reset_index(drop=True, inplace=True)
    processed["id"] = processed.index + 1
    processed["label_encoded"] = processed["label"].map({"ham": 0, "spam": 1})
    processed["cleaned_message"] = processed["message"].apply(lambda m: clean_text(m, remove_stopwords=False))
    processed["char_length"] = processed["message"].str.len()
    processed["word_count"] = processed["message"].str.split().str.len()

    stats = {
        "raw_records": raw_count,
        "duplicate_records_removed": duplicate_count if drop_duplicates else 0,
        "duplicate_records_detected": duplicate_count,
        "final_records": int(len(processed)),
        "spam_count": int((processed["label"] == "spam").sum()),
        "ham_count": int((processed["label"] == "ham").sum()),
    }
    return processed, stats
