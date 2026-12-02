import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import PlaceIcon from "@mui/icons-material/Place";
import ScheduleIcon from "@mui/icons-material/Schedule";
import { sendContactMessage } from "../services/contact";

const info = [
  { icon: <PlaceIcon color="primary" />, label: "Address", value: "12 Travel Street, Bucharest, Romania" },
  { icon: <PhoneIcon color="primary" />, label: "Phone", value: "+40 700 000 000" },
  { icon: <EmailIcon color="primary" />, label: "Email", value: "hello@travelagency.com" },
  { icon: <ScheduleIcon color="primary" />, label: "Opening hours", value: "Mon – Fri, 09:00 – 18:00" },
];

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [touched, setTouched] = useState(false);

  const emailInvalid = touched && !EMAIL_REGEX.test(form.email);
  const nameInvalid = touched && !form.name.trim();
  const messageInvalid = touched && !form.message.trim();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!form.name.trim() || !form.message.trim() || !EMAIL_REGEX.test(form.email)) return;

    setStatus("sending");
    try {
      await sendContactMessage(form);
      setStatus("success");
      setForm({ name: "", email: "", message: "" });
      setTouched(false);
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [field]: e.target.value });
    setStatus("idle");
  };

  return (
    <>
      <Box
        sx={{
          py: { xs: 6, md: 8 },
          px: 2,
          color: "text.primary",
          background: "linear-gradient(135deg, #F5EEE1 0%, #CFE0EC 100%)",
        }}
      >
        <Typography variant="h3" sx={{ fontWeight: 700, fontSize: { xs: "2rem", md: "3rem" } }}>
          Contact us
        </Typography>
        <Typography sx={{ mt: 2 }}>We'd love to hear from you. Send us a message and we'll reply soon.</Typography>
      </Box>

      <Box
        sx={{
          maxWidth: 1100,
          mx: "auto",
          p: { xs: 2, md: 4 },
          boxSizing: "border-box",
          display: "grid",
          gap: 4,
          gridTemplateColumns: { xs: "1fr", md: "3fr 2fr" },
          textAlign: "left",
          alignItems: "start",
        }}
      >
        <Paper component="form" onSubmit={handleSubmit} noValidate sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
            Send us a message
          </Typography>

          <TextField
            fullWidth
            margin="normal"
            label="Name"
            value={form.name}
            onChange={update("name")}
            error={nameInvalid}
            helperText={nameInvalid ? "Please enter your name" : ""}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Email"
            type="email"
            value={form.email}
            onChange={update("email")}
            error={emailInvalid}
            helperText={emailInvalid ? "Please enter a valid email" : ""}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Message"
            multiline
            minRows={5}
            value={form.message}
            onChange={update("message")}
            error={messageInvalid}
            helperText={messageInvalid ? "Please write a message" : ""}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />

          {status === "success" && (
            <Alert severity="success" sx={{ mt: 2 }}>
              Thank you! Your message has been sent.
            </Alert>
          )}
          {status === "error" && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Something went wrong. Please try again.
            </Alert>
          )}

          <Button type="submit" variant="contained" size="large" disabled={status === "sending"} sx={{ mt: 2 }}>
            {status === "sending" ? "Sending..." : "Send message"}
          </Button>
        </Paper>

        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
            Get in touch
          </Typography>
          <Box sx={{ display: "grid", gap: 2.5 }}>
            {info.map((i) => (
              <Box key={i.label} sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                {i.icon}
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    {i.label}
                  </Typography>
                  <Typography>{i.value}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Paper>
      </Box>
    </>
  );
}
