"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  InputAdornment,
} from "@mui/material";
import { PersonSearch, Add, Delete, Edit, Search } from "@mui/icons-material";
import { nombreCompletoEmpleado } from "@/libs/empleado_mapper";
import { MODULO_LABEL } from "@/libs/procesos_notificar_constants";
import DashboardShell from "@/app/components/DashboardShell";
import { BRAND } from "@/libs/theme_palette";
import {
  PAGE_MAX_WIDTH,
  pageSubtitleSx,
  pageTitleSx,
  tableEmptyCellSx,
  tableHeadCellSx,
  tableHeadRowSx,
  tablePaperSx,
  tableToolbarSx,
} from "@/libs/table_ui";

const AREA_OPCIONES = [
  { value: "mantenimiento", label: "Mantenimiento" },
  { value: "procesos", label: "Procesos" },
];

function labelArea(modulo) {
  return MODULO_LABEL[modulo] || modulo || "—";
}

export default function ProcesosNotificarCatalog() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selected, setSelected] = useState(null);
  const [editId, setEditId] = useState(null);

  const [empIdBusqueda, setEmpIdBusqueda] = useState("");
  const [empleado, setEmpleado] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [modulo, setModulo] = useState("");

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/procesos/notificar");
      const data = await res.json();
      setRows(res.ok && data.success ? data.data || [] : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const resetForm = () => {
    setEmpIdBusqueda("");
    setEmpleado(null);
    setModulo("");
    setEditId(null);
    setSelected(null);
  };

  const buscarEmpleado = async () => {
    const id = empIdBusqueda.trim();
    if (!id) return;

    setBuscando(true);
    setError("");
    setSuccess("");
    setEmpleado(null);

    try {
      const res = await fetch(`/api/empleados/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Empleado no encontrado");
        return;
      }
      setEmpleado(data.data);
    } catch {
      setError("Error de conexión al buscar empleado");
    } finally {
      setBuscando(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") buscarEmpleado();
  };

  const startEdit = () => {
    if (!selected) return;
    setEditId(selected.id_destinatario);
    setModulo(selected.modulo || "");
    setEmpIdBusqueda(String(selected.emp_id));
    setEmpleado({
      emp_id: selected.emp_id,
      emp_nombre: selected.nombre,
      emp_correo: selected.correo,
    });
    setError("");
    setSuccess("");
  };

  const guardar = async () => {
    const empId = editId
      ? String(empleado?.emp_id ?? empIdBusqueda).trim()
      : empleado?.emp_id;
    if (!empId) {
      setError("Busque un empleado por emp_id.");
      return;
    }
    if (!modulo) {
      setError("Seleccione área: Mantenimiento o Procesos.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const url = editId
        ? `/api/procesos/notificar/${editId}`
        : "/api/procesos/notificar";
      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emp_id: empId, modulo }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar");
        return;
      }
      setSuccess(data.message || "Guardado");
      resetForm();
      await loadRows();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async () => {
    if (!selected?.id_destinatario) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(
        `/api/procesos/notificar/${selected.id_destinatario}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo eliminar");
        return;
      }
      setSuccess(data.message || "Eliminado");
      resetForm();
      await loadRows();
    } catch {
      setError("Error de conexión");
    } finally {
      setDeleting(false);
    }
  };

  const nombreVista =
    empleado && nombreCompletoEmpleado(empleado) !== ""
      ? nombreCompletoEmpleado(empleado)
      : empleado?.emp_nombre || "—";

  return (
    <DashboardShell selectedItemId="procesos-notificar">
      <Box sx={{ maxWidth: PAGE_MAX_WIDTH, mx: "auto", py: 2, px: { xs: 2, md: 3 } }}>
        <Typography sx={pageTitleSx}>Notificar</Typography>
        <Typography sx={pageSubtitleSx}>
          Capture el emp_id y asigne el área <strong>Mantenimiento</strong> o{" "}
          <strong>Procesos</strong>. El nombre y el correo se toman del registro de
          empleados. El sistema envía correo según el estado del ticket en cada flujo.
        </Typography>

        {error ? (
          <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError("")}>
            {error}
          </Alert>
        ) : null}
        {success ? (
          <Alert severity="success" sx={{ mt: 2 }} onClose={() => setSuccess("")}>
            {success}
          </Alert>
        ) : null}

        <Paper sx={{ ...tablePaperSx, mt: 3, p: 2 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 2,
              alignItems: "start",
            }}
          >
            <TextField
              label="Número de empleado (emp_id)"
              value={empIdBusqueda}
              onChange={(e) => {
                setEmpIdBusqueda(e.target.value);
                if (!editId) setEmpleado(null);
              }}
              onKeyDown={handleKeyDown}
              disabled={Boolean(editId)}
              fullWidth
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Button
                        size="small"
                        onClick={buscarEmpleado}
                        disabled={buscando || Boolean(editId)}
                        startIcon={
                          buscando ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <Search />
                          )
                        }
                      >
                        Buscar
                      </Button>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              select
              label="Área"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
              fullWidth
              helperText="Mantenimiento: tickets abiertos/en proceso. Procesos: tickets resueltos pendientes de cierre."
            >
              {AREA_OPCIONES.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Nombre"
              value={empleado ? nombreVista : ""}
              fullWidth
              slotProps={{ input: { readOnly: true } }}
              placeholder="Busque un empleado"
            />
            <TextField
              label="Correo"
              value={empleado?.emp_correo ?? ""}
              fullWidth
              slotProps={{ input: { readOnly: true } }}
              placeholder="—"
            />
          </Box>

          <Box sx={{ display: "flex", gap: 1, mt: 2, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              onClick={guardar}
              disabled={saving || (!editId && !empleado) || !modulo}
              startIcon={
                saving ? <CircularProgress size={18} color="inherit" /> : <Add />
              }
              sx={{ bgcolor: BRAND, "&:hover": { bgcolor: BRAND } }}
            >
              {editId ? "Actualizar" : "Agregar"}
            </Button>
            {editId ? (
              <Button variant="outlined" onClick={resetForm}>
                Cancelar edición
              </Button>
            ) : null}
            {selected && !editId ? (
              <>
                <Button
                  variant="outlined"
                  startIcon={<Edit />}
                  onClick={startEdit}
                >
                  Editar
                </Button>
                <Button
                  color="error"
                  variant="outlined"
                  startIcon={
                    deleting ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      <Delete />
                    )
                  }
                  onClick={eliminar}
                  disabled={deleting}
                >
                  Eliminar
                </Button>
              </>
            ) : null}
          </Box>
        </Paper>

        <Paper sx={{ ...tablePaperSx, mt: 3 }}>
          <Box sx={tableToolbarSx}>
            <Typography fontWeight={600}>Personas registradas</Typography>
            <PersonSearch fontSize="small" color="action" />
          </Box>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress sx={{ color: BRAND }} />
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={tableHeadRowSx}>
                    <TableCell sx={tableHeadCellSx}>Área</TableCell>
                    <TableCell sx={tableHeadCellSx}>emp_id</TableCell>
                    <TableCell sx={tableHeadCellSx}>Nombre</TableCell>
                    <TableCell sx={tableHeadCellSx}>Correo</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!rows.length ? (
                    <TableRow>
                      <TableCell colSpan={4} sx={tableEmptyCellSx}>
                        Sin registros
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map((row) => {
                      const isSel =
                        selected?.id_destinatario === row.id_destinatario;
                      return (
                        <TableRow
                          key={row.id_destinatario}
                          hover
                          selected={isSel}
                          onClick={() => setSelected(isSel ? null : row)}
                          sx={{ cursor: "pointer" }}
                        >
                          <TableCell>{labelArea(row.modulo)}</TableCell>
                          <TableCell>{row.emp_id}</TableCell>
                          <TableCell>{row.nombre}</TableCell>
                          <TableCell>{row.correo}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>
    </DashboardShell>
  );
}