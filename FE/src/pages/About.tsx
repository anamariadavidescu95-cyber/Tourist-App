import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import ExploreIcon from "@mui/icons-material/Explore";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import PaidIcon from "@mui/icons-material/Paid";

const values = [
  {
    icon: <ExploreIcon fontSize="large" color="primary" />,
    title: "Curated experiences",
    text: "Every package is handpicked so you spend your time enjoying the destination, not planning it.",
  },
  {
    icon: <PaidIcon fontSize="large" color="primary" />,
    title: "Honest pricing",
    text: "The price you see is the price you pay. No hidden fees, no surprises at checkout.",
  },
  {
    icon: <VerifiedUserIcon fontSize="large" color="primary" />,
    title: "Trusted & reliable",
    text: "We work with vetted partners so your trip runs smoothly from the first day to the last.",
  },
  {
    icon: <SupportAgentIcon fontSize="large" color="primary" />,
    title: "Friendly support",
    text: "Questions before or during your trip? Our team is always a message away.",
  },
];

const stats = [
  { value: "6+", label: "Destinations" },
  { value: "1,000+", label: "Happy travelers" },
  { value: "10+", label: "Years of experience" },
  { value: "4.9/5", label: "Average rating" },
];

export default function About() {
  const navigate = useNavigate();

  return (
    <>
      <Box
        sx={{
          py: { xs: 6, md: 10 },
          px: 2,
          color: "text.primary",
          background: "linear-gradient(135deg, #F5EEE1 0%, #CFE0EC 100%)",
        }}
      >
        <Typography variant="h3" sx={{ fontWeight: 700, fontSize: { xs: "2rem", md: "3rem" } }}>
          About us
        </Typography>
        <Typography sx={{ mt: 2, maxWidth: 640, mx: "auto" }}>
          We turn travel dreams into well-planned journeys.
        </Typography>
      </Box>

      <Box sx={{ maxWidth: 1100, mx: "auto", p: { xs: 2, md: 4 }, boxSizing: "border-box", textAlign: "left" }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
          Our story
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Our travel agency started with a simple idea: planning a holiday should be as enjoyable as the holiday
          itself. We bring together the best destinations, honest prices and a booking process that takes minutes.
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 5 }}>
          Whether you dream of a romantic city break, a tropical escape or a cultural getaway, we make it easy to
          find the right package, reserve your seats and keep every trip organized in one place.
        </Typography>

        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
            mb: 6,
          }}
        >
          {stats.map((s) => (
            <Paper key={s.label} sx={{ p: 3, textAlign: "center", borderRadius: 3 }}>
              <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
                {s.value}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {s.label}
              </Typography>
            </Paper>
          ))}
        </Box>

        <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
          Why travel with us
        </Typography>
        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 240px), 1fr))",
            mb: 6,
          }}
        >
          {values.map((v) => (
            <Paper key={v.title} sx={{ p: 3, borderRadius: 3 }}>
              {v.icon}
              <Typography variant="h6" sx={{ mt: 1, mb: 1 }}>
                {v.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {v.text}
              </Typography>
            </Paper>
          ))}
        </Box>

        <Box sx={{ textAlign: "center" }}>
          <Button variant="contained" size="large" onClick={() => navigate("/")}>
            Explore our packages
          </Button>
        </Box>
      </Box>
    </>
  );
}
