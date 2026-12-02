import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import { getPopularDestinations, type PopularDestination } from "../services/packageService";

interface Props {
  selected: string;
  onSelect: (destination: string) => void;
}

export default function PopularDestinations({ selected, onSelect }: Props) {
  const [destinations, setDestinations] = useState<PopularDestination[]>([]);

  useEffect(() => {
    getPopularDestinations().then(setDestinations).catch(console.error);
  }, []);

  if (destinations.length === 0) return null;

  return (
    <Box sx={{ mb: 4, textAlign: "left" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <LocalFireDepartmentIcon color="error" />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Popular destinations
        </Typography>
      </Box>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 180px), 1fr))",
        }}
      >
        {destinations.map((d) => (
          <Box
            key={d.destination}
            onClick={() => onSelect(selected === d.destination ? "" : d.destination)}
            sx={{
              position: "relative",
              height: 120,
              borderRadius: 3,
              overflow: "hidden",
              cursor: "pointer",
              outline: "3px solid",
              outlineColor: selected === d.destination ? "primary.main" : "transparent",
              transition: "transform 0.2s",
              "&:hover": { transform: "scale(1.03)" },
            }}
          >
            <Box
              component="img"
              src={d.imageUrl}
              alt={d.destination}
              sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                p: 1.5,
                color: "white",
                background: "linear-gradient(to top, rgba(0,0,0,0.7), transparent 60%)",
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>{d.destination}</Typography>
              <Typography variant="caption">
                {d.bookings} {d.bookings === 1 ? "booking" : "bookings"}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
