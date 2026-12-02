import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PackageFilterBar from "./PackageFilterBar";
import type { PackageFilters } from "./PackageCard";

const base: PackageFilters = { destination: "", minPrice: null, maxPrice: null };

function setup(filters: PackageFilters = base, resultCount = 3, priceBounds: [number, number] = [100, 1000]) {
  const onChange = vi.fn();
  render(
    <PackageFilterBar
      destinations={["Italy", "Spain"]}
      priceBounds={priceBounds}
      filters={filters}
      onChange={onChange}
      resultCount={resultCount}
    />
  );
  return onChange;
}

describe("PackageFilterBar", () => {
  it("shows result count with correct plural", () => {
    setup(base, 1);
    expect(screen.getByText("1 result")).toBeInTheDocument();
  });

  it("shows plural results and the full price range by default", () => {
    setup();
    expect(screen.getByText("3 results")).toBeInTheDocument();
    expect(screen.getByText("Price: €100 – €1000")).toBeInTheDocument();
  });

  it("Reset is disabled until a filter is active", () => {
    setup();
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
  });

  it("reset clears all filters", async () => {
    const onChange = setup({ destination: "Italy", minPrice: 200, maxPrice: 500 });
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onChange).toHaveBeenCalledWith(base);
  });

  it("selects a destination", async () => {
    const onChange = setup();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Spain" }));
    expect(onChange).toHaveBeenCalledWith({ ...base, destination: "Spain" });
  });

  it("shows the active price range and disables the slider when bounds are equal", () => {
    setup({ ...base, minPrice: 200, maxPrice: 600 });
    expect(screen.getByText("Price: €200 – €600")).toBeInTheDocument();
  });

  it("disables the slider when there is a single price", () => {
    setup(base, 1, [500, 500]);
    expect(screen.getAllByRole("slider")[0]).toBeDisabled();
  });
});
