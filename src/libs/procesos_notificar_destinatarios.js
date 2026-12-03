import { capDb } from "@/libs/cap_db";
import { empleados } from "@/libs/empleados";
import { mapEmpleadoRow, nombreCompletoEmpleado } from "@/libs/empleado_mapper";
import { isValidEmail } from "@/libs/email_utils";
import { normalizeModuloNotificar } from "@/libs/procesos_notificar_constants";

export { MODULOS_NOTIFICAR, MODULO_LABEL, normalizeModuloNotificar } from "@/libs/procesos_notificar_constants";

export function normalizeDestinatarioInput(body) {
  const modulo = normalizeModuloNotificar(body.modulo);
  const emp_id = String(body.emp_id ?? "").trim();
  return { modulo, emp_id };
}

export function validarDestinatarioInput(fields) {
  if (!fields.modulo) {
    return { ok: false, error: "Seleccione el área: Mantenimiento o Procesos." };
  }
  if (!fields.emp_id) return { ok: false, error: "emp_id es requerido." };
  return { ok: true };
}

export async function resolverEmpleadoDestinatario(emp_id) {
  const id = String(emp_id ?? "").trim();
  if (!id) return { ok: false, error: "emp_id es requerido." };

  const [rows] = await empleados.query(
    "SELECT * FROM del_empleados WHERE emp_id = ?",
    [id],
  );
  if (!rows.length) {
    return { ok: false, error: "Empleado no encontrado.", status: 404 };
  }

  const mapped = mapEmpleadoRow(rows[0]);
  const nombre = nombreCompletoEmpleado(mapped) || mapped.emp_nombre || id;
  const correo = String(mapped.emp_correo ?? "").trim();

  if (!correo || !isValidEmail(correo)) {
    return {
      ok: false,
      error: "El empleado no tiene correo electrónico válido en el sistema.",
      status: 400,
    };
  }

  return {
    ok: true,
    emp_id: String(mapped.emp_id),
    nombre,
    correo,
  };
}

const LIST_SELECT = `
  SELECT d.id_destinatario, d.modulo, d.emp_id, d.nombre, d.correo,
         d.estado, d.fecha_creacion
  FROM procesos_notificar_destinatarios d
`;

export async function listProcesosNotificarDestinatarios(
  { soloActivos = true } = {},
  db = capDb,
) {
  const where = soloActivos ? "WHERE d.estado = 'activo'" : "";
  const [rows] = await db.query(
    `${LIST_SELECT}
     ${where}
     ORDER BY d.modulo ASC, d.nombre ASC, d.id_destinatario ASC`,
  );
  return rows;
}

/** Destinatarios activos del flujo (Mantenimiento o Procesos); no filtra por área de planta. */
export async function listDestinatariosActivosPorModulo(modulo, db = capDb) {
  const mod = normalizeModuloNotificar(modulo);
  if (!mod) return [];

  const [rows] = await db.query(
    `SELECT id_destinatario, emp_id, nombre, correo
     FROM procesos_notificar_destinatarios
     WHERE estado = 'activo' AND modulo = ?`,
    [mod],
  );
  return rows;
}