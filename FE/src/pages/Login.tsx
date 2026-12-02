import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import OutlinedInput from "@mui/material/OutlinedInput";
import Typography from "@mui/material/Typography";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { login, getCurrentUser } from "../services/userService";

export default function Login() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
  try {
    const result = await login({
      identifier,
      password,
    });

    localStorage.setItem(
      "access_token",
      result.access_token
    );

    const user = await getCurrentUser().catch(() => null);
    navigate(user?.isAdmin ? "/admin" : "/");
  } catch (error) {
    console.error(error);
  }
};

// const logout = () => {
//   localStorage.removeItem(
//     "access_token"
//   );

//   navigate("/login");
// };


  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        mt: { xs: 4, md: 10 },
        mb: 4,
        px: 2,
      }}
    >
      <Typography variant="h4" sx={{ mb: 4 }}>
        Login into your account
      </Typography>

      <FormControl
        sx={{ width: "100%", maxWidth: 300, mb: 2 }}
        variant="outlined"
      >
        <InputLabel>Email or Username</InputLabel>

        <OutlinedInput
          value={identifier}
          onChange={(e) =>
            setIdentifier(e.target.value)
          }
          label="Email or Username"
        />
      </FormControl>

      <FormControl
        sx={{ width: "100%", maxWidth: 300 }}
        variant="outlined"
      >
        <InputLabel>Password</InputLabel>

        <OutlinedInput
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          label="Password"
          endAdornment={
            <InputAdornment position="end">
              <IconButton
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? (
                  <VisibilityOff />
                ) : (
                  <Visibility />
                )}
              </IconButton>
            </InputAdornment>
          }
        />
      </FormControl>

      <Button
        sx={{ mt: 4, width: "100%", maxWidth: 300 }}
        variant="contained"
        onClick={handleLogin}
      >
        Login
      </Button>

      <Button
        sx={{ mt: 2 }}
        variant="text"
        onClick={() => navigate("/register")}
      >
        Don't have an account? Register
      </Button>
    </Box>
  );
}