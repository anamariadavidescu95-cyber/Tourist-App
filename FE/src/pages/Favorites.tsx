import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { getBookedPackageIds } from "../services/booking";
import { getFavorites, removeFavorite } from "../services/favorite";
import BookingDialog from "../components/BookingDialog";
import type { Package } from "../types/Package";

export default function Favorites() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookedIds, setBookedIds] = useState<Set<string>>(new Set());
  const [bookingPackage, setBookingPackage] = useState<Package | null>(null);

  useEffect(() => {
    getBookedPackageIds().then(setBookedIds).catch(console.error);
    getFavorites()
      .then(setFavorites)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (id: string) => {
    try {
      await removeFavorite(id);
      setFavorites((current) => current.filter((pkg) => pkg.id !== id));
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
        My Favorites
      </Typography>
      <Typography sx={{ mb: 4 }} color="text.secondary">
        Trips you've saved for later
      </Typography>

      {!loading && favorites.length === 0 && (
        <Box sx={{ textAlign: "center", mt: 8 }}>
          <FavoriteBorderIcon sx={{ fontSize: 64 }} color="disabled" />
          <Typography sx={{ mb: 2 }}>You have no favorites yet.</Typography>
          <Button variant="contained" onClick={() => navigate("/")}>
            Explore packages
          </Button>
        </Box>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 3,
        }}
      >
        {favorites.map((pkg) => (
          <Card
            key={pkg.id}
            sx={{
              position: "relative",
              borderRadius: 3,
              textAlign: "left",
              transition: "transform 0.2s, box-shadow 0.2s",
              "&:hover": { transform: "translateY(-4px)", boxShadow: 8 },
            }}
          >
            <CardMedia component="img" height="200" image={pkg.imageUrl} alt={pkg.title} />
            <IconButton
              onClick={() => handleRemove(pkg.id)}
              aria-label="Remove from favorites"
              sx={{ position: "absolute", top: 8, right: 8, bgcolor: "rgba(255,255,255,0.9)" }}
            >
              <FavoriteIcon color="error" />
            </IconButton>
            <CardContent>
              <Typography variant="h6">{pkg.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {pkg.destination}
              </Typography>
              <Box sx={{ display: "flex", gap: 1, mb: 1, flexWrap: "wrap" }}>
                <Chip size="small" label={pkg.duration} />
                <Chip size="small" label={`Starts ${pkg.startDate}`} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {pkg.description}
              </Typography>
            </CardContent>
            <CardActions sx={{ justifyContent: "space-between", px: 2, pb: 2 }}>
              <Typography variant="h6" color="primary">
                €{pkg.price}
              </Typography>
              <Button
                variant="contained"
                disabled={pkg.availableSeats <= 0 || bookedIds.has(String(pkg.id))}
                onClick={() => setBookingPackage(pkg)}
              >
                {bookedIds.has(String(pkg.id)) ? "Booked" : "Book now"}
              </Button>
            </CardActions>
          </Card>
        ))}
      </Box>

      <BookingDialog
        open={bookingPackage !== null}
        packageId={bookingPackage?.id ?? null}
        packageTitle={bookingPackage?.title}
        onClose={() => setBookingPackage(null)}
      />
    </Box>
  );
}
