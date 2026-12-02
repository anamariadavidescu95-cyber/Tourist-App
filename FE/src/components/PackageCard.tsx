import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import CardActions from "@mui/material/CardActions";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Box from "@mui/material/Box";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import getPackages from "../services/packageService";
import type { Package } from "../types/Package";
import { getBookedPackageIds } from "../services/booking";
import { addFavorite, removeFavorite, getFavorites } from "../services/favorite";
import { isAuthenticated } from "../services/auth";
import BookingDialog from "./BookingDialog";

export interface PackageFilters {
  destination: string;
  minPrice: number | null;
  maxPrice: number | null;
}

interface Props {
  filters?: PackageFilters;
  onLoaded?: (packages: Package[]) => void;
}

export default function PackageCard({ filters, onLoaded }: Props) {
  const navigate = useNavigate();
  const [packages, setPackages] = useState<Package[]>([]);
  const [bookingPackage, setBookingPackage] = useState<Package | null>(null);
  const [bookedIds, setBookedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const data = await getPackages();
        let favoriteIds = new Set<string>();
        if (isAuthenticated()) {
          getBookedPackageIds().then(setBookedIds).catch(console.error);
          try {
            const favorites = await getFavorites();
            favoriteIds = new Set(favorites.map((f) => String(f.id)));
          } catch (error) {
            console.error("Failed to fetch favorites:", error);
          }
        }
        setPackages(
          data.map((pkg) => ({ ...pkg, isFavorite: favoriteIds.has(String(pkg.id)) }))
        );
        onLoaded?.(data);
      } catch (error) {
        console.error("Failed to fetch packages:", error);
      }
    };

    fetchPackages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visiblePackages = packages.filter(
    (p) =>
      (!filters?.destination || p.destination === filters.destination) &&
      (filters?.minPrice == null || p.price >= filters.minPrice) &&
      (filters?.maxPrice == null || p.price <= filters.maxPrice)
  );

  const handleFavorite = async (pkg: Package) => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    try {
      if (pkg.isFavorite) {
        await removeFavorite(pkg.id);
      } else {
        await addFavorite(pkg.id);
      }
      setPackages((current) =>
        current.map((p) => (p.id === pkg.id ? { ...p, isFavorite: !p.isFavorite } : p))
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleBook = (pkg: Package) => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    setBookingPackage(pkg);
  };

  return (
    <>
      {packages.length > 0 && visiblePackages.length === 0 && (
        <Typography color="text.secondary" sx={{ gridColumn: "1 / -1", py: 4 }}>
          No packages match your filters.
        </Typography>
      )}
      {visiblePackages.map((pck) => (
        <Card
          key={pck.id}
          sx={{
            display: "flex",
            flexDirection: "column",
            borderRadius: 3,
            textAlign: "left",
            transition: "transform 0.2s, box-shadow 0.2s",
            "&:hover": { transform: "translateY(-6px)", boxShadow: 8 },
          }}
        >
          <Box sx={{ position: "relative" }}>
            <CardMedia
              component="img"
              image={pck.imageUrl}
              alt={pck.title}
              onClick={() => navigate(`/packages/${pck.id}`)}
              sx={{ height: { xs: 200, md: 240 }, objectFit: "cover", cursor: "pointer" }}
            />
            <IconButton
              onClick={() => handleFavorite(pck)}
              aria-label="Toggle favorite"
              sx={{ position: "absolute", top: 8, right: 8, bgcolor: "rgba(255,255,255,0.9)" }}
            >
              {pck.isFavorite ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}
            </IconButton>
            <Chip
              label={pck.destination}
              size="small"
              color="primary"
              sx={{ position: "absolute", bottom: 8, left: 8 }}
            />
          </Box>
          <CardContent sx={{ flexGrow: 1 }}>
            <Typography
              variant="h6"
              gutterBottom
              onClick={() => navigate(`/packages/${pck.id}`)}
              sx={{ cursor: "pointer", "&:hover": { color: "primary.main" } }}
            >
              {pck.title}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
              <Chip size="small" label={pck.duration} />
              <Chip size="small" label={`Starts ${pck.startDate}`} />
              <Chip
                size="small"
                color={pck.availableSeats > 0 ? "success" : "default"}
                label={pck.availableSeats > 0 ? `${pck.availableSeats} seats left` : "Sold out"}
              />
            </Box>
            <Typography variant="body2" color="text.secondary">
              {pck.description}
            </Typography>
          </CardContent>
          <CardActions sx={{ justifyContent: "space-between", flexWrap: "wrap", gap: 1, px: 2, pb: 2 }}>
            <Typography variant="h6" color="primary">
              €{pck.price}
            </Typography>
            <Button onClick={() => navigate(`/packages/${pck.id}`)}>Details</Button>
            <Button
              variant="contained"
              disabled={pck.availableSeats <= 0 || bookedIds.has(String(pck.id))}
              onClick={() => handleBook(pck)}
            >
              {bookedIds.has(String(pck.id)) ? "Booked" : "Book Now"}
            </Button>
          </CardActions>
        </Card>
      ))}

      <BookingDialog
        open={bookingPackage !== null}
        packageId={bookingPackage?.id ?? null}
        packageTitle={bookingPackage?.title}
        onClose={() => setBookingPackage(null)}
      />
    </>
  );
}
