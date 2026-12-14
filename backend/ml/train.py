import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC

from backend.ml.evaluate import evaluate_classifier, select_best_model
from backend.ml.preprocessing import load_raw_dataset, prepare_dataset

MODEL_REGISTRY: dict[str, dict[str, str]] = {
    "naive_bayes": {
        "name": "Multinomial Naive Bayes",
        "algorithm_type": "Probabilistic Generative Classifier",
        "description": (
            "Applies Bayes' theorem with multinomial word-frequency likelihoods and "
            "Laplace smoothing (alpha=0.5). Fast, interpretable baseline for TF-IDF text."
        ),
    },
    "logistic_regression": {
        "name": "Logistic Regression",
        "algorithm_type": "Linear Discriminative Classifier",
        "description": (
            "Models log-odds of spam vs. ham using L2-regularized linear weights (C=2.0) "
            "over TF-IDF n-grams, producing well-calibrated probabilities."
        ),
    },
    "svm": {
        "name": "Support Vector Machine (SVM)",
        "algorithm_type": "Maximum-Margin Linear Kernel Classifier",
        "description": (
            "Finds the optimal separating hyperplane in high-dimensional TF-IDF space "
            "using a linear kernel (C=1.0) with Platt probability calibration."
        ),
    },
}


def build_pipeline(model_key: str) -> Pipeline:
    """
    Construct a scikit-learn Pipeline combining TF-IDF vectorization and the classifier.
    Using a Pipeline guarantees TF-IDF is fit exclusively on training folds, preventing data leakage.
    """
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=2,
        max_features=12000,
        sublinear_tf=True,
        stop_words="english",
    )

    if model_key == "naive_bayes":
        clf = MultinomialNB(alpha=0.5)
    elif model_key == "logistic_regression":
        clf = LogisticRegression(C=2.0, max_iter=1000, random_state=42)
    elif model_key == "svm":
        clf = SVC(kernel="linear", C=1.0, probability=True, random_state=42)
    else:
        raise ValueError(f"Unsupported model key: '{model_key}'. Valid keys: {list(MODEL_REGISTRY.keys())}")

    return Pipeline([
        ("tfidf", vectorizer),
        ("clf", clf),
    ])


def train_models(
    model_keys: list[str],
    dataset_path: str | Path,
    saved_models_dir: str | Path,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """
    Execute the end-to-end training pipeline for one or more models:
    1. Load raw dataset
    2. Clean text, deduplicate, and encode labels
    3. Stratified train/test split (reproducible)
    4. Fit TF-IDF + classifier Pipeline on training split only
    5. Evaluate on held-out test split
    6. Persist trained model artifacts (.joblib) and evaluation metadata (.json)
    """
    raw_df = load_raw_dataset(dataset_path)
    processed_df, prep_stats = prepare_dataset(raw_df, drop_duplicates=True)

    X = processed_df["cleaned_message"].values
    y = processed_df["label_encoded"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=test_size,
        random_state=random_state,
        stratify=y,
    )

    models_dir = Path(saved_models_dir)
    models_dir.mkdir(parents=True, exist_ok=True)
    eval_file = models_dir / "evaluation_results.json"

    existing_evals: dict[str, Any] = {}
    if eval_file.exists():
        try:
            existing_data = json.loads(eval_file.read_text(encoding="utf-8"))
            existing_evals = existing_data.get("models", {})
        except Exception:
            existing_evals = {}

    newly_trained: list[dict[str, Any]] = []

    for key in model_keys:
        if key not in MODEL_REGISTRY:
            raise ValueError(f"Unknown model '{key}'.")

        meta = MODEL_REGISTRY[key]
        pipeline = build_pipeline(key)

        start = time.perf_counter()
        pipeline.fit(X_train, y_train)
        elapsed = time.perf_counter() - start

        y_pred = pipeline.predict(X_test)
        metrics = evaluate_classifier(
            y_true=y_test,
            y_pred=y_pred,
            model_key=key,
            model_name=meta["name"],
            algorithm_type=meta["algorithm_type"],
            training_time_sec=elapsed,
            train_samples=int(len(X_train)),
            test_samples=int(len(X_test)),
        )
        metrics["trained_at"] = datetime.now(timezone.utc).isoformat()
        metrics["tfidf_vocab_size"] = int(len(pipeline.named_steps["tfidf"].vocabulary_))

        model_path = models_dir / f"{key}.joblib"
        joblib.dump(pipeline, model_path)

        existing_evals[key] = metrics
        newly_trained.append(metrics)

    all_evals_list = list(existing_evals.values())
    best_model = select_best_model(all_evals_list)

    payload = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "preprocessing": prep_stats,
        "split_config": {
            "test_size": test_size,
            "random_state": random_state,
            "stratified": True,
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
        },
        "models": existing_evals,
        "best_model": best_model,
    }
    eval_file.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    return {
        "trained_models": newly_trained,
        "best_model": best_model,
        "preprocessing": prep_stats,
        "split_config": payload["split_config"],
    }
