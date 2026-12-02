from fastapi import FastAPI, HTTPException, Security
from database import ensure_schema
from deps import security, get_db, get_current_user_id, get_admin_user_id
from admin import router as admin_router
from models.booking import Booking
from models.package import Package
from models.package_image import PackageImage
from models.contact_message import ContactMessage
from schemas.contact import ContactCreate
from models.user import User
from schemas.booking import Booking as BookingSchema
from schemas.package import Package as PackageSchema
from schemas.user import User as UserSchema
from schemas.user import LoginRequest as LoginRequestSchema
from fastapi.params import Depends
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from security import hash_password
from sqlalchemy import or_
from security import (verify_password, create_access_token, verify_token)
from fastapi.security import HTTPBearer
from models.favorite import Favorite
from schemas.favorite import FavoriteCreate
from schemas.chat import ChatRequest, ChatResponse
import llm


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
app.include_router(admin_router)

optional_security = HTTPBearer(auto_error=False)

ensure_schema()

@app.get("/destinations/popular")
def get_popular_destinations(limit: int = 5, db: Session = Depends(get_db)):
    packages = db.query(Package).all()
    booking_counts = {}
    for (package_id,) in db.query(Booking.package_id).all():
        booking_counts[package_id] = booking_counts.get(package_id, 0) + 1

    destinations = {}
    for p in packages:
        entry = destinations.setdefault(
            p.destination,
            {"destination": p.destination, "image_url": p.image_url, "bookings": 0, "packages": 0},
        )
        entry["bookings"] += booking_counts.get(p.id, 0)
        entry["packages"] += 1

    ranked = sorted(
        destinations.values(),
        key=lambda d: (-d["bookings"], -d["packages"], d["destination"] or ""),
    )
    return ranked[:max(1, min(limit, 20))]

@app.get("/packages")
def get_packages(db: Session = Depends(get_db)):
    packages = db.query(Package).all()
    return packages

@app.get("/packages/{package_id}")
def get_package(package_id: int, db: Session = Depends(get_db)):
    package = db.query(Package).filter(Package.id == package_id).first()
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")

    extra = (
        db.query(PackageImage)
        .filter(PackageImage.package_id == package_id)
        .order_by(PackageImage.position, PackageImage.id)
        .all()
    )
    images = [package.image_url] if package.image_url else []
    images += [img.url for img in extra if img.url not in images]

    return {
        "id": package.id,
        "title": package.title,
        "destination": package.destination,
        "price": package.price,
        "description": package.description,
        "available_seats": package.available_seats,
        "duration": package.duration,
        "image_url": package.image_url,
        "start_date": package.start_date,
        "images": images,
    }

@app.post("/packages")
def create_package(package: PackageSchema, db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    new_package = Package(
        title=package.title,
        destination=package.destination,
        price=package.price,
        description=package.description,
        available_seats=package.available_seats,
        duration=package.duration,
        image_url=package.image_url,
        start_date=package.start_date
    )
    db.add(new_package)
    db.commit()
    db.refresh(new_package)
    return new_package

@app.put("/packages/{package_id}")
def update_package(package_id: int, package: PackageSchema, db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    existing_package = db.query(Package).filter(Package.id == package_id).first()
    if not existing_package:
        raise HTTPException(status_code=404, detail="Package not found")
    existing_package.title = package.title
    existing_package.destination = package.destination
    existing_package.price = package.price
    existing_package.description = package.description
    existing_package.available_seats = package.available_seats
    existing_package.duration = package.duration
    existing_package.image_url = package.image_url
    existing_package.start_date = package.start_date
    db.commit()
    db.refresh(existing_package)
    return {"message": f"Package {package_id} updated successfully."}

@app.delete("/packages/{package_id}")
def delete_package(package_id: int, db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    package = db.query(Package).filter(Package.id == package_id).first()
    if package:
        db.delete(package)
        db.commit() 
    return {"message": f"Package {package_id} deleted successfully."}

def _bookings_for_user(user_id: int, db: Session):
    rows = (
        db.query(Booking, Package)
        .outerjoin(Package, Booking.package_id == Package.id)
        .filter(Booking.user_id == user_id)
        .all()
    )
    return [
        {
            "id": b.id,
            "user_id": b.user_id,
            "package_id": b.package_id,
            "booking_date": b.booking_date,
            "number_of_people": b.number_of_people,
            "status": b.status,
            "package_title": p.title if p else None,
            "destination": p.destination if p else None,
            "start_date": p.start_date if p else None,
            "duration": p.duration if p else None,
            "image_url": p.image_url if p else None,
        }
        for b, p in rows
    ]

@app.get("/bookings")
def get_my_bookings(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    return _bookings_for_user(user_id, db)

@app.get("/bookings/{booking_id}")
def get_booking(
    booking_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id, Booking.user_id == user_id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@app.post("/bookings", status_code=201)
def create_booking(
    booking: BookingSchema,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    package = db.query(Package).filter(Package.id == booking.package_id).first()
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")

    already_booked = (
        db.query(Booking)
        .filter(Booking.user_id == user_id, Booking.package_id == booking.package_id)
        .first()
    )
    if already_booked:
        raise HTTPException(status_code=409, detail="You have already booked this package")

    if package.available_seats is None or package.available_seats < booking.number_of_people:
        raise HTTPException(status_code=400, detail="Not enough available seats")

    package.available_seats -= booking.number_of_people
    new_booking = Booking(
        user_id=user_id,
        package_id=booking.package_id,
        number_of_people=booking.number_of_people,
        status="pending",
    )
    db.add(new_booking)
    db.commit()
    db.refresh(new_booking)
    return new_booking

@app.get("/users")
def get_users(db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    users = db.query(User).all()
    return users


@app.post("/register")
def register_user(
    user: UserSchema,
    db: Session = Depends(get_db)
):

    existing_user = (
        db.query(User)
        .filter(User.username == user.username)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username already exists"
        )

    existing_email = (
        db.query(User)
        .filter(User.email == user.email)
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    new_user = User(
        username=user.username,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        password=hash_password(user.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@app.post("/login")
def login(login_request: LoginRequestSchema,db: Session = Depends(get_db)):
    user = (db.query(User).filter(or_(User.username == login_request.identifier,User.email == login_request.identifier)).first())
    if not user:
        raise HTTPException(status_code=401,detail="Invalid credentials")

    if not verify_password(login_request.password,user.password):
        raise HTTPException(status_code=401,detail="Invalid credentials")

    access_token = create_access_token({"sub": user.username,"user_id": user.id})

    return {"access_token": access_token,"token_type": "bearer"}


@app.get("/users/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    user = db.query(User).filter(User.id == user_id).first()
    return user


@app.post("/favorites")
def add_favorite(
    favorite: FavoriteCreate,
    credentials=Security(security),
    db: Session = Depends(get_db)
):
    payload = verify_token(
        credentials.credentials
    )

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )

    already = (
        db.query(Favorite)
        .filter(
            Favorite.user_id == payload["user_id"],
            Favorite.package_id == favorite.package_id
        )
        .first()
    )
    if already:
        return {"message": "Already in favorites"}

    new_favorite = Favorite(
        user_id=payload["user_id"],
        package_id=favorite.package_id
    )

    db.add(new_favorite)
    db.commit()

    return {
        "message": "Added to favorites"
    }

@app.get("/favorites")
def get_favorites(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    return (
        db.query(Package)
        .join(Favorite, Favorite.package_id == Package.id)
        .filter(Favorite.user_id == user_id)
        .distinct()
        .all()
    )

@app.delete("/favorites/{package_id}")
def remove_favorite(
    package_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    db.query(Favorite).filter(
        Favorite.user_id == user_id,
        Favorite.package_id == package_id
    ).delete()
    db.commit()

    return {"message": "Removed"}

@app.post("/contact", status_code=201)
def send_contact_message(message: ContactCreate, db: Session = Depends(get_db)):
    db.add(ContactMessage(
        name=message.name.strip(),
        email=message.email.strip(),
        message=message.message.strip(),
    ))
    db.commit()
    return {"message": "Message received"}

@app.post("/chat", response_model=ChatResponse)
def chat(
    request: ChatRequest,
    credentials=Security(optional_security),
    db: Session = Depends(get_db)
):
    bookings = None
    if credentials:
        payload = verify_token(credentials.credentials)
        if payload and "user_id" in payload:
            bookings = _bookings_for_user(payload["user_id"], db)

    history = [m.model_dump() for m in request.messages]
    try:
        reply = llm.chat_completion(llm.build_messages(history, bookings))
    except llm.LLMNotConfigured:
        raise HTTPException(status_code=503, detail="Chat assistant is not configured")
    except llm.LLMError:
        raise HTTPException(status_code=502, detail="Chat assistant is unavailable")
    return {"reply": reply}

@app.get("/me")
def get_me(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {
        "id": user.id,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "is_admin": bool(user.is_admin),
    }
