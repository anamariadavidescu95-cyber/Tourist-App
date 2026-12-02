import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#4F7396", light: "#7FA0BE", dark: "#365671", contrastText: "#fff" },
    secondary: { main: "#8FB3CF", contrastText: "#1F2F3D" },
    warning: { main: "#E8A317" },
    success: { main: "#5B8C3A" },
    background: { default: "#FAF7F2", paper: "#FFFFFF" },
    text: { primary: "#27394A", secondary: "#6A7A89" },
    divider: "#E8E2D6",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "system-ui, 'Segoe UI', Roboto, sans-serif",
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiAppBar: {
      styleOverrides: { root: { backgroundColor: "#FFFFFF", color: "#27394A", backgroundImage: "none", boxShadow: "0 2px 10px rgba(39,57,74,0.10)" } },
    },
    MuiButton: {
      styleOverrides: { contained: { boxShadow: "0 4px 12px rgba(0,0,0,0.15)" } },
    },
    MuiCard: {
      styleOverrides: { root: { boxShadow: "0 4px 20px rgba(39,57,74,0.08)" } },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } },
    },
  },
});
