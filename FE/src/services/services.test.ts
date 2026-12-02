import { describe, it, expect, vi, beforeEach } from "vitest";
import getPackages, { getPackage, getPopularDestinations, mapPackage } from "./packageService";
import { createBooking, getBookings, getBookedPackageIds } from "./booking";
import { sendContactMessage } from "./contact";
import { addFavorite, removeFavorite, getFavorites } from "./favorite";
import registerUser, { login, getCurrentUser } from "./userService";

const fetchMock = vi.fn();

function respond(body: unknown, ok = true, status = 200) {
  fetchMock.mockResolvedValueOnce({ ok, status, json: async () => body });
}

const apiPackage = {
  id: "1", title: "Rome", destination: "Italy", price: 100,
  description: "d", available_seats: 4, duration: "3d",
  image_url: "http://img", start_date: "2026-01-01",
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.setItem("access_token", "tok");
});

describe("packageService", () => {
  it("mapPackage maps snake_case and falls back to image_url for images", () => {
    const p = mapPackage(apiPackage);
    expect(p.availableSeats).toBe(4);
    expect(p.imageUrl).toBe("http://img");
    expect(p.images).toEqual(["http://img"]);
    expect(p.isFavorite).toBe(false);
  });

  it("mapPackage prefers provided images and handles none", () => {
    expect(mapPackage({ ...apiPackage, images: ["a", "b"] }).images).toEqual(["a", "b"]);
    expect(mapPackage({ ...apiPackage, image_url: null }).images).toEqual([]);
  });

  it("getPackages maps the list and throws on error", async () => {
    respond([apiPackage]);
    expect((await getPackages())[0].title).toBe("Rome");
    respond({}, false, 500);
    await expect(getPackages()).rejects.toThrow("500");
  });

  it("getPackage fetches by id", async () => {
    respond(apiPackage);
    await getPackage("1");
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/packages\/1$/);
    respond({}, false, 404);
    await expect(getPackage("9")).rejects.toThrow("404");
  });

  it("getPopularDestinations maps fields", async () => {
    respond([{ destination: "Rome", image_url: "u", bookings: 3 }]);
    expect(await getPopularDestinations()).toEqual([
      { destination: "Rome", imageUrl: "u", bookings: 3 },
    ]);
  });
});

describe("booking service", () => {
  it("createBooking posts snake_case body with auth header", async () => {
    respond({ id: 1, package_id: 2, number_of_people: 3, status: "pending" });
    const result = await createBooking({ packageId: "2", numberOfPeople: 3 } as never);
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({ package_id: "2", number_of_people: 3 });
    expect(init.headers.Authorization).toContain("tok");
    expect(result.numberOfPeople).toBe(3);
  });

  it("createBooking throws on HTTP error", async () => {
    respond({}, false, 409);
    await expect(createBooking({ packageId: "2", numberOfPeople: 1 } as never)).rejects.toThrow("409");
  });

  it("getBookings and getBookedPackageIds", async () => {
    const rows = [{ id: 1, package_id: 5, package_title: "T" }, { id: 2, package_id: 6 }];
    respond(rows);
    expect((await getBookings())[0].packageTitle).toBe("T");
    respond(rows);
    expect(await getBookedPackageIds()).toEqual(new Set(["5", "6"]));
  });
});

describe("contact service", () => {
  it("posts the message", async () => {
    respond({});
    await sendContactMessage({ name: "a", email: "a@b.co", message: "m" });
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  });

  it("throws on failure", async () => {
    respond({}, false, 422);
    await expect(sendContactMessage({ name: "a", email: "x", message: "m" })).rejects.toThrow("422");
  });
});

describe("favorite service", () => {
  it("addFavorite posts package_id", async () => {
    respond({});
    await addFavorite("3");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ package_id: "3" });
  });

  it("removeFavorite sends DELETE and throws on error", async () => {
    respond({});
    await removeFavorite("3");
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/favorites\/3$/);
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
    respond({}, false, 401);
    await expect(removeFavorite("3")).rejects.toThrow("401");
  });

  it("getFavorites maps packages", async () => {
    respond([apiPackage]);
    expect((await getFavorites())[0].destination).toBe("Italy");
  });
});

describe("userService", () => {
  const apiUser = { username: "u", first_name: "F", last_name: "L", email: "e@x.com" };

  it("registerUser sends snake_case and maps response", async () => {
    respond(apiUser);
    const user = await registerUser({
      username: "u", firstName: "F", lastName: "L", email: "e@x.com", password: "pw",
    } as never);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).first_name).toBe("F");
    expect(user.firstName).toBe("F");
  });

  it("registerUser throws on error", async () => {
    respond({}, false, 400);
    await expect(registerUser({} as never)).rejects.toThrow("400");
  });

  it("login returns token and throws on failure", async () => {
    respond({ access_token: "t", token_type: "bearer" });
    expect((await login({ identifier: "u", password: "p" })).access_token).toBe("t");
    respond({}, false, 401);
    await expect(login({ identifier: "u", password: "bad" })).rejects.toThrow("Login failed");
  });

  it("getCurrentUser maps response", async () => {
    respond(apiUser);
    expect((await getCurrentUser()).lastName).toBe("L");
    respond({}, false, 401);
    await expect(getCurrentUser()).rejects.toThrow("401");
  });
});
