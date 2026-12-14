from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

from backend.ml.preprocessing import DatasetNotFoundError
from backend.services.dataset_service import (
    download_uci_dataset,
    export_dataset_csv,
    get_dataset_messages,
    get_dataset_summary,
)

router = APIRouter(prefix="/api/dataset", tags=["Dataset"])


@router.get("/summary")
def dataset_summary():
    try:
        return get_dataset_summary()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/download")
def dataset_download():
    try:
        return download_uci_dataset()
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to download UCI SMS Spam Collection dataset: {exc}",
        ) from exc


@router.get("/messages")
def dataset_messages(
    search: Optional[str] = Query(default=None),
    label: Optional[str] = Query(default=None, pattern="^(spam|ham|all)?$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=5, le=100),
    deduplicate: bool = Query(default=False),
):
    try:
        label_filter = None if label in (None, "all", "") else label
        return get_dataset_messages(
            search=search,
            label_filter=label_filter,
            page=page,
            page_size=page_size,
            deduplicate=deduplicate,
        )
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/export")
def dataset_export(
    search: Optional[str] = Query(default=None),
    label: Optional[str] = Query(default=None),
):
    try:
        label_filter = None if label in (None, "all", "") else label
        csv_content = export_dataset_csv(search=search, label_filter=label_filter)
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=sms_spam_collection.csv"},
        )
    except DatasetNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
