from sqlalchemy import Column, Integer, String, Float, Boolean
from database import Base


class Package(Base):
    __tablename__ = "packages"

    id = Column(Integer, primary_key=True)
    title = Column(String)
    destination = Column(String)
    price = Column(Float)
    description = Column(String)
    available_seats = Column(Integer)
    duration = Column(String)
    image_url = Column(String)
    start_date = Column(String)