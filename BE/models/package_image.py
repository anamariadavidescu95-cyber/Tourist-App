from sqlalchemy import Column, Integer, String, ForeignKey
from database import Base


class PackageImage(Base):
    __tablename__ = "package_images"

    id = Column(Integer, primary_key=True)
    package_id = Column(Integer, ForeignKey("packages.id"), nullable=False)
    url = Column(String, nullable=False)
    position = Column(Integer, default=0)
