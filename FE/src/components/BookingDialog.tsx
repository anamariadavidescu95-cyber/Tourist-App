import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { createBooking } from "../services/booking";
import { getCurrentUser } from "../services/userService";
import { logout } from "../services/auth";

interface Props {
  open: boolean;
  packageId: string | null;
  packageTitle?: string;
  onClose: () => void;
}

export default function BookingDialog({ open, packageId, packageTitle, onClose }: Props) {
  const navigate = useNavigate();
  const [customerName, setCustomerName] = useState("");
  const [numberOfPeople, setNumberOfPeople] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    getCurrentUser()
      .then((user) =>
        setCustomerName(`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.username)
      )
      .catch((err) => {
        console.error(err);
        logout();
        navigate("/login");
      });
  }, [open, navigate]);

  const handleClose = () => {
    setNumberOfPeople(1);
    setError("");
    onClose();
  };

  const handleConfirm = async () => {
    if (!packageId) return;
    try {
      await createBooking({ packageId: Number(packageId), numberOfPeople });
      handleClose();
      navigate("/bookings");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error && err.message.includes("409")
          ? "You have already booked this package."
          : "Could not create booking. Please try again."
      );
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Create Booking{packageTitle ? ` – ${packageTitle}` : ""}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          margin="normal"
          label="Name"
          value={customerName}
          slotProps={{ input: { readOnly: true } }}
        />
        <TextField
          fullWidth
          type="number"
          margin="normal"
          label="Number of Persons"
          value={numberOfPeople}
          onChange={(e) => setNumberOfPeople(Math.max(1, Number(e.target.value)))}
        />
        {error && (
          <Typography color="error" variant="body2">
            {error}
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button variant="contained" onClick={handleConfirm}>
          Confirm Booking
        </Button>
      </DialogActions>
    </Dialog>
  );
}
