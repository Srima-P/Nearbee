import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

import admin, auth, businesses, owner, reviews

os.makedirs("uploads", exist_ok=True)
app = FastAPI(title="Nearbee API")

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

for module in (auth, businesses, owner, reviews, admin):
    app.include_router(module.router)