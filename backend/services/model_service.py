import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from backend.config import settings
from backend.ml.predict import predict_message
from backend.ml.train import MODEL_REGISTRY, train_models

# In-memory status tracker for active training jobs
_training_state: dict[str, str] = {}


def _activity_log_path() -> Path:
    return Path(settings.saved_models_dir) / "activity_log.json"


def _eval_results_path() -> Path:
    return Path(settings.saved_models_dir) / "evaluation_results.json"


def _append_activity(event_type: str, title: str, detail: str, status: str = "success") -> None:
    log_path = _activity_log_path()
    logs: list[dict[str, Any]] = []
    if log_path.exists():
        try:
            logs = json.loads(log_path.read_text(encoding="utf-8"))
        except Exception:
            logs = []

    logs.insert(
        0,
        {
            "id": f"act_{int(datetime.now(timezone.utc).timestamp() * 1000)}",
            "type": event_type,
            "title": title,
            "detail": detail,
            "status": status,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    )
    log_path.write_text(json.dumps(logs[:25], indent=2), encoding="utf-8")


def get_recent_activity(limit: int = 10) -> list[dict[str, Any]]:
    log_path = _activity_log_path()
    if not log_path.exists():
        return []
    try:
        logs = json.loads(log_path.read_text(encoding="utf-8"))
        return logs[:limit]
    except Exception:
        return []


def get_models_status() -> dict[str, Any]:
    """Return status ('not_trained', 'training', 'trained') for all three classifiers."""
    models_dir = Path(settings.saved_models_dir)
    eval_file = _eval_results_path()
    eval_models: dict[str, Any] = {}
    best_model = None

    if eval_file.exists():
        try:
            data = json.loads(eval_file.read_text(encoding="utf-8"))
            eval_models = data.get("models", {})
            best_model = data.get("best_model")
        except Exception:
            eval_models = {}

    items = []
    trained_count = 0
    any_training = False

    for key, meta in MODEL_REGISTRY.items():
        model_file = models_dir / f"{key}.joblib"
        if _training_state.get(key) == "training":
            status = "training"
            any_training = True
        elif model_file.exists():
            status = "trained"
            trained_count += 1
        else:
            status = "not_trained"

        metrics = eval_models.get(key)
        items.append({
            "model_key": key,
            "model_name": meta["name"],
            "algorithm_type": meta["algorithm_type"],
            "description": meta["description"],
            "status": status,
            "metrics": metrics,
        })

    if any_training:
        overall_status = "Training"
    elif trained_count == len(MODEL_REGISTRY):
        overall_status = "Trained"
    elif trained_count > 0:
        overall_status = "Partially Trained"
    else:
        overall_status = "Not Trained"

    return {
        "overall_status": overall_status,
        "trained_count": trained_count,
        "total_models": len(MODEL_REGISTRY),
        "models": items,
        "best_model": best_model,
        "recent_activity": get_recent_activity(limit=8),
    }


def train_single_model(model_key: str) -> dict[str, Any]:
    if model_key not in MODEL_REGISTRY:
        raise ValueError(f"Invalid model key: {model_key}")

    _training_state[model_key] = "training"
    try:
        result = train_models(
            model_keys=[model_key],
            dataset_path=settings.dataset_path,
            saved_models_dir=settings.saved_models_dir,
            test_size=settings.test_size,
            random_state=settings.random_state,
        )
        trained = result["trained_models"][0]
        _append_activity(
            event_type="training",
            title=f"Trained {trained['model_name']}",
            detail=(
                f"Accuracy: {trained['accuracy']*100:.2f}% | "
                f"F1: {trained['f1_score']*100:.2f}% | "
                f"Time: {trained['training_time_sec']:.3f}s"
            ),
        )
        return result
    except Exception as exc:
        _append_activity(
            event_type="training",
            title=f"Failed training {MODEL_REGISTRY[model_key]['name']}",
            detail=str(exc),
            status="error",
        )
        raise
    finally:
        _training_state.pop(model_key, None)


def train_all_models() -> dict[str, Any]:
    keys = list(MODEL_REGISTRY.keys())
    for k in keys:
        _training_state[k] = "training"
    try:
        result = train_models(
            model_keys=keys,
            dataset_path=settings.dataset_path,
            saved_models_dir=settings.saved_models_dir,
            test_size=settings.test_size,
            random_state=settings.random_state,
        )
        best = result.get("best_model")
        best_msg = f"Best: {best['model_name']} (F1 {best['f1_score']*100:.2f}%)" if best else ""
        _append_activity(
            event_type="training",
            title="Trained all 3 classifiers",
            detail=f"Split {result['split_config']['train_samples']}/{result['split_config']['test_samples']}. {best_msg}",
        )
        return result
    except Exception as exc:
        _append_activity(
            event_type="training",
            title="Batch model training failed",
            detail=str(exc),
            status="error",
        )
        raise
    finally:
        for k in keys:
            _training_state.pop(k, None)


def get_models_comparison() -> dict[str, Any]:
    eval_file = _eval_results_path()
    if not eval_file.exists():
        return {
            "available": False,
            "models": [],
            "best_model": None,
            "split_config": None,
            "preprocessing": None,
            "message": "No trained models found yet. Train models on the Model Training page to view comparisons.",
        }

    try:
        data = json.loads(eval_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    models_dict = data.get("models", {})
    ordered_keys = ["naive_bayes", "logistic_regression", "svm"]
    models_list = [models_dict[k] for k in ordered_keys if k in models_dict]

    return {
        "available": len(models_list) > 0,
        "updated_at": data.get("updated_at"),
        "models": models_list,
        "best_model": data.get("best_model"),
        "split_config": data.get("split_config"),
        "preprocessing": data.get("preprocessing"),
    }


def run_prediction(message: str, model_key: str) -> dict[str, Any]:
    result = predict_message(
        message=message,
        model_key=model_key,
        saved_models_dir=settings.saved_models_dir,
    )
    conf_str = (
        f" ({result['confidence']*100:.1f}% confidence)"
        if result["confidence"] is not None
        else ""
    )
    preview = message.strip().replace("\n", " ")[:60]
    _append_activity(
        event_type="prediction",
        title=f"Classified as {result['prediction']}{conf_str}",
        detail=f"{result['model_name']}: \"{preview}{'...' if len(message) > 60 else ''}\"",
    )
    return result


_URL_PATTERN = re.compile(r"(https?://\S+|www\.\S+)", re.IGNORECASE)
_URGENCY_TERMS = (
    "urgent",
    "verify your account",
    "suspended",
    "immediately",
    "claim now",
    "winner",
    "congratulations",
    "click here",
    "password",
    "wire transfer",
    "limited time",
    "act now",
)


def _analyze_email_signals(subject: str, sender: str, body: str) -> list[dict[str, str]]:
    """Inspect email metadata and body for common spam/phishing indicators."""
    combined = f"{subject}\n{body}"
    signals: list[dict[str, str]] = []

    urls = _URL_PATTERN.findall(combined)
    if urls:
        signals.append({
            "label": f"{len(urls)} external URL(s) detected",
            "severity": "warning",
        })

    matched_urgency = [t for t in _URGENCY_TERMS if t in combined.lower()]
    if matched_urgency:
        signals.append({
            "label": f"Urgency / phishing phrases: {', '.join(matched_urgency[:3])}",
            "severity": "warning",
        })

    alpha_chars = [c for c in combined if c.isalpha()]
    if len(alpha_chars) >= 20:
        upper_ratio = sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)
        if upper_ratio > 0.30:
            signals.append({
                "label": f"High uppercase ratio ({upper_ratio * 100:.0f}%)",
                "severity": "warning",
            })

    if sender.strip():
        if "@" not in sender or "." not in sender.split("@")[-1]:
            signals.append({
                "label": "Malformed or suspicious sender address format",
                "severity": "warning",
            })
        else:
            signals.append({
                "label": f"Sender domain: {sender.split('@')[-1].strip().lower()}",
                "severity": "info",
            })

    if not signals:
        signals.append({
            "label": "No suspicious URLs or urgency triggers detected",
            "severity": "ok",
        })

    return signals


def run_email_prediction(
    subject: str,
    sender: str,
    body: str,
    model_key: str,
) -> dict[str, Any]:
    """
    Classify an email (Subject + Body) using the selected trained model,
    compute consensus across all trained models, and extract email risk signals.
    """
    combined_text = f"{subject.strip()} {body.strip()}".strip() if subject.strip() else body.strip()

    primary_result = predict_message(
        message=combined_text,
        model_key=model_key,
        saved_models_dir=settings.saved_models_dir,
    )

    models_dir = Path(settings.saved_models_dir)
    consensus: list[dict[str, Any]] = []
    for key in ("naive_bayes", "logistic_regression", "svm"):
        if (models_dir / f"{key}.joblib").exists():
            res = predict_message(
                message=combined_text,
                model_key=key,
                saved_models_dir=settings.saved_models_dir,
            )
            consensus.append({
                "model_key": key,
                "model_name": res["model_name"],
                "prediction": res["prediction"],
                "confidence": res["confidence"],
            })

    email_signals = _analyze_email_signals(subject, sender, body)

    preview = (subject.strip() or body.strip()).replace("\n", " ")[:60]
    conf_str = (
        f" ({primary_result['confidence']*100:.1f}% confidence)"
        if primary_result["confidence"] is not None
        else ""
    )
    _append_activity(
        event_type="prediction",
        title=f"Email classified as {primary_result['prediction']}{conf_str}",
        detail=f"{primary_result['model_name']}: \"{preview}{'...' if len(preview) >= 60 else ''}\"",
    )

    return {
        **primary_result,
        "subject": subject,
        "sender": sender,
        "body": body,
        "model_consensus": consensus,
        "email_signals": email_signals,
    }
