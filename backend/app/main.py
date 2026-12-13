from contextlib import asynccontextmanager
import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.auth import verify_api_token  # noqa: E402
from app.db import (  # noqa: E402
    delete_analysis,
    get_analysis,
    init_db,
    list_analyses,
    save_analysis,
)
from app.pipeline.analyzer import run_analysis  # noqa: E402
from app.pipeline.llm import LLMUnavailable  # noqa: E402
from app.schemas import (  # noqa: E402
    AnalysisResult,
    AnalyzeRequest,
    SavedAnalysisRecord,
    SavedAnalysisSummary,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="BriefReady API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    return {
        "status": "ok",
        "llm_configured": bool(api_key and api_key != "your-key-here"),
    }


@app.post("/api/analyze", response_model=AnalysisResult)
def analyze(req: AnalyzeRequest, _=Depends(verify_api_token)):
    try:
        result = run_analysis(req)
    except LLMUnavailable as e:
        raise HTTPException(status_code=503, detail=str(e))

    analysis_id, created_at = save_analysis(
        project_name=req.project_name,
        category=req.category,
        message=req.message,
        result=result,
    )
    return result.model_copy(update={"id": analysis_id, "created_at": created_at})


@app.get("/api/analyses", response_model=list[SavedAnalysisSummary])
def get_analyses(limit: int = 50, _=Depends(verify_api_token)):
    return list_analyses(limit=max(1, min(limit, 200)))


@app.get("/api/analyses/{analysis_id}", response_model=SavedAnalysisRecord)
def get_analysis_by_id(analysis_id: str, _=Depends(verify_api_token)):
    record = get_analysis(analysis_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    return record


@app.delete("/api/analyses/{analysis_id}")
def remove_analysis(analysis_id: str, _=Depends(verify_api_token)):
    deleted = delete_analysis(analysis_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    return {"deleted": True, "id": analysis_id}
