import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { getAdminBookings, setBookingStatus, type BookingStatus } from "../../services/admin";
import { useLoad } from "./useLoad";

export default function AdminBookings() {
  const { data, error, reload, setError } = useLoad(getAdminBookings);

  const change = async (id: number, status: BookingStatus) => {
    try {
      await setBookingStatus(id, status);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Table size="small">
        <TableHead>
          <TableRow>
            {["#", "User", "Package", "Destination", "Starts", "People", "Status"].map((h) => (
              <TableCell key={h}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {data?.map((b) => (
            <TableRow key={b.id}>
              <TableCell>{b.id}</TableCell>
              <TableCell>{b.username}</TableCell>
              <TableCell>{b.package_title}</TableCell>
              <TableCell>{b.destination}</TableCell>
              <TableCell>{b.start_date}</TableCell>
              <TableCell>{b.number_of_people}</TableCell>
              <TableCell>
                <Select
                  size="small"
                  value={b.status}
                  inputProps={{ "aria-label": `Status of booking ${b.id}` }}
                  onChange={(e) => change(b.id, e.target.value as BookingStatus)}
                >
                  {["pending", "confirmed", "cancelled"].map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </Select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
