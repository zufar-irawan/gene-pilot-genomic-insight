"""create analysis tables

Revision ID: 0002_create_analysis_tables
Revises: 0001_create_users
Create Date: 2026-12-10
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0002_create_analysis_tables"
down_revision: Union[str, None] = "0001_create_users"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "analisis",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_analisis_user_id"), "analisis", ["user_id"], unique=False)

    op.create_table(
        "deskripsi_sekuens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("analisis_id", sa.Uuid(), nullable=False),
        sa.Column("locus", sa.String(length=255), nullable=False),
        sa.Column("definition", sa.String(length=1024), nullable=False),
        sa.Column("organism", sa.String(length=255), nullable=False),
        sa.Column("author", sa.String(length=1024), nullable=False),
        sa.ForeignKeyConstraint(
            ["analisis_id"],
            ["analisis.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "analisis_id",
            name="uq_deskripsi_sekuens_analisis_id",
        ),
    )

    op.create_table(
        "sekuens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("analisis_id", sa.Uuid(), nullable=False),
        sa.Column("jumlah_a", sa.Integer(), nullable=False),
        sa.Column("jumlah_t", sa.Integer(), nullable=False),
        sa.Column("jumlah_g", sa.Integer(), nullable=False),
        sa.Column("jumlah_c", sa.Integer(), nullable=False),
        sa.Column("konten_at", sa.Integer(), nullable=False),
        sa.Column("konten_gc", sa.Integer(), nullable=False),
        sa.Column("panjang", sa.Integer(), nullable=False),
        sa.Column("sequence_dna", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(
            ["analisis_id"],
            ["analisis.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "analisis_id",
            name="uq_sekuens_analisis_id",
        ),
    )

    op.create_table(
        "filogenetik",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("analisis_id", sa.Uuid(), nullable=False),
        sa.Column("newick", sa.Text(), nullable=False),
        sa.Column("pohon", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("model", sa.String(length=64), nullable=False),
        sa.Column("jumlah_sekuens", sa.Integer(), nullable=False),
        sa.Column("bootstrap", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["analisis_id"],
            ["analisis.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "analisis_id",
            name="uq_filogenetik_analisis_id",
        ),
    )

    op.create_table(
        "filogenetik_sekuens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("filogenetik_id", sa.Uuid(), nullable=False),
        sa.Column("accession", sa.String(length=64), nullable=False),
        sa.Column("spesie", sa.String(length=255), nullable=False),
        sa.Column("identity", sa.Float(), nullable=False),
        sa.Column("coverage", sa.Float(), nullable=False),
        sa.Column("evalue", sa.Float(), nullable=False),
        sa.ForeignKeyConstraint(
            ["filogenetik_id"],
            ["filogenetik.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_filogenetik_sekuens_filogenetik_id"),
        "filogenetik_sekuens",
        ["filogenetik_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_filogenetik_sekuens_filogenetik_id"),
        table_name="filogenetik_sekuens",
    )
    op.drop_table("filogenetik_sekuens")

    op.drop_table("filogenetik")
    op.drop_table("sekuens")
    op.drop_table("deskripsi_sekuens")

    op.drop_index(op.f("ix_analisis_user_id"), table_name="analisis")
    op.drop_table("analisis")
