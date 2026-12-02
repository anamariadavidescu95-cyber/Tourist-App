import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { getAdminMessages } from "../../services/admin";
import { useLoad } from "./useLoad";

export default function AdminMessages() {
  const { data, error } = useLoad(getAdminMessages);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (data?.length === 0) return <Typography>No messages yet.</Typography>;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {data?.map((m) => (
        <Card key={m.id}>
          <CardContent sx={{ textAlign: "left" }}>
            <Typography sx={{ fontWeight: 600 }}>
              {m.name} · {m.email}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {new Date(m.created_at).toLocaleString()}
            </Typography>
            <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>{m.message}</Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
