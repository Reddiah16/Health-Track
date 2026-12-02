"""
CRUD operations and database queries for HealthTrack.
"""
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from app.models import SymptomLog, User
from app.schemas import SymptomCreate, UserCreate
from app.auth import get_password_hash
import uuid


# User CRUD operations
def create_user(db: Session, user: UserCreate) -> User:
    """
    Create a new user account.
    """
    try:
        # Generate unique patient ID
        patient_id = f"PAT{str(uuid.uuid4())[:8].upper()}"
        
        db_user = User(
            email=user.email,
            username=user.username,
            full_name=user.full_name,
            hashed_password=get_password_hash(user.password),
            patient_id=patient_id,
            is_active=True
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    except Exception as e:
        db.rollback()
        raise e


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    """Get user by email."""
    return db.query(User).filter(User.email == email).first()


def get_user_by_username(db: Session, username: str) -> Optional[User]:
    """Get user by username."""
    return db.query(User).filter(User.username == username).first()


def get_user_by_patient_id(db: Session, patient_id: str) -> Optional[User]:
    """Get user by patient ID."""
    return db.query(User).filter(User.patient_id == patient_id).first()


# Symptom CRUD operations
def create_symptom(db: Session, symptom: SymptomCreate, patient_id: str) -> SymptomLog:
    """
    Create a new symptom log entry in the database.
    """
    try:
        db_symptom = SymptomLog(
            patient_id=patient_id,
            symptom_description=symptom.symptom_description,
            severity=symptom.severity
        )
        db.add(db_symptom)
        db.commit()
        db.refresh(db_symptom)
        return db_symptom
    except Exception as e:
        db.rollback()
        raise e


def get_patient_symptoms(db: Session, patient_id: str) -> List[SymptomLog]:
    """
    Retrieve all symptom logs for a specific patient, ordered by timestamp ascending.
    """
    return (
        db.query(SymptomLog)
        .filter(SymptomLog.patient_id == patient_id)
        .order_by(SymptomLog.timestamp.asc(), SymptomLog.id.asc())
        .all()
    )


def get_patient_analytics(db: Session, patient_id: str, days: int = 30) -> List[dict]:
    """
    Calculate daily average symptom severity for a patient over the specified period.
    """
    threshold_date = datetime.now(timezone.utc) - timedelta(days=days)
    dialect_name = db.bind.dialect.name if db.bind is not None else None

    if dialect_name == "sqlite":
        date_expr = func.date(SymptomLog.timestamp)
    else:
        date_expr = cast(SymptomLog.timestamp, Date)

    results = (
        db.query(
            date_expr.label('date'),
            func.avg(SymptomLog.severity).label('average_severity')
        )
        .filter(
            SymptomLog.patient_id == patient_id,
            SymptomLog.timestamp >= threshold_date
        )
        .group_by(date_expr)
        .order_by(date_expr.asc())
        .all()
    )

    return [
        {
            'date': result.date.strftime('%Y-%m-%d') if hasattr(result.date, 'strftime') else str(result.date),
            'average_severity': round(float(result.average_severity), 2)
        }
        for result in results
    ]


def check_database_health(db: Session) -> bool:
    """
    Perform a lightweight database health check.
    """
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
