from io import StringIO
from fastapi import UploadFile
from Bio import SeqIO

async def fasta_parser(fasta_file: UploadFile) -> str:
    content = await fasta_file.read()

    fasta_content = content.decode("utf-8")

    records = SeqIO.parse(
        StringIO(fasta_content),
        "fasta"
    )

    sequences = "".join(
        str(record.seq)
        for record in records
    )

    return sequences