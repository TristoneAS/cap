"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Paper,
  Typography,
} from "@mui/material";
import { Refresh, Save } from "@mui/icons-material";
import DashboardShell from "@/app/components/DashboardShell";
import { BRAND } from "@/libs/theme_palette";
import {
  PAGE_MAX_WIDTH,
  pageSubtitleSx,
  pageTitleSx,
  tablePaperSx,
} from "@/libs/table_ui";

export default function ProcesosAreasPokaYokeConfig() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/procesos/areas-poka-yoke");
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "No se pudo cargar la configuración");
        setRows([]);
        setSelected(new Set());
        return;
      }
      const list = data.data || [];
      setRows(list);
      setSelected(
        new Set(
          list.filter((a) => a.poka_habilitado).map((a) => String(a.id_area)),
        ),
      );
    } catch {
      setError("Error de conexión");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = (id) => {
    const key = String(id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setSuccess("");
  };

  const toggleAll = (checked) => {
    if (checked) {
      setSelected(new Set(rows.map((a) => String(a.id_area))));
    } else {
      setSelected(new Set());
    }
    setSuccess("");
  };

  const allChecked = rows.length > 0 && selected.size === rows.length;
  const someChecked = selected.size > 0 && selected.size < rows.length;

  const guardar = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/procesos/areas-poka-yoke", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_areas: [...selected].map((s) => Number(s)),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "No se pudo guardar");
        return;
      }
      setSuccess(data.message || "Guardado");
      load();
    } catch {
      setError("Error de conexión al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell selectedItemId="procesos-areas-poka-yoke">
      <Box sx={{ maxWidth: PAGE_MAX_WIDTH, mx: "auto", py: 2, px: { xs: 1, sm: 2 } }}>
        <Typography sx={pageTitleSx}>Áreas con Poka Yoke</Typography>
        <Typography sx={pageSubtitleSx}>
          Marque las áreas donde la auditoría LPA incluirá el checklist Poka Yoke. En las demás
          áreas no se mostrarán esas preguntas.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}

        <Paper sx={{ ...tablePaperSx, p: 2 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              mb: 1.5,
              flexWrap: "wrap",
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={allChecked}
                  indeterminate={someChecked}
                  onChange={(e) => toggleAll(e.target.checked)}
                  disabled={loading || !rows.length}
                />
              }
              label={
                <Typography sx={{ fontWeight: 700, fontSize: "0.9rem" }}>
                  Seleccionar todas
                </Typography>
              }
            />
            <Typography variant="caption" sx={{ color: BRAND.muted, ml: "auto" }}>
              {selected.size} de {rows.length} área(s)
            </Typography>
            <Button
              size="small"
              startIcon={<Refresh />}
              onClick={load}
              disabled={loading}
              sx={{ textTransform: "none" }}
            >
              Actualizar
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
              disabled={saving || loading}
              onClick={guardar}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                bgcolor: BRAND.primary,
                "&:hover": { bgcolor: BRAND.primaryDark },
              }}
            >
              Guardar
            </Button>
          </Box>

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress sx={{ color: BRAND.primary }} />
            </Box>
          ) : rows.length === 0 ? (
            <Typography sx={{ color: BRAND.muted, py: 4, textAlign: "center" }}>
              No hay áreas activas en el catálogo
            </Typography>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
                gap: 0.5,
              }}
            >
              {rows.map((a) => (
                <FormControlLabel
                  key={a.id_area}
                  sx={{
                    m: 0,
                    px: 1,
                    py: 0.35,
                    borderRadius: 1,
                    border: `1px solid ${BRAND.border}`,
                    bgcolor: selected.has(String(a.id_area))
                      ? "rgba(21, 101, 192, 0.06)"
                      : "transparent",
                  }}
                  control={
                    <Checkbox
                      checked={selected.has(String(a.id_area))}
                      onChange={() => toggle(a.id_area)}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: "0.85rem", fontWeight: 600 }}>
                      {a.nombre}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}
        </Paper>
      </Box>
    </DashboardShell>
  );
}