import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import getPackages from "../../services/packageService";
import {
  createPackage, deletePackage, updatePackage, type PackageInput,
} from "../../services/admin";
import { useLoad } from "./useLoad";

const empty = {
  title: "", destination: "", price: "", description: "",
  available_seats: "", duration: "", image_url: "", start_date: "",
};
type Form = typeof empty;

const fields: { key: keyof Form; label: string; type?: string }[] = [
  { key: "title", label: "Title" },
  { key: "destination", label: "Destination" },
  { key: "price", label: "Price", type: "number" },
  { key: "available_seats", label: "Available seats", type: "number" },
  { key: "duration", label: "Duration (e.g. 7 days)" },
  { key: "start_date", label: "Start date", type: "date" },
  { key: "image_url", label: "Image URL" },
  { key: "description", label: "Description" },
];

export default function AdminPackages() {
  const { data, error, reload, setError } = useLoad(getPackages);
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);

  const save = async () => {
    if (!editing) return;
    const { form } = editing;
    const body: PackageInput = {
      ...form,
      price: Number(form.price),
      available_seats: Number(form.available_seats),
    };
    try {
      if (editing.id) await updatePackage(editing.id, body);
      else await createPackage(body);
      setEditing(null);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await deletePackage(id);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box sx={{ mb: 2 }}>
        <Button variant="contained" onClick={() => setEditing({ id: null, form: empty })}>
          Add package
        </Button>
      </Box>
      <Table size="small">
        <TableHead>
          <TableRow>
            {["#", "Title", "Destination", "Price", "Seats", "Starts", ""].map((h) => (
              <TableCell key={h}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {data?.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.id}</TableCell>
              <TableCell>{p.title}</TableCell>
              <TableCell>{p.destination}</TableCell>
              <TableCell>€{p.price}</TableCell>
              <TableCell>{p.availableSeats}</TableCell>
              <TableCell>{p.startDate}</TableCell>
              <TableCell>
                <Button
                  size="small"
                  onClick={() =>
                    setEditing({
                      id: p.id,
                      form: {
                        title: p.title, destination: p.destination, price: String(p.price),
                        description: p.description, available_seats: String(p.availableSeats),
                        duration: p.duration, image_url: p.imageUrl, start_date: p.startDate,
                      },
                    })
                  }
                >
                  Edit
                </Button>
                <Button size="small" color="error" onClick={() => remove(p.id, p.title)}>
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? "Edit package" : "Add package"}</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          {fields.map((f) => (
            <TextField
              key={f.key}
              label={f.label}
              type={f.type}
              size="small"
              value={editing?.form[f.key] ?? ""}
              slotProps={f.type === "date" ? { inputLabel: { shrink: true } } : undefined}
              onChange={(e) =>
                setEditing((cur) => cur && { ...cur, form: { ...cur.form, [f.key]: e.target.value } })
              }
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
