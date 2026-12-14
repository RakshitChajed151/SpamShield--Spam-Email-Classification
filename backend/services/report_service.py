import csv
import io
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from backend.config import settings
from backend.ml.train import MODEL_REGISTRY
from backend.services.dataset_service import get_dataset_summary
from backend.services.model_service import get_models_comparison


def get_report_data() -> dict[str, Any]:
    """Assemble the complete model evaluation report payload."""
    dataset_summary = get_dataset_summary()
    comparison = get_models_comparison()

    preprocessing_details = {
        "steps": [
            "Lowercasing all SMS message text",
            "Normalizing URLs, email addresses, phone numbers, currency symbols, and numbers into semantic tokens",
            "Stripping punctuation and collapsing extra whitespace",
            "Removing exact duplicate (label, message) records prior to splitting",
            "Stratified 80/20 train/test split (random_state=42) to preserve class proportions",
            "TF-IDF Vectorization (unigrams + bigrams, min_df=2, sublinear_tf=True, max_features=12,000) fit strictly inside a scikit-learn Pipeline on training data only",
        ],
        "stats": comparison.get("preprocessing"),
    }

    model_descriptions = [
        {
            "model_key": k,
            "model_name": v["name"],
            "algorithm_type": v["algorithm_type"],
            "description": v["description"],
        }
        for k, v in MODEL_REGISTRY.items()
    ]

    best = comparison.get("best_model")
    if best:
        conclusion = (
            f"Based on held-out test evaluation across {comparison['split_config']['test_samples']} messages, "
            f"{best['model_name']} is selected as the recommended production classifier. "
            f"{best['selection_rationale']} "
            "In spam filtering, false negatives (missed spam) expose users to phishing or fraud, "
            "while false positives (ham flagged as spam) cause missed legitimate messages. "
            "Evaluating F1-score alongside spam recall ensures a balanced operational trade-off."
        )
    else:
        conclusion = (
            "Models have not been trained yet. Run the training pipeline on the Model Training page "
            "to generate comparative evaluation metrics and a final recommendation."
        )

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "platform": "SpamShield — Intelligent Spam Detection & Model Comparison Platform",
        "dataset_information": dataset_summary,
        "preprocessing_details": preprocessing_details,
        "model_descriptions": model_descriptions,
        "training_configuration": comparison.get("split_config") or {
            "test_size": settings.test_size,
            "random_state": settings.random_state,
            "stratified": True,
        },
        "evaluation_metrics": comparison.get("models", []),
        "best_model": best,
        "conclusion": conclusion,
    }


def generate_report_csv() -> str:
    """Export model evaluation comparison table as CSV."""
    report = get_report_data()
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Model Key",
        "Model Name",
        "Algorithm Type",
        "Accuracy",
        "Precision (Spam)",
        "Recall (Spam)",
        "F1-Score (Spam)",
        "Composite Score",
        "Training Time (s)",
        "TN (Ham->Ham)",
        "FP (Ham->Spam)",
        "FN (Spam->Ham)",
        "TP (Spam->Spam)",
        "Train Samples",
        "Test Samples",
    ])

    for m in report["evaluation_metrics"]:
        cm = m["confusion_matrix"]
        writer.writerow([
            m["model_key"],
            m["model_name"],
            m["algorithm_type"],
            f"{m['accuracy']:.6f}",
            f"{m['precision']:.6f}",
            f"{m['recall']:.6f}",
            f"{m['f1_score']:.6f}",
            f"{m['composite_score']:.6f}",
            f"{m['training_time_sec']:.4f}",
            cm["tn"],
            cm["fp"],
            cm["fn"],
            cm["tp"],
            m["train_samples"],
            m["test_samples"],
        ])

    return output.getvalue()


def _render_confusion_matrices_chart(models: list[dict[str, Any]]) -> bytes | None:
    """Render side-by-side Seaborn confusion matrix heatmaps as PNG bytes for the PDF report."""
    if not models:
        return None

    fig, axes = plt.subplots(1, len(models), figsize=(4.2 * len(models), 3.4), dpi=160)
    if len(models) == 1:
        axes = [axes]

    for ax, m in zip(axes, models):
        cm = m["confusion_matrix"]["matrix"]
        sns.heatmap(
            cm,
            annot=True,
            fmt="d",
            cmap="Blues",
            cbar=False,
            xticklabels=["Ham", "Spam"],
            yticklabels=["Ham", "Spam"],
            ax=ax,
            annot_kws={"size": 11, "weight": "bold"},
        )
        ax.set_title(m["model_name"], fontsize=10, fontweight="bold", pad=8)
        ax.set_xlabel("Predicted", fontsize=9)
        ax.set_ylabel("Actual", fontsize=9)

    plt.tight_layout()
    buf = io.BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf.getvalue()


def generate_report_pdf() -> bytes:
    """Generate a formatted PDF evaluation report using ReportLab."""
    report = get_report_data()
    buf = io.BytesIO()

    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#0B1324"),
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#0F766E"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
    )

    elements: list[Any] = []

    elements.append(Paragraph("SpamShield — Model Evaluation Report", title_style))
    elements.append(Paragraph(f"Generated: {report['generated_at']}", body_style))
    elements.append(Spacer(1, 10))

    # Dataset Info
    ds = report["dataset_information"]
    elements.append(Paragraph("1. Dataset Information", h2_style))
    if ds.get("available"):
        elements.append(Paragraph(
            f"Source: {ds['source']}. Total raw records: {ds['total_records']} "
            f"(Unique after deduplication: {ds['unique_records']}, Duplicates removed: {ds['duplicate_records']}). "
            f"Class distribution: {ds['ham_count']} Ham ({ds['ham_percentage']}%) and "
            f"{ds['spam_count']} Spam ({ds['spam_percentage']}%).",
            body_style,
        ))
    else:
        elements.append(Paragraph("Dataset not loaded.", body_style))

    # Preprocessing
    elements.append(Paragraph("2. Data Preprocessing & Feature Extraction", h2_style))
    for step in report["preprocessing_details"]["steps"]:
        elements.append(Paragraph(f"• {step}", body_style))

    # Evaluation Metrics Table
    elements.append(Paragraph("3. Classifier Performance Comparison", h2_style))
    evals = report["evaluation_metrics"]
    if evals:
        table_data = [["Model", "Accuracy", "Precision", "Recall", "F1-Score", "Time (s)"]]
        for m in evals:
            table_data.append([
                m["model_name"],
                f"{m['accuracy']*100:.2f}%",
                f"{m['precision']*100:.2f}%",
                f"{m['recall']*100:.2f}%",
                f"{m['f1_score']*100:.2f}%",
                f"{m['training_time_sec']:.3f}",
            ])
        tbl = Table(table_data, colWidths=[2.1 * inch, 0.95 * inch, 0.95 * inch, 0.95 * inch, 0.95 * inch, 0.9 * inch])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0B1324")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ALIGN", (1, 0), (-1, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.append(tbl)
        elements.append(Spacer(1, 10))

        chart_bytes = _render_confusion_matrices_chart(evals)
        if chart_bytes:
            elements.append(Paragraph("4. Confusion Matrices", h2_style))
            width = 6.8 * inch
            height = width * (3.4 / (4.2 * len(evals)))
            img = RLImage(io.BytesIO(chart_bytes), width=width, height=height)
            elements.append(img)
    else:
        elements.append(Paragraph("No trained model evaluations available yet.", body_style))

    # Conclusion
    elements.append(Paragraph("5. Conclusion & Model Recommendation", h2_style))
    elements.append(Paragraph(report["conclusion"], body_style))

    doc.build(elements)
    buf.seek(0)
    return buf.getvalue()
