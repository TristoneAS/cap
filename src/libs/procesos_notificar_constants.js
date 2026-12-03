/** Constantes compartidas (cliente/servidor); sin dependencias de servidor. */

export const MODULOS_NOTIFICAR = ["mantenimiento", "procesos"];

export const MODULO_LABEL = {
  mantenimiento: "Mantenimiento",
  procesos: "Procesos",
};

export function normalizeModuloNotificar(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return MODULOS_NOTIFICAR.includes(v) ? v : "";
}