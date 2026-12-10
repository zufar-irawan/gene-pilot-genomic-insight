"""add accession to deskripsi_sekuens

Revision ID: 0003_add_accession_to_deskripsi
Revises: b8f7949a30bb
Create Date: 2026-12-10
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "0003_add_accession_to_deskripsi"
down_revision: Union[str, Sequence[str], None] = "b8f7949a30bb"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "deskripsi_sekuens",
        sa.Column("accession", sa.String(length=64), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("deskripsi_sekuens", "accession")
