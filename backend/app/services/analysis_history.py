from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Analisis, Filogenetik
from app.services.common.r2 import generate_download_url


def daftar_analisis(db: Session, user_id: UUID) -> list[Analisis]:
    return list(
        db.scalars(
            select(Analisis)
            .where(Analisis.user_id == user_id)
            .options(
                selectinload(Analisis.sekuens),
                selectinload(Analisis.deskripsi_sekuens),
            )
            .order_by(Analisis.created_at.desc())
        ).all()
    )


def detail_analisis(
    db: Session,
    analisis_id: UUID,
    user_id: UUID,
) -> Analisis:
    analisis = db.scalars(
        select(Analisis)
        .where(
            Analisis.id == analisis_id,
            Analisis.user_id == user_id,
        )
        .options(
            selectinload(Analisis.sekuens),
            selectinload(Analisis.deskripsi_sekuens),
            selectinload(Analisis.filogenetik).selectinload(
                Filogenetik.sekuens
            ),
        )
    ).first()

    if analisis is None:
        raise HTTPException(
            status_code=404,
            detail="Analisis tidak ditemukan",
        )

    return analisis


def buat_download_url(analisis: Analisis) -> str | None:
    if not analisis.object_key:
        return None

    return generate_download_url(
        analisis.object_key,
        filename=analisis.filename,
    )
