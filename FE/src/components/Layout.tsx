import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Box from "@mui/material/Box";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Chatbot from "./Chatbot";
import { getAuthToken } from "../services/auth";
import { getCurrentUser } from "../services/userService";

export default function Layout() {
  const { pathname } = useLocation();
  const token = getAuthToken();
  const [admin, setAdmin] = useState<{ token: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!token) return;
    getCurrentUser()
      .then((u) => setAdmin({ token, isAdmin: !!u.isAdmin }))
      .catch(() => setAdmin({ token, isAdmin: false }));
  }, [token, pathname]);

  const isAdmin = !!token && admin?.token === token && admin.isAdmin;

  // admins only see the backoffice
  if (isAdmin && pathname !== "/admin") {
    return <Navigate to="/admin" replace />;
  }

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar isAdmin={isAdmin} />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      {!isAdmin && <Footer />}
      <Chatbot admin={isAdmin} />
    </Box>
  );
}
