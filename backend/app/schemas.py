"""
Pydantic schemas for request validation and response serialization.
"""
from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field, field_validator


# User/Auth Schemas
class UserCreate(BaseModel):
    """Schema for user registration."""
    email: str = Field(..., min_length=3, description="User email address")
    username: str = Field(..., min_length=3, max_length=50, description="Username")
    full_name: str = Field(..., min_length=1, max_length=255, description="Full name")
    password: str = Field(..., min_length=6, description="Password (min 6 characters)")

    @field_validator('email', 'username', 'full_name')
    @classmethod
    def validate_not_empty_after_strip(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError('Field cannot be empty or contain only whitespace')
        return v.strip()


class UserLogin(BaseModel):
    """Schema for user login."""
    username: str = Field(..., description="Username")
    password: str = Field(..., description="Password")


class UserResponse(BaseModel):
    """Schema for user response."""
    id: UUID
    email: str
    username: str
    full_name: str
    patient_id: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    """Schema for JWT token response."""
    access_token: str
    token_type: str


class TokenData(BaseModel):
    """Schema for token data."""
    username: Optional[str] = None


# Symptom Schemas
class SymptomCreate(BaseModel):
    """
    Schema for creating a new symptom entry.
    """
    symptom_description: str = Field(..., min_length=1, description="Description of the symptom")
    severity: int = Field(..., ge=1, le=10, description="Severity rating from 1 to 10")

    @field_validator('symptom_description')
    @classmethod
    def validate_not_empty_after_strip(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError('Field cannot be empty or contain only whitespace')
        return v.strip()

    @field_validator('severity')
    @classmethod
    def validate_severity_integer(cls, v: int) -> int:
        if not isinstance(v, int) or isinstance(v, bool):
            raise ValueError('Severity must be an integer')
        return v


class SymptomResponse(BaseModel):
    """
    Schema for symptom entry responses.
    """
    id: UUID
    patient_id: str
    symptom_description: str
    severity: int
    timestamp: datetime

    model_config = {"from_attributes": True}


class AnalyticsResponse(BaseModel):
    """
    Schema for daily symptom analytics.
    """
    date: str = Field(..., description="Date in YYYY-MM-DD format")
    average_severity: float = Field(..., description="Average severity for the day")


class HealthResponse(BaseModel):
    """
    Schema for health check endpoint response.
    """
    status: str
    database: str
    message: Optional[str] = None
