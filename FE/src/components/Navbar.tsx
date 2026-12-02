import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import MenuIcon from "@mui/icons-material/Menu";
import HomeIcon from "@mui/icons-material/Home";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import InfoIcon from "@mui/icons-material/Info";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import FavoriteIcon from "@mui/icons-material/Favorite";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { isAuthenticated, logout } from "../services/auth";

export default function Navbar({ isAdmin = false }: { isAdmin?: boolean }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [menuOpen, setMenuOpen] = useState(false);
  // re-evaluate auth state on every navigation
  useLocation();
  const loggedIn = isAuthenticated();

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  if (isAdmin) {
    return (
      <AppBar position="sticky">
        <Toolbar>
          <AdminPanelSettingsIcon sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Backoffice
          </Typography>
          <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>
    );
  }

  const leftLinks = [
    { to: "/", label: "Home", icon: <HomeIcon /> },
    { to: "/calendar", label: "Calendar", icon: <CalendarMonthIcon /> },
    { to: "/about", label: "About us", icon: <InfoIcon /> },
    { to: "/contact", label: "Contact", icon: <ContactMailIcon /> },
  ];
  const rightLinks = [
    { to: "/favorites", label: "Favorites", icon: <FavoriteIcon color="error" /> },
    { to: "/bookings", label: "Booked", icon: <ConfirmationNumberIcon color="primary" /> },
  ];
  const authLink = { to: "/login", label: "Login", icon: <LoginIcon /> };

  const desktopLink = (l: (typeof leftLinks)[number]) => (
    <Button
      key={l.to}
      component={NavLink}
      to={l.to}
      end={l.to === "/"}
      color="inherit"
      startIcon={l.icon}
      sx={{ "&.active": { bgcolor: "rgba(79,115,150,0.14)" } }}
    >
      {l.label}
    </Button>
  );

  if (isMobile) {
    const all = [...leftLinks, ...rightLinks, ...(loggedIn ? [] : [authLink])];
    return (
      <AppBar position="sticky">
        <Toolbar>
          <IconButton color="inherit" edge="start" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, fontWeight: 700 }}>
            Travel Agency
          </Typography>
        </Toolbar>
        <Drawer anchor="left" open={menuOpen} onClose={() => setMenuOpen(false)}>
          <List sx={{ width: 240 }}>
            {all.map((l) => (
              <ListItemButton
                key={l.to}
                component={NavLink}
                to={l.to}
                end={l.to === "/"}
                onClick={() => setMenuOpen(false)}
                sx={{ "&.active": { bgcolor: "action.selected" } }}
              >
                <ListItemIcon>{l.icon}</ListItemIcon>
                <ListItemText primary={l.label} />
              </ListItemButton>
            ))}
            {loggedIn && (
              <ListItemButton onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon />
                </ListItemIcon>
                <ListItemText primary="Logout" />
              </ListItemButton>
            )}
          </List>
        </Drawer>
      </AppBar>
    );
  }

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ gap: 1 }}>
        {leftLinks.map(desktopLink)}
        <Box sx={{ flexGrow: 1 }} />
        {rightLinks.map(desktopLink)}
        {loggedIn ? (
          <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
            Logout
          </Button>
        ) : (
          desktopLink(authLink)
        )}
      </Toolbar>
    </AppBar>
  );
}
