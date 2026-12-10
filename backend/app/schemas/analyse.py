from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, model_validator


class BlastHsp(BaseModel):
    """Field HSP yang dipakai untuk menyaring hit dan menyusun alignment."""

    model_config = ConfigDict(from_attributes=True)

    identities: int
    align_length: int
    query_start: int
    query_end: int
    expect: float
    sbjct: str


class BlastAlignment(BaseModel):
    """Satu hit BLAST; field lain dari respons /deskripsi diabaikan."""

    model_config = ConfigDict(from_attributes=True)

    hit_id: str = ""
    hit_def: str = ""
    accession: str | None = None
    hsps: list[BlastHsp] = Field(min_length=1)

    @model_validator(mode="after")
    def lengkapi_accession(self):
        # Alignment dari NCBIXML tidak selalu punya atribut accession.
        if not self.accession:
            bagian = [b for b in self.hit_id.split("|") if b]
            self.accession = bagian[-1] if bagian else self.hit_id
        return self


class BlastRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    query_length: int
    alignments: list[BlastAlignment] = Field(default_factory=list)


class AnalisisAtgcResponse(BaseModel):
    analisis_id: UUID
    jumlah_a: int
    jumlah_t: int
    jumlah_g: int
    jumlah_c: int
    panjang_dna: int
    gc_konten: float
    at_konten: float
    dna: str


class DeskripsiRequest(BaseModel):
    dna: str = Field(min_length=1)
    # Bila diisi, hasil deskripsi disimpan ke analisis yang sama dengan /analisis_atgc.
    analisis_id: UUID | None = None


class DeskripsiResponse(BaseModel):
    analisis_id: UUID
    LOCUS: str
    Definition: str
    Accession: str
    Organism: str
    Authors: str
    # Sama dengan skema input /pohon agar hasil /deskripsi bisa langsung diteruskan.
    Blast_Record: BlastRecord


class PohonRequest(BaseModel):
    dna: str = Field(min_length=1)
    # Bila diisi, hasil pohon disimpan ke analisis yang sama.
    analisis_id: UUID | None = None
    # Menerima "blast_records" (sesuai frontend) maupun "blast_record".
    blast_records: BlastRecord = Field(
        validation_alias=AliasChoices("blast_records", "blast_record")
    )


class LiteraturRequest(BaseModel):
    # Pipeline frontend meneruskan Blast_Record dari respons /deskripsi.
    blast_records: BlastRecord | None = Field(
        default=None,
        validation_alias=AliasChoices(
            "blast_records",
            "blast_record",
            "Blast_Record",
        ),
    )
    # Fallback (dipakai saat membuka riwayat) dan metadata opsional.
    accession: str | None = Field(
        default=None,
        validation_alias=AliasChoices("accession", "Accession"),
    )
    definition: str | None = Field(
        default=None,
        validation_alias=AliasChoices("definition", "Definition"),
    )
    organism: str | None = Field(
        default=None,
        validation_alias=AliasChoices("organism", "Organism"),
    )
    analisis_id: UUID | None = None
    retmax: int = Field(default=10, ge=1, le=100)

    @model_validator(mode="after")
    def lengkapi_dari_blast(self):
        """Ambil accession hit terbaik bila hanya blast_records yang dikirim."""
        if self.blast_records is not None and not self.accession:
            for alignment in self.blast_records.alignments:
                if alignment.accession:
                    self.accession = alignment.accession
                    break

        if not self.accession:
            raise ValueError("blast_records atau accession wajib diisi")

        return self
