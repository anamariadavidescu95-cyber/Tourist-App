from pydantic import BaseModel, Field

class User(BaseModel):
    username: str
    first_name: str
    last_name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    identifier: str
    password: str