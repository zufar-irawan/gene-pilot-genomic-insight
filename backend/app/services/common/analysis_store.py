"""Helper penyimpanan bersama untuk hasil analisis.

Semua operasi database terkait baris ``analisis`` dikumpulkan di sini agar
service lain tidak perlu menduplikasi logika ambil/buat/commit.
"""

from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models import Analisis


def ambil_analisis(
    db: Session,
    analisis_id: UUID | None,
    user_id: UUID,
) -> Analisis | None:
    """Ambil analisis milik user; 404 jika tidak ada atau bukan miliknya."""
    if analisis_id is None:
        return None

    analisis = db.query(Analisis).filter(
        Analisis.id == analisis_id,
        Analisis.user_id == user_id,
    ).first()

    if analisis is None:
        raise HTTPException(
            status_code=404,
            detail="Analisis tidak ditemukan",
        )

    return analisis


def analisis_untuk_hasil(
    db: Session,
    analisis_id: UUID | None,
    user_id: UUID,
) -> Analisis:
    """Pakai analisis yang sudah ada, atau buat baru bila tidak dikirim."""
    analisis = ambil_analisis(db, analisis_id, user_id)
    if analisis is None:
        analisis = Analisis(user_id=user_id)
        db.add(analisis)
        db.flush()  # dapatkan id sebelum menyimpan hasil terkait

    return analisis


def simpan(
    db: Session,
    pesan: str = "Gagal menyimpan hasil analisis",
) -> None:
    """Commit perubahan; rollback dan lempar 500 bila gagal."""
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail=pesan)
