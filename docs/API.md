# Shared API
Base URL: VITE_API_BASE_URL (default http://localhost:8000).
GET /api/health; POST /api/generate (multipart image field); GET /api/status/{job_id}; GET /api/models/{job_id}; GET /api/download/{job_id}/{format}.
Generation returns job_id and status. Status includes queued/processing/completed/failed, stage, model_url, error. Additional contracts require team agreement. Backend must allow the frontend origin via CORS.
