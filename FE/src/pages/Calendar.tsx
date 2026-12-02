import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { getBookings } from "../services/booking";
import type { BookingResponse } from "../types/Booking";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Trips are shown from their start date for the package duration ("5 days")
function tripRange(b: BookingResponse): { start: Date; end: Date } | null {
  if (!b.startDate) return null;
  const [y, m, d] = b.startDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const days = parseInt(b.duration ?? "", 10) || 1;
  const start = new Date(y, m - 1, d);
  const end = new Date(y, m - 1, d + days - 1);
  return { start, end };
}

export default function Calendar() {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [bookings, setBookings] = useState<BookingResponse[]>([]);

  useEffect(() => {
    getBookings().then(setBookings).catch(console.error);
  }, []);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, BookingResponse[]>();
    for (const b of bookings) {
      const range = tripRange(b);
      if (!range) continue;
      for (let d = new Date(range.start); d <= range.end; d.setDate(d.getDate() + 1)) {
        const key = dayKey(d);
        map.set(key, [...(map.get(key) ?? []), b]);
      }
    }
    return map;
  }, [bookings]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const total = Math.ceil((offset + daysInMonth) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const date = new Date(month.getFullYear(), month.getMonth(), i - offset + 1);
      return { date, inMonth: date.getMonth() === month.getMonth() };
    });
  }, [month]);

  const shiftMonth = (delta: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));

  const upcoming = bookings
    .map((b) => ({ b, range: tripRange(b) }))
    .filter((x) => x.range && x.range.end >= new Date(today.getFullYear(), today.getMonth(), today.getDate()))
    .sort((a, b) => a.range!.start.getTime() - b.range!.start.getTime());

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", p: { xs: 2, md: 4 }, boxSizing: "border-box" }}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3, textAlign: "left" }}>
        My Calendar
      </Typography>

      <Paper sx={{ p: { xs: 1, md: 2 }, borderRadius: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <IconButton onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <ChevronLeftIcon />
          </IconButton>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h6">
              {month.toLocaleString("en", { month: "long", year: "numeric" })}
            </Typography>
            <Button size="small" onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}>
              Today
            </Button>
          </Box>
          <IconButton onClick={() => shiftMonth(1)} aria-label="Next month">
            <ChevronRightIcon />
          </IconButton>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 0.5 }}>
          {WEEKDAYS.map((d) => (
            <Typography key={d} variant="caption" sx={{ fontWeight: 600, textAlign: "center" }}>
              {d}
            </Typography>
          ))}
          {cells.map(({ date, inMonth }) => {
            const events = eventsByDay.get(dayKey(date)) ?? [];
            const isToday = dayKey(date) === dayKey(today);
            return (
              <Box
                key={date.toISOString()}
                sx={{
                  minHeight: { xs: 56, md: 96 },
                  p: 0.5,
                  borderRadius: 1,
                  border: "1px solid",
                  borderColor: isToday ? "primary.main" : "divider",
                  opacity: inMonth ? 1 : 0.4,
                  textAlign: "left",
                  overflow: "hidden",
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: isToday ? 700 : 400 }}>
                  {date.getDate()}
                </Typography>
                {events.map((b) => (
                  <Chip
                    key={b.id}
                    size="small"
                    color="primary"
                    label={b.packageTitle ?? `Booking #${b.id}`}
                    title={`${b.packageTitle} – ${b.numberOfPeople} person(s)`}
                    sx={{ display: "flex", mt: 0.5, maxWidth: "100%", fontSize: { xs: 9, md: 12 } }}
                  />
                ))}
              </Box>
            );
          })}
        </Box>
      </Paper>

      <Typography variant="h6" sx={{ mt: 4, mb: 2, textAlign: "left" }}>
        Upcoming trips
      </Typography>
      {upcoming.length === 0 && (
        <Typography color="text.secondary" sx={{ textAlign: "left" }}>
          No upcoming bookings.
        </Typography>
      )}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {upcoming.map(({ b, range }) => (
          <Paper key={b.id} sx={{ p: 2, borderRadius: 2, textAlign: "left" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {b.packageTitle}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {b.destination}
            </Typography>
            <Typography variant="body2">
              {range!.start.toLocaleDateString()} – {range!.end.toLocaleDateString()}
            </Typography>
            <Typography variant="body2">
              {b.numberOfPeople} person(s) · {b.status}
            </Typography>
          </Paper>
        ))}
      </Box>
    </Box>
  );
}
