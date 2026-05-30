"""
Profile router — user profile management and password change.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.security import get_current_user
from backend.models.models import User
from backend.schemas.schemas import UserResponse, UserUpdateRequest, PasswordChangeRequest
from backend.services.auth_service import verify_password, hash_password

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=UserResponse)
def get_profile(user: User = Depends(get_current_user)):
    return UserResponse.model_validate(user)


@router.put("", response_model=UserResponse)
def update_profile(
    req: UserUpdateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if req.name is not None:
        user.name = req.name.strip()
    if req.institution is not None:
        user.institution = req.institution.strip()

    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


@router.put("/password")
def change_password(
    req: PasswordChangeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not verify_password(req.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if req.current_password == req.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )

    user.password_hash = hash_password(req.new_password)
    db.commit()
    return {"message": "Password changed successfully."}
