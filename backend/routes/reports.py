from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from backend.services.report_service import (
    generate_report_csv,
    generate_report_pdf,
    get_report_data,
)

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("")
def get_reports():
    try:
        return get_report_data()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/export/csv")
def export_report_csv():
    try:
        csv_data = generate_report_csv()
        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=spamshield_evaluation_report.csv"},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/export/pdf")
def export_report_pdf():
    try:
        pdf_bytes = generate_report_pdf()
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=spamshield_evaluation_report.pdf"},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
