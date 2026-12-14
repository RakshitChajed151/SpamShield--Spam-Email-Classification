from fastapi import APIRouter, HTTPException

from backend.ml.preprocessing import DatasetNotFoundError
from backend.models.schemas import TrainRequest
from backend.services.model_service import (
    get_models_comparison,
    get_models_status,
    train_all_models,
    train_single_model,
)

router = APIRouter(prefix="/api/models", tags=["Models"])


@router.get("/status")
def models_status():
    try:
        return get_models_status()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/train")
def models_train(payload: TrainRequest):
    try:
        return train_single_model(payload.model_key)
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/train-all")
def models_train_all():
    try:
        return train_all_models()
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/compare")
def models_compare():
    try:
        return get_models_comparison()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
