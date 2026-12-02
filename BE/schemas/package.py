from pydantic import BaseModel, Field

class Package(BaseModel):
    title: str
    destination: str
    price: float = Field(gt=0, description="Price must be greater than zero")
    description: str
    available_seats: int = Field(ge=0, description="Available seats must be greater than or equal to zero")
    duration: str
    image_url: str = Field(..., description="URL of the package image")
    start_date: str = Field(..., description="Start date of the package in YYYY-MM-DD format")