import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { getStats } from "../../services/admin";
import { useLoad } from "./useLoad";

export default function AdminDashboard() {
  const { data, error } = useLoad(getStats);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return null;

  const cards: [string, string | number][] = [
    ["Users", data.users],
    ["Packages", data.packages],
    ["Bookings", data.bookings],
    ["Pending", data.bookings_by_status.pending],
    ["Confirmed", data.bookings_by_status.confirmed],
    ["Cancelled", data.bookings_by_status.cancelled],
    ["Revenue", `€${data.revenue.toLocaleString()}`],
    ["Messages", data.messages],
  ];

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 2 }}>
      {cards.map(([label, value]) => (
        <Card key={label}>
          <CardContent>
            <Typography color="text.secondary">{label}</Typography>
            <Typography variant="h4" data-testid={`stat-${label}`}>{value}</Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
