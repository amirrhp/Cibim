from fastapi import FastAPI
from .api.routes import router
from .db import Base, engine
from . import models  # noqa: F401  (register tables)

# Dev convenience; production schema changes go through Alembic migrations.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Cibim API", version="0.1.0")
app.include_router(router)
