from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.models.schemas import HealthResponse
from backend.routes import analysis, dataset, models, predict, reports
from backend.services.dataset_service import is_dataset_available
from backend.services.model_service import get_models_status

app = FastAPI(
    title="SpamShield API",
    description="Intelligent Spam Detection & Model Comparison Platform API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dataset.router)
app.include_router(analysis.router)
app.include_router(models.router)
app.include_router(predict.router)
app.include_router(reports.router)


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    status = get_models_status()
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        dataset_available=is_dataset_available(),
        trained_models_count=status["trained_count"],
    )
