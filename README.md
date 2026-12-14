# SpamShield — Intelligent Spam Detection & Model Comparison Platform

A full-stack Machine Learning analytics web application built with **React (Vite + Tailwind CSS + Recharts)**, **FastAPI**, and **Scikit-learn**. SpamShield performs exploratory data analysis on the UCI SMS Spam Collection dataset, trains and compares three NLP classifiers using a data-leakage-free TF-IDF pipeline, and provides real-time spam classification with token-level explanations and PDF/CSV reporting.

---

## Features

- **Analytics Dashboard**: Real-time KPIs, Spam vs. Ham distribution donut & bar charts, grouped classifier performance chart, top spam words, model leaderboard, and recent activity feed.
- **Dataset Explorer**: Load/download the UCI SMS Spam Collection dataset, search, filter by `ham`/`spam`, inspect character/word lengths, paginate, and export filtered CSVs.
- **Data Analysis (EDA)**: Message length distributions, spam vs. ham length comparisons (mean, median, 90th percentile), and top spam/ham word frequencies via Pandas.
- **Model Training Pipeline**: Train **Multinomial Naive Bayes**, **Logistic Regression**, and **Support Vector Machine (SVM)** individually or together. Uses a stratified 80/20 split and fits `TfidfVectorizer` inside a `scikit-learn` `Pipeline` on training data only to prevent data leakage. Models and evaluation results are persisted to disk.
- **Model Comparison**: Side-by-side metrics table, grouped bar chart, individual confusion matrices (TN, FP, FN, TP), per-class classification reports, and composite model selection balancing F1-score, spam recall, and accuracy.
- **Real-Time Spam Detector**: Interactive message classifier with probability scores, explanation, influential vocabulary terms, and one-click test examples.
- **Reports**: Structured evaluation report with one-click **PDF** (ReportLab + Seaborn confusion matrix heatmaps) and **CSV** downloads.

---

## Project Structure

```text
Spam(Micro-Project)/
├── backend/
│   ├── main.py                  # FastAPI application entrypoint
│   ├── config.py                # Pydantic settings & paths
│   ├── ml/
│   │   ├── preprocessing.py     # Dataset loader, text cleaning, deduplication
│   │   ├── train.py             # TF-IDF + classifier Pipeline training & persistence
│   │   ├── evaluate.py          # Metrics, confusion matrix & composite model selection
│   │   └── predict.py           # Real-time inference & token contribution explainer
│   ├── models/
│   │   └── schemas.py           # Pydantic request/response schemas
│   ├── routes/                  # FastAPI routers (dataset, analysis, models, predict, reports)
│   ├── services/                # Business logic & PDF/CSV report generation
│   ├── data/                    # UCI SMSSpamCollection dataset location
│   ├── saved_models/            # Persisted .joblib pipelines & evaluation_results.json
│   └── reports/                 # Generated report artifacts
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── api/client.js        # Backend REST API client
│       ├── components/          # Sidebar, TopBar, DatasetMissingBanner
│       └── pages/               # Dashboard, DatasetExplorer, DataAnalysis, ModelTraining,
│                                # ModelComparison, SpamDetector, Reports, Settings
├── requirements.txt
├── .env.example
└── .gitignore
```

---

## Setup & Installation

### 1. Backend Setup (Python + FastAPI)

Create and activate a virtual environment from the project root:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn backend.main:app --reload --port 8000
```

API docs will be available at `http://localhost:8000/docs`.

### 2. Frontend Setup (React + Vite)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Loading the UCI SMS Spam Collection Dataset

You can load the dataset in either of two ways:

1. **In-App Download (Recommended)**: Click **Download UCI Dataset** in the Dashboard, Dataset Explorer, or Settings page. The backend downloads `smsspamcollection.zip` from the UCI Machine Learning Repository and extracts `SMSSpamCollection` into `backend/data/SMSSpamCollection`.
2. **Manual Placement**: Download the dataset from [UCI SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) and place the `SMSSpamCollection` file inside `backend/data/`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, dataset availability, and trained model count |
| `GET` | `/api/dataset/summary` | Dataset metadata, record counts, and class percentages |
| `POST` | `/api/dataset/download` | Download and extract the UCI SMS Spam Collection dataset |
| `GET` | `/api/dataset/messages` | Searchable, filterable, paginated dataset records |
| `GET` | `/api/dataset/export` | Export filtered dataset records as CSV |
| `GET` | `/api/analysis/overview` | EDA class distribution & message length statistics |
| `GET` | `/api/analysis/word-frequency` | Top-N most frequent spam and ham words |
| `GET` | `/api/models/status` | Training status (`not_trained`, `training`, `trained`) & recent activity |
| `POST` | `/api/models/train` | Train a single classifier (`naive_bayes`, `logistic_regression`, `svm`) |
| `POST` | `/api/models/train-all` | Train all three classifiers sequentially |
| `GET` | `/api/models/compare` | Comparison metrics, confusion matrices, and best model selection |
| `POST` | `/api/predict` | Classify a message with probability and influential terms |
| `GET` | `/api/reports` | Full structured evaluation report JSON |
| `GET` | `/api/reports/export/csv` | Download evaluation metrics as CSV |
| `GET` | `/api/reports/export/pdf` | Download formatted evaluation report as PDF |
