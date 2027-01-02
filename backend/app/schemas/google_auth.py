
from pydantic import BaseModel, Field


class GoogleLoginRequest(BaseModel):

    credential: str = Field(
        min_length=1,
        max_length=10000,
    )


class GoogleLinkRequest(BaseModel):

    credential: str = Field(
        min_length=1,
        max_length=10000,
    )

    password: str = Field(
        min_length=1,
        max_length=128,
    )
