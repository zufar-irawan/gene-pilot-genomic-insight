from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class Analisis(Base):
    __tablename__ = "analisis"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    filename: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )
    object_key: Mapped[str | None] = mapped_column(
        String(1024),
        nullable=True,
    )

    user: Mapped["User"] = relationship(back_populates="analyses")
    deskripsi_sekuens: Mapped["DeskripsiSekuens | None"] = relationship(
        back_populates="analisis",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
    sekuens: Mapped["Sekuens | None"] = relationship(
        back_populates="analisis",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
    filogenetik: Mapped["Filogenetik | None"] = relationship(
        back_populates="analisis",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )


class DeskripsiSekuens(Base):
    __tablename__ = "deskripsi_sekuens"
    __table_args__ = (
        UniqueConstraint("analisis_id", name="uq_deskripsi_sekuens_analisis_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    analisis_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("analisis.id", ondelete="CASCADE"),
        nullable=False,
    )
    locus: Mapped[str] = mapped_column(String(255), nullable=False)
    definition: Mapped[str] = mapped_column(String(1024), nullable=False)
    organism: Mapped[str] = mapped_column(String(255), nullable=False)
    author: Mapped[str] = mapped_column(String(1024), nullable=False)
    # Disimpan agar riwayat dapat meminta ulang literatur terbaru.
    accession: Mapped[str | None] = mapped_column(String(64), nullable=True)

    analisis: Mapped["Analisis"] = relationship(back_populates="deskripsi_sekuens")


class Sekuens(Base):
    __tablename__ = "sekuens"
    __table_args__ = (
        UniqueConstraint("analisis_id", name="uq_sekuens_analisis_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    analisis_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("analisis.id", ondelete="CASCADE"),
        nullable=False,
    )
    jumlah_a: Mapped[int] = mapped_column(Integer, nullable=False)
    jumlah_t: Mapped[int] = mapped_column(Integer, nullable=False)
    jumlah_g: Mapped[int] = mapped_column(Integer, nullable=False)
    jumlah_c: Mapped[int] = mapped_column(Integer, nullable=False)
    # Service mengembalikan float (persen); bulatkan sebelum menyimpan.
    konten_at: Mapped[int] = mapped_column(Integer, nullable=False)
    konten_gc: Mapped[int] = mapped_column(Integer, nullable=False)
    panjang: Mapped[int] = mapped_column(Integer, nullable=False)
    sequence_dna: Mapped[str] = mapped_column(Text, nullable=False)

    analisis: Mapped["Analisis"] = relationship(back_populates="sekuens")


class Filogenetik(Base):
    __tablename__ = "filogenetik"
    __table_args__ = (
        UniqueConstraint("analisis_id", name="uq_filogenetik_analisis_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    analisis_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("analisis.id", ondelete="CASCADE"),
        nullable=False,
    )
    newick: Mapped[str] = mapped_column(Text, nullable=False)
    pohon: Mapped[dict] = mapped_column(JSONB, nullable=False)
    model: Mapped[str] = mapped_column(String(64), nullable=False)
    jumlah_sekuens: Mapped[int] = mapped_column(Integer, nullable=False)
    bootstrap: Mapped[int] = mapped_column(Integer, nullable=False, default=1000)

    analisis: Mapped["Analisis"] = relationship(back_populates="filogenetik")
    sekuens: Mapped[list["FilogenetikSekuens"]] = relationship(
        back_populates="filogenetik",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class FilogenetikSekuens(Base):
    __tablename__ = "filogenetik_sekuens"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    filogenetik_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("filogenetik.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    accession: Mapped[str] = mapped_column(String(64), nullable=False)
    spesie: Mapped[str] = mapped_column(String(255), nullable=False)
    identity: Mapped[float] = mapped_column(Float, nullable=False)
    coverage: Mapped[float] = mapped_column(Float, nullable=False)
    evalue: Mapped[float] = mapped_column(Float, nullable=False)

    filogenetik: Mapped["Filogenetik"] = relationship(back_populates="sekuens")

