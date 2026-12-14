from fastapi import APIRouter, HTTPException, Query

from backend.ml.preprocessing import DatasetNotFoundError
from backend.services.analysis_service import get_analysis_overview, get_word_frequency

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])


@router.get("/overview")
def analysis_overview():
    try:
        return get_analysis_overview()
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/word-frequency")
def analysis_word_frequency(top_n: int = Query(default=15, ge=5, le=40)):
    try:
        return get_word_frequency(top_n=top_n)
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
