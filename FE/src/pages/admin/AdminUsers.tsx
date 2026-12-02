import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { getAdminUsers, setUserAdmin } from "../../services/admin";
import { useLoad } from "./useLoad";

export default function AdminUsers() {
  const { data, error, reload, setError } = useLoad(getAdminUsers);

  const toggle = async (id: number, isAdmin: boolean) => {
    try {
      await setUserAdmin(id, isAdmin);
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
            {["#", "Username", "Name", "Email", "Bookings", "Role", ""].map((h) => (
              <TableCell key={h}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {data?.map((u) => (
            <TableRow key={u.id}>
              <TableCell>{u.id}</TableCell>
              <TableCell>{u.username}</TableCell>
              <TableCell>{u.first_name} {u.last_name}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>{u.bookings}</TableCell>
              <TableCell>
                <Chip size="small" label={u.is_admin ? "Admin" : "User"} color={u.is_admin ? "primary" : "default"} />
              </TableCell>
              <TableCell>
                <Button size="small" onClick={() => toggle(u.id, !u.is_admin)}>
                  {u.is_admin ? "Remove admin" : "Make admin"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
