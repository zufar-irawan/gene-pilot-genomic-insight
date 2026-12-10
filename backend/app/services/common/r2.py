import uuid
from pathlib import Path

import boto3

from app.config import settings

s3_client = boto3.client(
    service_name="s3",
    endpoint_url=settings.R2_ENDPOINT_URL,
    aws_access_key_id=settings.R2_ACCESS_KEY_ID,
    aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
    region_name="auto",
)


def buat_object_key(user_id, filename: str) -> str:
    """Buat object key unik di folder user: <user_id>/uploads/<uuid>.<ext>."""
    ekstensi = Path(filename).suffix.lower() or ".fasta"
    return f"{user_id}/uploads/{uuid.uuid4()}{ekstensi}"


def upload_fasta(file, filename: str, user_id) -> tuple[str, str]:
    """Upload file FASTA ke folder user di R2 dan kembalikan (filename, object_key)."""
    # Buang path direktori (termasuk format Windows) dari nama file.
    nama = Path(filename.replace("\\", "/")).name or "input.fasta"
    object_key = buat_object_key(user_id, nama)
    upload_file(file, object_key, "text/plain")
    return nama, object_key


def upload_file(file, object_key: str, content_type: str):
    s3_client.upload_fileobj(
        file,
        settings.R2_BUCKET_NAME,
        object_key,
        ExtraArgs={
            "ContentType": content_type
        }
    )

    return object_key


def delete_file(object_key: str):
    s3_client.delete_object(
        Bucket=settings.R2_BUCKET_NAME,
        Key=object_key
    )


def download_file(object_key: str):
    return s3_client.get_object(
        Bucket=settings.R2_BUCKET_NAME,
        Key=object_key
    )


def generate_download_url(
    object_key: str,
    expires_in: int = 3600,
    filename: str | None = None,
):
    params = {
        "Bucket": settings.R2_BUCKET_NAME,
        "Key": object_key,
    }

    # Supaya file terunduh dengan nama asli, bukan UUID dari object key.
    if filename:
        nama = Path(filename.replace("\\", "/")).name.replace('"', "_")
        params["ResponseContentDisposition"] = (
            f'attachment; filename="{nama}"'
        )

    return s3_client.generate_presigned_url(
        "get_object",
        Params=params,
        ExpiresIn=expires_in
    )
