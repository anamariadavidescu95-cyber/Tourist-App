import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ChatIcon from "@mui/icons-material/Chat";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import { getBookings } from "../services/booking";
import { getStats } from "../services/admin";
import { isAuthenticated } from "../services/auth";
import {
  ADMIN_GREETING_TEXT,
  ADMIN_UNAVAILABLE_TEXT,
  askAssistant,
  summarizeStats,
  buildBookingReply,
  detectIntent,
  GREETING_TEXT,
  HELP_TEXT,
  LOGIN_TEXT,
} from "../services/chatbot";

interface Message {
  from: "bot" | "user";
  text: string;
}

export default function Chatbot({ admin = false }: { admin?: boolean }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", text: admin ? ADMIN_GREETING_TEXT : GREETING_TEXT },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, open]);

  const fallbackReply = async (text: string): Promise<string[]> => {
    if (admin) {
      try {
        return [ADMIN_UNAVAILABLE_TEXT, ...summarizeStats(await getStats())];
      } catch {
        return [ADMIN_UNAVAILABLE_TEXT];
      }
    }
    const intent = detectIntent(text);
    if (intent === "greeting") return [GREETING_TEXT];
    if (intent === "help") return [HELP_TEXT];
    if (!isAuthenticated()) return [LOGIN_TEXT];
    try {
      return buildBookingReply(text, await getBookings());
    } catch {
      return ["Sorry, I couldn't load your bookings right now. Please try again."];
    }
  };

  const reply = async (text: string, previous: Message[]): Promise<string[]> => {
    const history = [...previous, { from: "user" as const, text }].map((m) => ({
      role: m.from === "user" ? ("user" as const) : ("assistant" as const),
      content: m.text,
    }));
    try {
      return [await askAssistant(history, admin)];
    } catch {
      return fallbackReply(text);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { from: "user", text }]);
    setBusy(true);
    const answers = await reply(text, messages);
    setMessages((m) => [...m, ...answers.map((a) => ({ from: "bot" as const, text: a }))]);
    setBusy(false);
  };

  return (
    <>
      {open && (
        <Paper
          elevation={8}
          role="dialog"
          aria-label="Chatbot"
          sx={{
            position: "fixed", bottom: 88, right: 24, width: { xs: "calc(100vw - 48px)", sm: 360 },
            height: 460, display: "flex", flexDirection: "column", borderRadius: 3,
            overflow: "hidden", zIndex: 1300,
          }}
        >
          <Box sx={{ bgcolor: "primary.main", color: "primary.contrastText", px: 2, py: 1,
            display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography sx={{ fontWeight: 600 }}>{admin ? "Admin Assistant" : "Travel Assistant"}</Typography>
            <IconButton size="small" color="inherit" aria-label="Close chat" onClick={() => setOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
            {messages.map((m, i) => (
              <Box
                key={i}
                sx={{
                  alignSelf: m.from === "user" ? "flex-end" : "flex-start", maxWidth: "85%",
                  px: 1.5, py: 1, borderRadius: 2, textAlign: "left", fontSize: 14,
                  bgcolor: m.from === "user" ? "primary.main" : "grey.200",
                  color: m.from === "user" ? "primary.contrastText" : "text.primary",
                }}
              >
                {m.text}
              </Box>
            ))}
            {admin || isAuthenticated() ? null : (
              <Typography variant="caption" color="text.secondary">
                <Link to="/login">Log in</Link> to see your bookings.
              </Typography>
            )}
            <div ref={endRef} />
          </Box>
          <Box
            component="form"
            onSubmit={(e) => { e.preventDefault(); send(); }}
            sx={{ display: "flex", gap: 1, p: 1, borderTop: 1, borderColor: "divider" }}
          >
            <TextField
              size="small" fullWidth placeholder={admin ? "Ask about bookings, users, revenue…" : "Ask about your bookings…"}
              value={input} onChange={(e) => setInput(e.target.value)}
              slotProps={{ htmlInput: { "aria-label": "Chat message" } }}
            />
            <IconButton type="submit" color="primary" aria-label="Send" disabled={busy || !input.trim()}>
              <SendIcon />
            </IconButton>
          </Box>
        </Paper>
      )}
      <Fab
        color="primary" aria-label="Open chat" onClick={() => setOpen((o) => !o)}
        sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1300 }}
      >
        <ChatIcon />
      </Fab>
    </>
  );
}
