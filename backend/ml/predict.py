from pathlib import Path
from typing import Any

import joblib
import numpy as np

from backend.ml.preprocessing import clean_text
from backend.ml.train import MODEL_REGISTRY


class ModelNotTrainedError(RuntimeError):
    """Raised when attempting prediction with a model that has not been trained yet."""


def _extract_influential_terms(pipeline: Any, cleaned_message: str, model_key: str, top_k: int = 8) -> list[dict[str, Any]]:
    """
    Compute token-level contributions for the given message using the fitted TF-IDF
    vectorizer and model weights (when technically supportable by the classifier).
    """
    tfidf = pipeline.named_steps["tfidf"]
    clf = pipeline.named_steps["clf"]
    vec = tfidf.transform([cleaned_message])
    feature_names = tfidf.get_feature_names_out()

    nonzero_indices = vec.nonzero()[1]
    if len(nonzero_indices) == 0:
        return []

    contributions: list[dict[str, Any]] = []

    if model_key in ("logistic_regression", "svm") and hasattr(clf, "coef_"):
        coef = clf.coef_
        if hasattr(coef, "toarray"):
            coef_arr = coef.toarray()[0]
        else:
            coef_arr = np.asarray(coef)[0]

        for idx in nonzero_indices:
            tfidf_val = float(vec[0, idx])
            weight = float(coef_arr[idx])
            score = tfidf_val * weight
            contributions.append({
                "term": str(feature_names[idx]),
                "score": round(score, 4),
                "direction": "spam" if score >= 0 else "ham",
                "tfidf": round(tfidf_val, 4),
            })

    elif model_key == "naive_bayes" and hasattr(clf, "feature_log_prob_"):
        # Log-likelihood ratio: log P(w | spam) - log P(w | ham)
        log_prob_ham = clf.feature_log_prob_[0]
        log_prob_spam = clf.feature_log_prob_[1]

        for idx in nonzero_indices:
            tfidf_val = float(vec[0, idx])
            llr = float(log_prob_spam[idx] - log_prob_ham[idx])
            score = tfidf_val * llr
            contributions.append({
                "term": str(feature_names[idx]),
                "score": round(score, 4),
                "direction": "spam" if score >= 0 else "ham",
                "tfidf": round(tfidf_val, 4),
            })

    contributions.sort(key=lambda item: abs(item["score"]), reverse=True)
    return contributions[:top_k]


def predict_message(
    message: str,
    model_key: str,
    saved_models_dir: str | Path,
) -> dict[str, Any]:
    """
    Classify a raw SMS message using a persisted trained pipeline.
    Returns prediction label, probability/confidence (when supported),
    human-readable explanation, and influential terms.
    """
    if model_key not in MODEL_REGISTRY:
        raise ValueError(f"Unknown model '{model_key}'. Valid models: {list(MODEL_REGISTRY.keys())}")

    model_path = Path(saved_models_dir) / f"{model_key}.joblib"
    if not model_path.exists():
        raise ModelNotTrainedError(
            f"Model '{MODEL_REGISTRY[model_key]['name']}' is not trained yet. "
            "Please train the model on the Model Training page first."
        )

    pipeline = joblib.load(model_path)
    cleaned = clean_text(message, remove_stopwords=False)
    pred_idx = int(pipeline.predict([cleaned])[0])
    label = "SPAM" if pred_idx == 1 else "HAM"

    confidence: float | None = None
    spam_probability: float | None = None
    ham_probability: float | None = None
    probability_supported = hasattr(pipeline, "predict_proba")

    if probability_supported:
        try:
            probs = pipeline.predict_proba([cleaned])[0]
            ham_probability = round(float(probs[0]), 4)
            spam_probability = round(float(probs[1]), 4)
            confidence = round(float(probs[pred_idx]), 4)
        except Exception:
            probability_supported = False

    influential_terms = _extract_influential_terms(pipeline, cleaned, model_key)

    if influential_terms:
        top_matching = [
            t["term"] for t in influential_terms
            if t["direction"] == label.lower()
        ][:4]
        if not top_matching:
            top_matching = [t["term"] for t in influential_terms[:3]]
        terms_str = ", ".join(f"'{t}'" for t in top_matching)
        explanation = (
            f"Classified as {label} by {MODEL_REGISTRY[model_key]['name']}. "
            f"Key vocabulary signals in this message: {terms_str}."
        )
    else:
        explanation = (
            f"Classified as {label} by {MODEL_REGISTRY[model_key]['name']} "
            "based on overall TF-IDF feature distribution (no high-weight vocabulary tokens matched)."
        )

    return {
        "message": message,
        "cleaned_message": cleaned,
        "prediction": label,
        "model_key": model_key,
        "model_name": MODEL_REGISTRY[model_key]["name"],
        "probability_supported": probability_supported,
        "confidence": confidence,
        "spam_probability": spam_probability,
        "ham_probability": ham_probability,
        "influential_terms": influential_terms,
        "explanation": explanation,
    }
