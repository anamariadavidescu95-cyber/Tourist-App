import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardMedia from "@mui/material/CardMedia";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import PlaceIcon from "@mui/icons-material/Place";
import EventIcon from "@mui/icons-material/Event";
import GroupIcon from "@mui/icons-material/Group";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";

import { getBookings } from "../services/booking";
import type { BookingResponse } from "../types/Booking";

const statusColor = (status: string) =>
  status === "confirmed" ? "success" : status === "cancelled" ? "error" : "warning";

function tripDates(b: BookingResponse): string | null {
  if (!b.startDate) return null;
  const [y, m, d] = b.startDate.split("-").map(Number);
  const days = parseInt(b.duration ?? "", 10) || 1;
  const start = new Date(y, m - 1, d);
  const end = new Date(y, m - 1, d + days - 1);
  return `${start.toLocaleDateString()} – ${end.toLocaleDateString()}`;
}

export default function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBookings()
      .then(setBookings)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto", p: { xs: 2, md: 4 }, boxSizing: "border-box", textAlign: "left" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 1 }}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          My Bookings
        </Typography>
        <Button variant="outlined" onClick={() => navigate("/")}>
          Back to Home
        </Button>
      </Box>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Your reserved trips
      </Typography>

      {!loading && bookings.length === 0 && (
        <Box sx={{ textAlign: "center", mt: 8 }}>
          <ConfirmationNumberIcon sx={{ fontSize: 64 }} color="disabled" />
          <Typography sx={{ mb: 2 }}>You have no bookings yet.</Typography>
          <Button variant="contained" onClick={() => navigate("/")}>
            Explore packages
          </Button>
        </Box>
      )}

      <Box sx={{ display: "grid", gap: 3 }}>
        {bookings.map((booking) => (
          <Card
            key={booking.id}
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              borderRadius: 3,
              transition: "box-shadow 0.2s",
              "&:hover": { boxShadow: 8 },
            }}
          >
            {booking.imageUrl && (
              <CardMedia
                component="img"
                image={booking.imageUrl}
                alt={booking.packageTitle}
                sx={{ width: { xs: "100%", sm: 260 }, height: { xs: 180, sm: "auto" }, objectFit: "cover" }}
              />
            )}
            <Box sx={{ p: 3, flexGrow: 1 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {booking.packageTitle ?? "Trip"}
                </Typography>
                <Chip
                  size="small"
                  color={statusColor(booking.status)}
                  label={booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                />
              </Box>

              <Box sx={{ display: "grid", gap: 1 }}>
                {booking.destination && (
                  <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                    <PlaceIcon fontSize="small" color="primary" />
                    <Typography variant="body2">{booking.destination}</Typography>
                  </Box>
                )}
                {tripDates(booking) && (
                  <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                    <EventIcon fontSize="small" color="primary" />
                    <Typography variant="body2">{tripDates(booking)}</Typography>
                  </Box>
                )}
                <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                  <GroupIcon fontSize="small" color="primary" />
                  <Typography variant="body2">
                    {booking.numberOfPeople} {booking.numberOfPeople === 1 ? "person" : "people"}
                  </Typography>
                </Box>
              </Box>

              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>
                Booked on {new Date(booking.bookingDate).toLocaleDateString()}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
