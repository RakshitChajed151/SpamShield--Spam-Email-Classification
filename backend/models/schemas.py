from typing import Literal, Optional
from pydantic import BaseModel, Field


class TrainRequest(BaseModel):
    model_key: Literal["naive_bayes", "logistic_regression", "svm"] = Field(
        ..., description="Identifier of the classifier to train."
    )


class PredictRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000, description="SMS text to classify.")
    model_key: Literal["naive_bayes", "logistic_regression", "svm"] = Field(
        default="logistic_regression",
        description="Trained classifier to use for prediction.",
    )


class EmailPredictRequest(BaseModel):
    subject: str = Field(default="", max_length=500, description="Email subject line.")
    sender: str = Field(default="", max_length=320, description="Optional sender email address.")
    body: str = Field(..., min_length=1, max_length=20000, description="Email body content.")
    model_key: Literal["naive_bayes", "logistic_regression", "svm"] = Field(
        default="logistic_regression",
        description="Primary trained classifier to use for email prediction.",
    )


class HealthResponse(BaseModel):
    status: str
    app_name: str
    dataset_available: bool
    trained_models_count: int
