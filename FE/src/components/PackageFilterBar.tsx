import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Slider from "@mui/material/Slider";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FilterListIcon from "@mui/icons-material/FilterList";
import type { PackageFilters } from "./PackageCard";

interface Props {
  destinations: string[];
  priceBounds: [number, number];
  filters: PackageFilters;
  onChange: (filters: PackageFilters) => void;
  resultCount: number;
}

export default function PackageFilterBar({ destinations, priceBounds, filters, onChange, resultCount }: Props) {
  const range: [number, number] = [filters.minPrice ?? priceBounds[0], filters.maxPrice ?? priceBounds[1]];
  const isDirty = filters.destination !== "" || filters.minPrice !== null || filters.maxPrice !== null;

  return (
    <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, mb: 4, textAlign: "left" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <FilterListIcon color="primary" />
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Filter packages
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {resultCount} {resultCount === 1 ? "result" : "results"}
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 3,
          alignItems: "center",
          gridTemplateColumns: { xs: "1fr", md: "1fr 2fr auto" },
        }}
      >
        <TextField
          select
          size="small"
          label="Destination"
          value={filters.destination}
          onChange={(e) => onChange({ ...filters, destination: e.target.value })}
        >
          <MenuItem value="">All destinations</MenuItem>
          {destinations.map((d) => (
            <MenuItem key={d} value={d}>
              {d}
            </MenuItem>
          ))}
        </TextField>

        <Box sx={{ px: 1 }}>
          <Typography variant="body2" gutterBottom>
            Price: €{range[0]} – €{range[1]}
          </Typography>
          <Slider
            value={range}
            min={priceBounds[0]}
            max={priceBounds[1]}
            step={50}
            disabled={priceBounds[0] === priceBounds[1]}
            valueLabelDisplay="auto"
            onChange={(_, value) => {
              const [min, max] = value as number[];
              onChange({
                ...filters,
                minPrice: min <= priceBounds[0] ? null : min,
                maxPrice: max >= priceBounds[1] ? null : max,
              });
            }}
          />
        </Box>

        <Button
          disabled={!isDirty}
          onClick={() => onChange({ destination: "", minPrice: null, maxPrice: null })}
        >
          Reset
        </Button>
      </Box>
    </Paper>
  );
}
