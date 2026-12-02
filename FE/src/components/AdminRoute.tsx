import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import { isAuthenticated } from "../services/auth";
import { getCurrentUser } from "../services/userService";

export default function AdminRoute({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "allowed" | "denied">("loading");

  useEffect(() => {
    if (!isAuthenticated()) return;
    getCurrentUser()
      .then((u) => setState(u.isAdmin ? "allowed" : "denied"))
      .catch(() => setState("denied"));
  }, []);

  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  if (state === "denied") return <Navigate to="/" replace />;
  if (state === "loading") {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress aria-label="Checking permissions" />
      </Box>
    );
  }
  return <>{children}</>;
}
