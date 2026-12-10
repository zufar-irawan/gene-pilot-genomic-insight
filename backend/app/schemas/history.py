from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class RingkasanSekuens(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    jumlah_a: int
    jumlah_t: int
    jumlah_g: int
    jumlah_c: int
    konten_at: int
    konten_gc: int
    panjang: int


class RiwayatAnalisisItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    filename: str | None = None
    created_at: datetime
    # Field ringkas yang diambil dari relasi sekuens / deskripsi_sekuens.
    definition: str | None = None
    organism: str | None = None
    accession: str | None = None
    sekuens: RingkasanSekuens | None = None

    @model_validator(mode="before")
    @classmethod
    def ratakan_relasi(cls, data):
        """Ambil definition/organism/panjang dari objek ORM relasi."""
        if isinstance(data, dict):
            return data

        sekuens = getattr(data, "sekuens", None)
        deskripsi = getattr(data, "deskripsi_sekuens", None)

        return {
            "id": getattr(data, "id", None),
            "filename": getattr(data, "filename", None),
            "created_at": getattr(data, "created_at", None),
            "definition": (
                getattr(deskripsi, "definition", None)
                if deskripsi else None
            ),
            "organism": (
                getattr(deskripsi, "organism", None)
                if deskripsi else None
            ),
            "accession": (
                getattr(deskripsi, "accession", None)
                if deskripsi else None
            ),
            "panjang": (
                getattr(sekuens, "panjang", None)
                if sekuens else None
            ),
            "sekuens": sekuens,
        }


class DetailSekuens(RingkasanSekuens):
    sequence_dna: str


class DetailDeskripsiSekuens(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    locus: str
    definition: str
    organism: str
    author: str
    accession: str | None = None


class DetailFilogenetikSekuens(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    accession: str
    spesie: str
    identity: float
    coverage: float
    evalue: float


class DetailFilogenetik(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    newick: str
    pohon: dict
    model: str
    jumlah_sekuens: int
    bootstrap: int
    sekuens: list[DetailFilogenetikSekuens] = Field(default_factory=list)


class DetailAnalisisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    filename: str | None = None
    object_key: str | None = None
    created_at: datetime
    sekuens: DetailSekuens | None = None
    deskripsi_sekuens: DetailDeskripsiSekuens | None = None
    filogenetik: DetailFilogenetik | None = None
    download_url: str | None = None
