"""
SQLAlchemy database models for HealthTrack.
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Integer, DateTime, Index, Boolean
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.sql import func
from sqlalchemy.types import TypeDecorator, CHAR
from app.database import Base


def utc_now() -> datetime:
    """Return current timezone-aware UTC datetime with microsecond precision."""
    return datetime.now(timezone.utc)


class GUID(TypeDecorator):
    """Platform-independent GUID type supporting PostgreSQL UUID and SQLite CHAR(36)."""
    impl = CHAR(36)
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(PG_UUID(as_uuid=True))
        return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        parsed = value if isinstance(value, uuid.UUID) else uuid.UUID(str(value))
        if dialect.name == "postgresql":
            return parsed
        return str(parsed)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        if isinstance(value, uuid.UUID):
            return value
        return uuid.UUID(str(value))


class UTCDateTime(TypeDecorator):
    """Timezone-aware UTC DateTime compatible with both PostgreSQL and SQLite."""
    impl = DateTime(timezone=True)
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(DateTime(timezone=True))
        return dialect.type_descriptor(DateTime(timezone=False))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        else:
            value = value.astimezone(timezone.utc)
        if dialect.name == "postgresql":
            return value
        return value.replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class User(Base):
    """
    Model for storing patient user accounts.
    """
    __tablename__ = "users"

    id = Column(
        GUID(),
        primary_key=True,
        default=uuid.uuid4,
        nullable=False
    )
    
    email = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )
    
    username = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )
    
    full_name = Column(
        String(255),
        nullable=False
    )
    
    hashed_password = Column(
        String(255),
        nullable=False
    )
    
    patient_id = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )
    
    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )
    
    created_at = Column(
        UTCDateTime(),
        nullable=False,
        default=utc_now,
        server_default=func.now()
    )

    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, patient_id={self.patient_id})>"


class SymptomLog(Base):
    """
    Model for storing patient symptom records.
    """
    __tablename__ = "symptom_logs"

    id = Column(
        GUID(),
        primary_key=True,
        default=uuid.uuid4,
        nullable=False
    )
    
    patient_id = Column(
        String(255),
        nullable=False,
        index=True
    )
    
    symptom_description = Column(
        Text,
        nullable=False
    )
    
    severity = Column(
        Integer,
        nullable=False
    )
    
    timestamp = Column(
        UTCDateTime(),
        nullable=False,
        default=utc_now,
        server_default=func.now()
    )

    def __repr__(self):
        return (
            f"<SymptomLog(id={self.id}, patient_id={self.patient_id}, "
            f"severity={self.severity}, timestamp={self.timestamp})>"
        )


Index('idx_patient_timestamp', SymptomLog.patient_id, SymptomLog.timestamp)
