from fastapi import APIRouter, HTTPException

from backend.ml.predict import ModelNotTrainedError
from backend.models.schemas import EmailPredictRequest, PredictRequest
from backend.services.model_service import run_email_prediction, run_prediction

router = APIRouter(prefix="/api", tags=["Prediction"])


@router.post("/predict")
def predict(payload: PredictRequest):
    try:
        return run_prediction(message=payload.message, model_key=payload.model_key)
    except ModelNotTrainedError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/predict/email")
def predict_email(payload: EmailPredictRequest):
    try:
        return run_email_prediction(
            subject=payload.subject,
            sender=payload.sender,
            body=payload.body,
            model_key=payload.model_key,
        )
    except ModelNotTrainedError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
