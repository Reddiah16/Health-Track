"""
API routes for symptom analytics.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import AnalyticsResponse
from app.crud import get_patient_analytics
from app.auth import get_current_active_user
from app.models import User

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/my-analytics", response_model=List[AnalyticsResponse])
def get_my_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve daily analytics for the authenticated user.
    
    Returns average symptom severity per day for the last 30 days.
    """
    try:
        analytics = get_patient_analytics(db, current_user.patient_id, days=30)
        return analytics
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while calculating analytics"
        )


@router.get("/{patient_id}", response_model=List[AnalyticsResponse])
def get_patient_analytics_endpoint(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve daily analytics for the authenticated patient.
    """
    if patient_id != current_user.patient_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access another patient's analytics"
        )
    try:
        analytics = get_patient_analytics(db, patient_id, days=30)
        return analytics
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while calculating analytics"
        )
