import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import PackageCard, { type PackageFilters } from "../components/PackageCard";
import PackageFilterBar from "../components/PackageFilterBar";
import PopularDestinations from "../components/PopularDestinations";
import type { Package } from "../types/Package";
import "../components/styles/Home.css";

const NO_FILTERS: PackageFilters = { destination: "", minPrice: null, maxPrice: null };

export default function Home() {
  const [allPackages, setAllPackages] = useState<Package[]>([]);
  const [filters, setFilters] = useState<PackageFilters>(NO_FILTERS);

  const destinations = useMemo(
    () => [...new Set(allPackages.map((p) => p.destination))].sort(),
    [allPackages]
  );
  const priceBounds = useMemo<[number, number]>(() => {
    if (allPackages.length === 0) return [0, 0];
    const prices = allPackages.map((p) => p.price);
    return [Math.floor(Math.min(...prices) / 50) * 50, Math.ceil(Math.max(...prices) / 50) * 50];
  }, [allPackages]);
  const resultCount = allPackages.filter(
    (p) =>
      (!filters.destination || p.destination === filters.destination) &&
      (filters.minPrice == null || p.price >= filters.minPrice) &&
      (filters.maxPrice == null || p.price <= filters.maxPrice)
  ).length;
  return (
    <>
      <Box
        sx={{
          py: { xs: 6, md: 10 },
          px: 2,
          color: "#27394A",
          background: "linear-gradient(135deg, #F5EEE1 0%, #CFE0EC 100%)",
        }}
      >
        <Typography variant="h3" sx={{ fontWeight: 700, fontSize: { xs: "2rem", md: "3rem" } }}>
          Discover your next adventure
        </Typography>
        <Typography sx={{ mt: 2, opacity: 0.9 }}>
          Handpicked travel packages for every kind of explorer.
        </Typography>
      </Box>

      <Box sx={{ maxWidth: 1280, mx: "auto", width: "100%", p: { xs: 2, md: 4 }, boxSizing: "border-box" }}>
        <PopularDestinations
          selected={filters.destination}
          onSelect={(destination) => setFilters({ ...filters, destination })}
        />

        <PackageFilterBar
          destinations={destinations}
          priceBounds={priceBounds}
          filters={filters}
          onChange={setFilters}
          resultCount={resultCount}
        />

        <Typography variant="h4" sx={{ mb: 3, fontWeight: 600, textAlign: "left" }}>
          Packages
        </Typography>
        <div className="packageContainer">
          <PackageCard filters={filters} onLoaded={setAllPackages} />
        </div>
      </Box>
    </>
  );
}
