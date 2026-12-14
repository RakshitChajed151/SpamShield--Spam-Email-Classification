from typing import Any
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)


def evaluate_classifier(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    model_key: str,
    model_name: str,
    algorithm_type: str,
    training_time_sec: float,
    train_samples: int,
    test_samples: int,
) -> dict[str, Any]:
    """
    Compute comprehensive classification metrics for spam detection.
    Focuses on the positive class (spam = 1) for precision, recall, and F1-score,
    and returns the full confusion matrix and per-class classification report.
    """
    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, pos_label=1, zero_division=0))
    rec = float(recall_score(y_true, y_pred, pos_label=1, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, pos_label=1, zero_division=0))

    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))

    report = classification_report(
        y_true,
        y_pred,
        target_names=["ham", "spam"],
        output_dict=True,
        zero_division=0,
    )

    # Composite score balancing F1, spam recall (minimizing missed spam), and accuracy
    composite_score = round(0.45 * f1 + 0.35 * rec + 0.20 * acc, 6)

    return {
        "model_key": model_key,
        "model_name": model_name,
        "algorithm_type": algorithm_type,
        "accuracy": round(acc, 6),
        "precision": round(prec, 6),
        "recall": round(rec, 6),
        "f1_score": round(f1, 6),
        "composite_score": composite_score,
        "training_time_sec": round(training_time_sec, 4),
        "train_samples": train_samples,
        "test_samples": test_samples,
        "confusion_matrix": {
            "matrix": [[tn, fp], [fn, tp]],
            "tn": tn,
            "fp": fp,
            "fn": fn,
            "tp": tp,
            "labels": ["Ham (0)", "Spam (1)"],
        },
        "classification_report": {
            "ham": {
                "precision": round(float(report["ham"]["precision"]), 4),
                "recall": round(float(report["ham"]["recall"]), 4),
                "f1_score": round(float(report["ham"]["f1-score"]), 4),
                "support": int(report["ham"]["support"]),
            },
            "spam": {
                "precision": round(float(report["spam"]["precision"]), 4),
                "recall": round(float(report["spam"]["recall"]), 4),
                "f1_score": round(float(report["spam"]["f1-score"]), 4),
                "support": int(report["spam"]["support"]),
            },
            "macro_avg": {
                "precision": round(float(report["macro avg"]["precision"]), 4),
                "recall": round(float(report["macro avg"]["recall"]), 4),
                "f1_score": round(float(report["macro avg"]["f1-score"]), 4),
                "support": int(report["macro avg"]["support"]),
            },
            "weighted_avg": {
                "precision": round(float(report["weighted avg"]["precision"]), 4),
                "recall": round(float(report["weighted avg"]["recall"]), 4),
                "f1_score": round(float(report["weighted avg"]["f1-score"]), 4),
                "support": int(report["weighted avg"]["support"]),
            },
        },
    }


def select_best_model(evaluations: list[dict[str, Any]]) -> dict[str, Any] | None:
    """
    Select the best-performing model without relying solely on raw accuracy.
    On imbalanced spam datasets (~13.4% spam), accuracy can mask missed spam (FN).
    We rank by composite_score (45% Spam F1 + 35% Spam Recall + 20% Accuracy)
    with tie-breaking on F1-score and Recall.
    """
    if not evaluations:
        return None

    ranked = sorted(
        evaluations,
        key=lambda m: (m["composite_score"], m["f1_score"], m["recall"], m["accuracy"]),
        reverse=True,
    )
    best = ranked[0]
    cm = best["confusion_matrix"]

    return {
        "model_key": best["model_key"],
        "model_name": best["model_name"],
        "accuracy": best["accuracy"],
        "precision": best["precision"],
        "recall": best["recall"],
        "f1_score": best["f1_score"],
        "composite_score": best["composite_score"],
        "selection_rationale": (
            f"{best['model_name']} achieved the strongest balance of spam detection "
            f"F1-score ({best['f1_score']*100:.2f}%) and spam recall ({best['recall']*100:.2f}%), "
            f"catching {cm['tp']} of {cm['tp'] + cm['fn']} spam messages while producing "
            f"only {cm['fp']} false positives on legitimate ham messages."
        ),
    }
