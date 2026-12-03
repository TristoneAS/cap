import { capDb } from "@/libs/cap_db";
import { jsonError, jsonOk } from "@/libs/api_helpers";
import {
  listProcesosNotificarDestinatarios,
  normalizeDestinatarioInput,
  resolverEmpleadoDestinatario,
  validarDestinatarioInput,
} from "@/libs/procesos_notificar_destinatarios";

export async function GET() {
  try {
    const rows = await listProcesosNotificarDestinatarios({ soloActivos: true });
    return jsonOk(rows);
  } catch (error) {
    return jsonError("Error al consultar destinatarios", 500, error.message);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const input = normalizeDestinatarioInput(body);
    const val = validarDestinatarioInput(input);
    if (!val.ok) return jsonError(val.error, 400);

    const emp = await resolverEmpleadoDestinatario(input.emp_id);
    if (!emp.ok) return jsonError(emp.error, emp.status || 400);

    const [dup] = await capDb.query(
      `SELECT id_destinatario, estado FROM procesos_notificar_destinatarios
       WHERE modulo = ? AND emp_id = ?`,
      [input.modulo, emp.emp_id],
    );

    if (dup.length) {
      if (dup[0].estado === "activo") {
        return jsonError(
          "Esa persona ya está registrada en esa área (Mantenimiento/Procesos).",
          409,
        );
      }
      await capDb.query(
        `UPDATE procesos_notificar_destinatarios
         SET nombre = ?, correo = ?, estado = 'activo'
         WHERE id_destinatario = ?`,
        [emp.nombre, emp.correo, dup[0].id_destinatario],
      );
      return jsonOk(
        {
          id_destinatario: dup[0].id_destinatario,
          modulo: input.modulo,
          ...emp,
        },
        "Destinatario reactivado correctamente",
        201,
      );
    }

    const [result] = await capDb.query(
      `INSERT INTO procesos_notificar_destinatarios
       (modulo, emp_id, nombre, correo)
       VALUES (?, ?, ?, ?)`,
      [input.modulo, emp.emp_id, emp.nombre, emp.correo],
    );

    return jsonOk(
      {
        id_destinatario: result.insertId,
        modulo: input.modulo,
        emp_id: emp.emp_id,
        nombre: emp.nombre,
        correo: emp.correo,
      },
      "Destinatario agregado correctamente",
      201,
    );
  } catch (error) {
    return jsonError("Error al crear destinatario", 500, error.message);
  }
}