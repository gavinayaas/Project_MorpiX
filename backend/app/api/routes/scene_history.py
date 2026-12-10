
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.routes.auth import get_current_user
from app.db.database import get_db
from app.db.models import SceneVersion, User

router = APIRouter(prefix="/scene-history")


class SceneVersionCreate(BaseModel):
    project_id: str = Field(min_length=1, max_length=255)
    asset_id: str = Field(min_length=1, max_length=255)
    name: str = Field(min_length=1, max_length=100)
    description: str = ""
    version_type: str = Field(default="manual", max_length=30)
    author: str | None = Field(default=None, max_length=100)
    snapshot: dict[str, Any]


class SceneVersionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None
    pinned: bool | None = None


def version_response(version: SceneVersion):
    return {
        "id": version.id,
        "user_id": version.user_id,
        "project_id": version.project_id,
        "asset_id": version.asset_id,
        "name": version.name,
        "description": version.description,
        "version_type": version.version_type,
        "author": version.author,
        "snapshot": version.snapshot,
        "pinned": version.pinned,
        "created_at": version.created_at,
        "updated_at": version.updated_at,
    }


def get_owned_version(
    version_id: str,
    user_id: str,
    db: Session,
):
    version = (
        db.query(SceneVersion)
        .filter(
            SceneVersion.id == version_id,
            SceneVersion.user_id == user_id,
        )
        .first()
    )

    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scene version not found.",
        )

    return version


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_scene_version(
    data: SceneVersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version = SceneVersion(
        user_id=current_user.id,
        project_id=data.project_id.strip(),
        asset_id=data.asset_id.strip(),
        name=data.name.strip(),
        description=data.description,
        version_type=data.version_type,
        author=data.author or current_user.name,
        snapshot=data.snapshot,
    )

    db.add(version)
    db.commit()
    db.refresh(version)

    return version_response(version)


@router.get("/")
def list_scene_versions(
    project_id: str | None = Query(default=None),
    asset_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(SceneVersion).filter(
        SceneVersion.user_id == current_user.id
    )

    if project_id:
        query = query.filter(SceneVersion.project_id == project_id)

    if asset_id:
        query = query.filter(SceneVersion.asset_id == asset_id)

    versions = query.order_by(
        SceneVersion.created_at.desc()
    ).all()

    return {
        "total": len(versions),
        "versions": [version_response(item) for item in versions],
    }


@router.get("/{version_id}")
def get_scene_version(
    version_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version = get_owned_version(version_id, current_user.id, db)
    return version_response(version)


@router.patch("/{version_id}")
def update_scene_version(
    version_id: str,
    data: SceneVersionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version = get_owned_version(version_id, current_user.id, db)
    changes = data.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No changes were provided.",
        )

    for field, value in changes.items():
        setattr(version, field, value.strip() if field == "name" and value else value)

    db.commit()
    db.refresh(version)

    return version_response(version)


@router.delete("/{version_id}")
def delete_scene_version(
    version_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version = get_owned_version(version_id, current_user.id, db)

    db.delete(version)
    db.commit()

    return {"message": "Scene version deleted successfully."}
