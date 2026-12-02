"""
API routes for symptom management.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import SymptomCreate, SymptomResponse
from app.crud import create_symptom, get_patient_symptoms
from app.auth import get_current_active_user
from app.models import User

router = APIRouter(prefix="/api/symptoms", tags=["symptoms"])


@router.post("", response_model=SymptomResponse, status_code=status.HTTP_201_CREATED)
def create_symptom_entry(
    symptom: SymptomCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Create a new symptom entry for the authenticated user.
    
    Requires authentication. The symptom will be associated with the logged-in patient.
    """
    try:
        db_symptom = create_symptom(db, symptom, current_user.patient_id)
        return db_symptom
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while creating the symptom entry"
        )


@router.get("/my-history", response_model=List[SymptomResponse])
def get_my_symptom_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve symptom history for the authenticated user.
    
    Returns all symptom logs for the logged-in patient in chronological order.
    """
    try:
        symptoms = get_patient_symptoms(db, current_user.patient_id)
        return symptoms
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving symptom history"
        )


@router.get("/{patient_id}", response_model=List[SymptomResponse])
def get_patient_symptom_history(
    patient_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve all symptom logs for the authenticated patient.
    """
    if patient_id != current_user.patient_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access another patient's symptom history"
        )
    try:
        symptoms = get_patient_symptoms(db, patient_id)
        return symptoms
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving symptom history"
        )
