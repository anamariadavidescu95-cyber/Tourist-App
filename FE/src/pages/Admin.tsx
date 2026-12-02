import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AdminDashboard from "./admin/AdminDashboard";
import AdminPackages from "./admin/AdminPackages";
import AdminBookings from "./admin/AdminBookings";
import AdminUsers from "./admin/AdminUsers";
import AdminMessages from "./admin/AdminMessages";

const tabs = [
  { label: "Dashboard", element: <AdminDashboard /> },
  { label: "Packages", element: <AdminPackages /> },
  { label: "Bookings", element: <AdminBookings /> },
  { label: "Users", element: <AdminUsers /> },
  { label: "Messages", element: <AdminMessages /> },
];

export default function Admin() {
  const [tab, setTab] = useState(0);

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", p: { xs: 2, md: 4 }, boxSizing: "border-box", textAlign: "left" }}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
        Backoffice
      </Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 3 }}>
        {tabs.map((t) => (
          <Tab key={t.label} label={t.label} />
        ))}
      </Tabs>
      {tabs[tab].element}
    </Box>
  );
}
