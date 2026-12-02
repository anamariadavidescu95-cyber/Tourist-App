import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminMessages from "./AdminMessages";
import { getAdminMessages } from "../../services/admin";

vi.mock("../../services/admin");

describe("AdminMessages", () => {
  beforeEach(() => vi.resetAllMocks());

  it("lists messages", async () => {
    vi.mocked(getAdminMessages).mockResolvedValue([
      { id: 1, name: "Ann", email: "ann@x.com", message: "Need help", created_at: "2026-01-01T10:00:00" },
    ]);
    render(<AdminMessages />);
    expect(await screen.findByText(/Ann · ann@x.com/)).toBeInTheDocument();
    expect(screen.getByText("Need help")).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    vi.mocked(getAdminMessages).mockResolvedValue([]);
    render(<AdminMessages />);
    expect(await screen.findByText("No messages yet.")).toBeInTheDocument();
  });

  it("shows errors", async () => {
    vi.mocked(getAdminMessages).mockRejectedValue(new Error("Admin access required"));
    render(<AdminMessages />);
    expect(await screen.findByText("Admin access required")).toBeInTheDocument();
  });
});
