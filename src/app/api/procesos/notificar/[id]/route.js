import { capDb } from "@/libs/cap_db";
import { jsonError, jsonOk, parseId, softDelete } from "@/libs/api_helpers";
import {
  normalizeDestinatarioInput,
  resolverEmpleadoDestinatario,
  validarDestinatarioInput,
} from "@/libs/procesos_notificar_destinatarios";

export async function PUT(request, { params }) {
  try {
    const id = parseId(await params, "id");
    const body = await request.json();
    const input = normalizeDestinatarioInput(body);
    const val = validarDestinatarioInput(input);
    if (!val.ok) return jsonError(val.error, 400);

    const [existing] = await capDb.query(
      `SELECT id_destinatario, emp_id FROM procesos_notificar_destinatarios
       WHERE id_destinatario = ? AND estado = 'activo'`,
      [id],
    );
    if (!existing.length) return jsonError("Registro no encontrado", 404);

    const empId = String(input.emp_id || existing[0].emp_id).trim();
    const emp = await resolverEmpleadoDestinatario(empId);
    if (!emp.ok) return jsonError(emp.error, emp.status || 400);

    const [dup] = await capDb.query(
      `SELECT id_destinatario FROM procesos_notificar_destinatarios
       WHERE modulo = ? AND emp_id = ? AND id_destinatario <> ? AND estado = 'activo'`,
      [input.modulo, emp.emp_id, id],
    );
    if (dup.length) {
      return jsonError(
        "Otra fila ya tiene a esa persona en el mismo área (Mantenimiento/Procesos).",
        409,
      );
    }

    await capDb.query(
      `UPDATE procesos_notificar_destinatarios
       SET modulo = ?, emp_id = ?, nombre = ?, correo = ?
       WHERE id_destinatario = ?`,
      [input.modulo, emp.emp_id, emp.nombre, emp.correo, id],
    );

    return jsonOk(
      {
        id_destinatario: Number(id),
        modulo: input.modulo,
        emp_id: emp.emp_id,
        nombre: emp.nombre,
        correo: emp.correo,
      },
      "Destinatario actualizado",
    );
  } catch (error) {
    return jsonError("Error al actualizar destinatario", 500, error.message);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const id = parseId(await params, "id");
    const row = await softDelete(
      capDb,
      "procesos_notificar_destinatarios",
      "id_destinatario",
      id,
    );
    if (!row) return jsonError("Registro no encontrado", 404);
    return jsonOk(
      null,
      `Destinatario "${row.nombre || row.emp_id || id}" eliminado`,
    );
  } catch (error) {
    return jsonError("Error al eliminar destinatario", 500, error.message);
  }
}