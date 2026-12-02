from database import SessionLocal
from models.package import Package

db = SessionLocal()

packages = [
    Package(
        title="Santorini Escape",
        destination="Greece",
        price=1200,
        description="Enjoy a 7-day luxury vacation in Santorini.",
        available_seats=20,
        duration="7 days",
        image_url="/images/santorini.jpg",
        start_date="2026-10-20"
    ),
    Package(
        title="Rome City Break",
        destination="Italy",
        price=850,
        description="Discover Rome's history and culture.",
        available_seats=15,
        duration="4 days",
        image_url="/images/rome.jpg",
        start_date="2026-11-24"
    ),
    Package(
        title="Barcelona Experience",
        destination="Spain",
        price=950,
        description="Explore Barcelona's architecture and beaches.",
        available_seats=25,
        duration="5 days",
        image_url="/images/barcelona.jpg",
        start_date="2026-12-10"
    ),
    Package(
        title="Paris Getaway",
        destination="France",
        price=1100,
        description="Visit the city of lights and romance.",
        available_seats=18,
        duration="5 days",
        image_url="/images/paris.jpg",
        start_date="2026-10-20"
    ),
    Package(
        title="Bali Adventure",
        destination="Indonesia",
        price=1800,
        description="Tropical beaches, culture, and relaxation.",
        available_seats=30,
        duration="10 days",
        image_url="/images/bali.jpg",
        start_date="2026-11-20"
    ),
    Package(
        title="Swiss Alps Retreat",
        destination="Switzerland",
        price=2200,
        description="Mountain views and luxury accommodation.",
        available_seats=12,
        duration="7 days",
        image_url="/images/switzerland.jpg",
        start_date="2027-01-09"
    ),
]

for package in packages:
    db.add(package)

db.commit()

print(f"{len(packages)} packages inserted successfully.")

db.close()