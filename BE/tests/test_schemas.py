import pytest
from pydantic import ValidationError

from schemas.booking import Booking
from schemas.contact import ContactCreate


@pytest.mark.parametrize("n", [0, -1])
def test_booking_requires_positive_people(n):
    with pytest.raises(ValidationError):
        Booking(package_id=1, number_of_people=n)


def test_booking_valid():
    assert Booking(package_id=1, number_of_people=2).number_of_people == 2


@pytest.mark.parametrize("email", ["nope", "a@b", "a b@c.com"])
def test_contact_rejects_bad_email(email):
    with pytest.raises(ValidationError):
        ContactCreate(name="n", email=email, message="m")


def test_contact_rejects_empty_and_too_long():
    with pytest.raises(ValidationError):
        ContactCreate(name="", email="a@b.co", message="m")
    with pytest.raises(ValidationError):
        ContactCreate(name="n", email="a@b.co", message="x" * 2001)


def test_contact_valid():
    assert ContactCreate(name="n", email="a@b.co", message="m").name == "n"
