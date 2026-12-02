import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Contact from "./Contact";
import { sendContactMessage } from "../services/contact";

vi.mock("../services/contact");

const type = (label: string, value: string) => userEvent.type(screen.getByLabelText(label), value);
const submit = () => userEvent.click(screen.getByRole("button", { name: /Send message/ }));

describe("Contact page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("validates required fields and does not call the API", async () => {
    render(<Contact />);
    await submit();
    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email")).toBeInTheDocument();
    expect(screen.getByText("Please write a message")).toBeInTheDocument();
    expect(sendContactMessage).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    render(<Contact />);
    await type("Name", "Ann");
    await type("Email", "not-an-email");
    await type("Message", "hi");
    await submit();
    expect(screen.getByText("Please enter a valid email")).toBeInTheDocument();
    expect(sendContactMessage).not.toHaveBeenCalled();
  });

  it("sends the message, shows success and clears the form", async () => {
    vi.mocked(sendContactMessage).mockResolvedValue();
    render(<Contact />);
    await type("Name", "Ann");
    await type("Email", "ann@x.com");
    await type("Message", "hello");
    await submit();
    expect(sendContactMessage).toHaveBeenCalledWith({ name: "Ann", email: "ann@x.com", message: "hello" });
    expect(await screen.findByText(/Your message has been sent/)).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("shows an error when sending fails and hides it when editing", async () => {
    vi.mocked(sendContactMessage).mockRejectedValue(new Error("500"));
    render(<Contact />);
    await type("Name", "Ann");
    await type("Email", "ann@x.com");
    await type("Message", "hello");
    await submit();
    expect(await screen.findByText(/Something went wrong/)).toBeInTheDocument();
    await type("Message", "!");
    expect(screen.queryByText(/Something went wrong/)).not.toBeInTheDocument();
  });
});
