import io
import zipfile
from pathlib import Path
from typing import Any, Optional

import httpx
import pandas as pd

from backend.config import settings
from backend.ml.preprocessing import DatasetNotFoundError, load_raw_dataset, prepare_dataset


def is_dataset_available() -> bool:
    return Path(settings.dataset_path).exists()


def download_uci_dataset() -> dict[str, Any]:
    """
    Download and extract the UCI SMS Spam Collection dataset into backend/data/SMSSpamCollection.
    """
    target_path = Path(settings.dataset_path)
    target_path.parent.mkdir(parents=True, exist_ok=True)

    with httpx.Client(timeout=30.0, follow_redirects=True) as client:
        response = client.get(settings.dataset_url)
        response.raise_for_status()

    with zipfile.ZipFile(io.BytesIO(response.content)) as zf:
        member_name = None
        for name in zf.namelist():
            if name.endswith("SMSSpamCollection"):
                member_name = name
                break
        if not member_name:
            raise RuntimeError("Downloaded archive does not contain 'SMSSpamCollection'.")

        with zf.open(member_name) as src, open(target_path, "wb") as dst:
            dst.write(src.read())

    df = load_raw_dataset(target_path)
    return {
        "status": "downloaded",
        "path": str(target_path),
        "raw_records": int(len(df)),
    }


def get_dataset_summary() -> dict[str, Any]:
    """Return actual dataset statistics and metadata without fabricating numbers."""
    if not is_dataset_available():
        return {
            "available": False,
            "dataset_path": settings.dataset_path,
            "source": "UCI Machine Learning Repository — SMS Spam Collection v.1",
            "source_url": "https://archive.ics.uci.edu/dataset/228/sms+spam+collection",
            "total_records": 0,
            "unique_records": 0,
            "duplicate_records": 0,
            "spam_count": 0,
            "ham_count": 0,
            "spam_percentage": 0.0,
            "ham_percentage": 0.0,
            "columns": ["label", "message"],
            "message": "Dataset file not found. Download it from the Dataset Explorer or place SMSSpamCollection in backend/data/.",
        }

    raw_df = load_raw_dataset(settings.dataset_path)
    processed_df, stats = prepare_dataset(raw_df, drop_duplicates=True)

    raw_spam = int((raw_df["label"] == "spam").sum())
    raw_ham = int((raw_df["label"] == "ham").sum())
    total_raw = int(len(raw_df))

    return {
        "available": True,
        "dataset_path": settings.dataset_path,
        "source": "UCI Machine Learning Repository — SMS Spam Collection v.1",
        "source_url": "https://archive.ics.uci.edu/dataset/228/sms+spam+collection",
        "total_records": total_raw,
        "unique_records": stats["final_records"],
        "duplicate_records": stats["duplicate_records_detected"],
        "spam_count": raw_spam,
        "ham_count": raw_ham,
        "spam_percentage": round((raw_spam / total_raw) * 100, 2) if total_raw else 0.0,
        "ham_percentage": round((raw_ham / total_raw) * 100, 2) if total_raw else 0.0,
        "unique_spam_count": stats["spam_count"],
        "unique_ham_count": stats["ham_count"],
        "columns": ["label", "message", "char_length", "word_count"],
        "avg_char_length": round(float(raw_df["message"].str.len().mean()), 2),
    }


def get_dataset_messages(
    search: Optional[str] = None,
    label_filter: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    deduplicate: bool = False,
) -> dict[str, Any]:
    """Return paginated, searchable, filterable dataset messages."""
    raw_df = load_raw_dataset(settings.dataset_path)
    if deduplicate:
        df, _ = prepare_dataset(raw_df, drop_duplicates=True)
    else:
        df = raw_df.copy()
        df["id"] = df.index + 1
        df["char_length"] = df["message"].str.len()
        df["word_count"] = df["message"].str.split().str.len()

    if label_filter and label_filter.lower() in ("spam", "ham"):
        df = df[df["label"] == label_filter.lower()]

    if search and search.strip():
        query = search.strip()
        df = df[df["message"].str.contains(query, case=False, na=False, regex=False)]

    total_filtered = int(len(df))
    total_pages = max(1, (total_filtered + page_size - 1) // page_size)
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * page_size
    end = start + page_size

    page_df = df.iloc[start:end]
    records = [
        {
            "id": int(row["id"]),
            "label": str(row["label"]),
            "message": str(row["message"]),
            "char_length": int(row["char_length"]),
            "word_count": int(row["word_count"]),
        }
        for _, row in page_df.iterrows()
    ]

    return {
        "items": records,
        "total": total_filtered,
        "page": safe_page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def export_dataset_csv(
    search: Optional[str] = None,
    label_filter: Optional[str] = None,
) -> str:
    """Export filtered dataset records as CSV string."""
    raw_df = load_raw_dataset(settings.dataset_path)
    df = raw_df.copy()
    df["char_length"] = df["message"].str.len()
    df["word_count"] = df["message"].str.split().str.len()

    if label_filter and label_filter.lower() in ("spam", "ham"):
        df = df[df["label"] == label_filter.lower()]
    if search and search.strip():
        df = df[df["message"].str.contains(search.strip(), case=False, na=False, regex=False)]

    return df.to_csv(index=False)
