import { jsonError, jsonOk, parseId } from "@/libs/api_helpers";
import {
  cerrarTicketProcesos,
  regresarTicketAMantenimiento,
} from "@/libs/tickets_mantenimiento";

export async function PUT(request, { params }) {
  try {
    const id = parseId(await params, "id");
    const body = await request.json();
    const accion = String(body.accion ?? "cerrar").trim().toLowerCase();

    if (accion === "devolver") {
      const result = await regresarTicketAMantenimiento(id, {
        notas_devolucion: body.notas_devolucion,
      });
      if (result.error) {
        return jsonError(result.error, result.status || 400);
      }
      return jsonOk(
        { id_ticket: Number(id), estado: result.estado },
        "Ticket devuelto a Mantenimiento",
      );
    }

    const result = await cerrarTicketProcesos(id, { notas_cierre: body.notas_cierre });

    if (result.error) {
      return jsonError(result.error, result.status || 400);
    }

    return jsonOk({ id_ticket: Number(id), estado: result.estado }, "Ticket cerrado");
  } catch (error) {
    return jsonError("Error al actualizar ticket", 500, error.message);
  }
}