import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";

const links = [
  { to: "/", label: "Home" },
  { to: "/calendar", label: "Calendar" },
  { to: "/about", label: "About us" },
  { to: "/contact", label: "Contact" },
];

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#27394A", color: "#E6ECF1", mt: 6, textAlign: "left" }}>
      <Box
        sx={{
          maxWidth: 1100,
          mx: "auto",
          px: { xs: 2, md: 4 },
          py: 5,
          boxSizing: "border-box",
          display: "grid",
          gap: 4,
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "2fr 1fr 1fr" },
        }}
      >
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
            <FlightTakeoffIcon />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Travel Agency
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ opacity: 0.8, maxWidth: 360 }}>
            Handpicked travel packages, honest prices and a booking process that takes minutes.
          </Typography>
        </Box>

        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Quick links
          </Typography>
          <Box sx={{ display: "grid", gap: 0.5 }}>
            {links.map((l) => (
              <Link key={l.to} component={RouterLink} to={l.to} underline="hover" color="inherit" variant="body2" sx={{ opacity: 0.85 }}>
                {l.label}
              </Link>
            ))}
          </Box>
        </Box>

        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
            Contact
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            12 Travel Street, Bucharest
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            +40 700 000 000
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            hello@travelagency.com
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ borderColor: "rgba(255,255,255,0.15)" }} />
      <Typography variant="body2" sx={{ py: 2, textAlign: "center", opacity: 0.7 }}>
        © {new Date().getFullYear()} Travel Agency. All rights reserved.
      </Typography>
    </Box>
  );
}
