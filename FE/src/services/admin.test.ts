import { describe, it, expect, vi, beforeEach } from "vitest";
import * as admin from "./admin";

const fetchMock = vi.fn();
const respond = (body: unknown, ok = true, status = 200) =>
  fetchMock.mockResolvedValueOnce({ ok, status, json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem("access_token", "tok");
});

describe("admin service", () => {
  it("sends the auth header on GET requests without a body", async () => {
    respond({ users: 1 });
    expect(await admin.getStats()).toEqual({ users: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/admin\/stats$/);
    expect(init.headers.Authorization).toContain("tok");
    expect(init.body).toBeUndefined();
  });

  it.each([
    ["setUserAdmin", () => admin.setUserAdmin(3, true), "PATCH", /\/admin\/users\/3$/, { is_admin: true }],
    ["setBookingStatus", () => admin.setBookingStatus(5, "cancelled"), "PATCH", /\/admin\/bookings\/5$/, { status: "cancelled" }],
    ["updatePackage", () => admin.updatePackage(2, { title: "t" } as never), "PUT", /\/packages\/2$/, { title: "t" }],
    ["createPackage", () => admin.createPackage({ title: "n" } as never), "POST", /\/packages$/, { title: "n" }],
  ])("%s sends JSON", async (_n, call, method, urlPattern, body) => {
    respond({});
    await call();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(urlPattern);
    expect(init.method).toBe(method);
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("deletePackage sends DELETE", async () => {
    respond({});
    await admin.deletePackage("9");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });

  it("calls the list endpoints", async () => {
    respond([]); respond([]); respond([]);
    await admin.getAdminUsers();
    await admin.getAdminBookings();
    await admin.getAdminMessages();
    expect(fetchMock.mock.calls.map((c) => c[0].split("8080")[1])).toEqual([
      "/admin/users", "/admin/bookings", "/admin/messages",
    ]);
  });

  it("surfaces the API detail message on errors", async () => {
    respond({ detail: "Admin access required" }, false, 403);
    await expect(admin.getStats()).rejects.toThrow("Admin access required");
  });

  it("falls back to a status message when the error body is not JSON", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => { throw new Error("x"); } });
    await expect(admin.getStats()).rejects.toThrow("Request failed (500)");
  });
});
