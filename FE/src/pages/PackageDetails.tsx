import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import PlaceIcon from "@mui/icons-material/Place";
import EventIcon from "@mui/icons-material/Event";
import ScheduleIcon from "@mui/icons-material/Schedule";
import EventSeatIcon from "@mui/icons-material/EventSeat";
import { getPackage } from "../services/packageService";
import { getBookedPackageIds } from "../services/booking";
import { addFavorite, getFavorites, removeFavorite } from "../services/favorite";
import { isAuthenticated } from "../services/auth";
import type { Package } from "../types/Package";
import ImageCarousel from "../components/ImageCarousel";
import BookingDialog from "../components/BookingDialog";

export default function PackageDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pkg, setPkg] = useState<Package | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [booking, setBooking] = useState(false);
  const [isBooked, setIsBooked] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await getPackage(id);
        let isFavorite = false;
        if (isAuthenticated()) {
          const bookedIds = await getBookedPackageIds().catch(() => new Set<string>());
          setIsBooked(bookedIds.has(String(data.id)));
          const favorites = await getFavorites().catch(() => []);
          isFavorite = favorites.some((f) => String(f.id) === String(data.id));
        }
        setPkg({ ...data, isFavorite });
      } catch (error) {
        console.error(error);
        setNotFound(true);
      }
    };
    load();
  }, [id]);

  const toggleFavorite = async () => {
    if (!pkg) return;
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    try {
      if (pkg.isFavorite) await removeFavorite(pkg.id);
      else await addFavorite(pkg.id);
      setPkg({ ...pkg, isFavorite: !pkg.isFavorite });
    } catch (error) {
      console.error(error);
    }
  };

  const handleBook = () => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    setBooking(true);
  };

  if (notFound) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>Package not found</Typography>
        <Button variant="contained" onClick={() => navigate("/")}>Back to Home</Button>
      </Box>
    );
  }
  if (!pkg) return null;

  const days = parseInt(pkg.duration, 10);
  const endDate = (() => {
    const [y, m, d] = pkg.startDate.split("-").map(Number);
    if (!y || !days) return null;
    return new Date(y, m - 1, d + days - 1).toLocaleDateString();
  })();

  const facts = [
    { icon: <PlaceIcon color="primary" />, label: "Destination", value: pkg.destination },
    { icon: <ScheduleIcon color="primary" />, label: "Duration", value: pkg.duration },
    {
      icon: <EventIcon color="primary" />,
      label: "Dates",
      value: endDate ? `${new Date(pkg.startDate).toLocaleDateString()} – ${endDate}` : pkg.startDate,
    },
    {
      icon: <EventSeatIcon color="primary" />,
      label: "Availability",
      value: pkg.availableSeats > 0 ? `${pkg.availableSeats} seats left` : "Sold out",
    },
  ];

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", p: { xs: 2, md: 4 }, boxSizing: "border-box", textAlign: "left" }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/")} sx={{ mb: 2 }}>
        All packages
      </Button>

      <Box
        sx={{
          display: "grid",
          gap: 4,
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 3fr) minmax(0, 2fr)" },
          alignItems: "start",
        }}
      >
        <ImageCarousel images={pkg.images} alt={pkg.title} />

        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
            <Box>
              <Chip label={pkg.destination} color="primary" size="small" sx={{ mb: 1 }} />
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{pkg.title}</Typography>
            </Box>
            <IconButton onClick={toggleFavorite} aria-label="Toggle favorite">
              {pkg.isFavorite ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}
            </IconButton>
          </Box>

          <Typography variant="h4" color="primary" sx={{ my: 2 }}>
            €{pkg.price}
            <Typography component="span" color="text.secondary"> / person</Typography>
          </Typography>

          <Divider sx={{ mb: 2 }} />
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr" } }}>
            {facts.map((f) => (
              <Box key={f.label} sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                {f.icon}
                <Box>
                  <Typography variant="caption" color="text.secondary">{f.label}</Typography>
                  <Typography>{f.value}</Typography>
                </Box>
              </Box>
            ))}
          </Box>

          <Button
            fullWidth
            size="large"
            variant="contained"
            sx={{ mt: 3 }}
            disabled={pkg.availableSeats <= 0 || isBooked}
            onClick={handleBook}
          >
            {isBooked ? "Booked" : "Book Now"}
          </Button>
        </Paper>
      </Box>

      <Typography variant="h5" sx={{ mt: 4, mb: 1, fontWeight: 600 }}>About this trip</Typography>
      <Typography color="text.secondary">{pkg.description}</Typography>

      <BookingDialog
        open={booking}
        packageId={pkg.id}
        packageTitle={pkg.title}
        onClose={() => setBooking(false)}
      />
    </Box>
  );
}
