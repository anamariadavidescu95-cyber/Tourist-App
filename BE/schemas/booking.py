from pydantic import BaseModel, Field


class Booking(BaseModel):
    package_id: int
    number_of_people: int = Field(gt=0, description="Number of people must be greater than zero")
