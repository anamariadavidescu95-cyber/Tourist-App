from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from fastapi.params import Depends
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

import llm
from deps import get_admin_user_id, get_db
from schemas.chat import ChatRequest, ChatResponse
from models.booking import Booking
from models.contact_message import ContactMessage
from models.package import Package
from models.user import User

router = APIRouter(prefix="/admin", tags=["admin"])

STATUSES = ("pending", "confirmed", "cancelled")


class BookingStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "cancelled"]


class UserRoleUpdate(BaseModel):
    is_admin: bool


@router.get("/stats")
def stats(db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    by_status = {s: 0 for s in STATUSES}
    for status, count in db.query(Booking.status, func.count(Booking.id)).group_by(Booking.status):
        by_status[status] = count

    revenue = 0.0
    rows = (
        db.query(Booking.number_of_people, Package.price)
        .join(Package, Booking.package_id == Package.id)
        .filter(Booking.status != "cancelled")
        .all()
    )
    for people, price in rows:
        revenue += (people or 0) * (price or 0)

    return {
        "users": db.query(User).count(),
        "packages": db.query(Package).count(),
        "bookings": db.query(Booking).count(),
        "messages": db.query(ContactMessage).count(),
        "bookings_by_status": by_status,
        "revenue": revenue,
    }


@router.get("/users")
def list_users(db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    counts = dict(db.query(Booking.user_id, func.count(Booking.id)).group_by(Booking.user_id).all())
    return [
        {
            "id": u.id,
            "username": u.username,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "is_admin": bool(u.is_admin),
            "bookings": counts.get(u.id, 0),
        }
        for u in db.query(User).order_by(User.id).all()
    ]


@router.patch("/users/{user_id}")
def update_user_role(
    user_id: int,
    update: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin_id: int = Depends(get_admin_user_id),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin_id and not update.is_admin:
        raise HTTPException(status_code=400, detail="You cannot remove your own admin rights")
    user.is_admin = update.is_admin
    db.commit()
    return {"id": user.id, "is_admin": bool(user.is_admin)}


@router.get("/bookings")
def list_bookings(db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    rows = (
        db.query(Booking, Package, User)
        .outerjoin(Package, Booking.package_id == Package.id)
        .outerjoin(User, Booking.user_id == User.id)
        .order_by(Booking.id.desc())
        .all()
    )
    return [
        {
            "id": b.id,
            "user_id": b.user_id,
            "username": u.username if u else None,
            "email": u.email if u else None,
            "full_name": f"{u.first_name or ''} {u.last_name or ''}".strip() if u else None,
            "package_id": b.package_id,
            "package_title": p.title if p else None,
            "destination": p.destination if p else None,
            "start_date": p.start_date if p else None,
            "booking_date": b.booking_date,
            "number_of_people": b.number_of_people,
            "status": b.status,
        }
        for b, p, u in rows
    ]


@router.patch("/bookings/{booking_id}")
def update_booking_status(
    booking_id: int,
    update: BookingStatusUpdate,
    db: Session = Depends(get_db),
    _admin: int = Depends(get_admin_user_id),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    package: Optional[Package] = (
        db.query(Package).filter(Package.id == booking.package_id).first()
    )
    was_cancelled = booking.status == "cancelled"
    will_cancel = update.status == "cancelled"
    people = booking.number_of_people or 0

    if package and will_cancel and not was_cancelled:
        package.available_seats = (package.available_seats or 0) + people
    elif package and was_cancelled and not will_cancel:
        if (package.available_seats or 0) < people:
            raise HTTPException(status_code=400, detail="Not enough available seats")
        package.available_seats -= people

    booking.status = update.status
    db.commit()
    return {"id": booking.id, "status": booking.status}


@router.get("/messages")
def list_messages(db: Session = Depends(get_db), _admin: int = Depends(get_admin_user_id)):
    return [
        {
            "id": m.id,
            "name": m.name,
            "email": m.email,
            "message": m.message,
            "created_at": m.created_at,
        }
        for m in db.query(ContactMessage).order_by(ContactMessage.id.desc()).all()
    ]


@router.post("/chat", response_model=ChatResponse)
def admin_chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    _admin: int = Depends(get_admin_user_id),
):
    data = dict(
        stats=stats(db),
        packages=db.query(Package).order_by(Package.id).all(),
        users=list_users(db),
        bookings=list_bookings(db),
    )
    messages = list_messages(db)
    history = [m.model_dump() for m in request.messages]
    try:
        context = llm.format_admin_context(**data, messages=messages)
        reply = llm.chat_completion(llm.build_admin_messages(history, context))
    except (llm.LLMNotConfigured, llm.LLMError):
        last = next((m["content"] for m in reversed(history) if m["role"] == "user"), "")
        reply = llm.rule_based_admin_reply(last, **data, messages=messages)
    return {"reply": reply}
