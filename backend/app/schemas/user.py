from uuid import UUID
from datetime import datetime

from pydantic import AliasChoices, BaseModel, EmailStr, ConfigDict, Field

class UserRegister(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    # Terima "email" (JSON aplikasi) maupun "username" (format OAuth2).
    email: EmailStr = Field(validation_alias=AliasChoices("email", "username"))
    password: str

class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    created_at: datetime
    model_config = ConfigDict(from_attributes = True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str