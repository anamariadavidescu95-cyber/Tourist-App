from pydantic import BaseModel

class FavoriteCreate(BaseModel):
    package_id: int
