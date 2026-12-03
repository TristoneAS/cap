import { isValidEmail, sendMailMessageWithRetry } from "@/libs/mailer";
import { ENLACE_CAP_CORREO } from "@/libs/notificar_jefes_auditorias";
import { listDestinatariosActivosPorModulo } from "@/libs/procesos_notificar_destinatarios";

const BRAND = "#e67e22";

const TICKET_NOTIF_SELECT = `
  SELECT t.id_ticket, t.id_area, t.id_sub_area, t.periodo_mes, t.estado,
         t.emp_id_asignado, t.emp_nombre_asignado, t.fecha_modificacion,
         a.nombre AS area_nombre, sa.nombre AS sub_area_nombre,
         COUNT(i.id_item) AS total_hallazgos
  FROM tickets_mantenimiento t
  INNER JOIN areas a ON a.id_area = t.id_area
  INNER JOIN sub_areas sa ON sa.id_sub_area = t.id_sub_area
  LEFT JOIN ticket_mantenimiento_items i ON i.id_ticket = t.id_ticket
  WHERE t.id_ticket = ?
  GROUP BY t.id_ticket, t.id_area, t.id_sub_area, t.periodo_mes, t.estado,
           t.emp_id_asignado, t.emp_nombre_asignado, t.fecha_modificacion,
           a.nombre, sa.nombre
`;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function resetNotificacionesTicket(idTicket, db) {
  await db.query("DELETE FROM ticket_notificaciones_enviadas WHERE id_ticket = ?", [
    idTicket,
  ]);
}

async function yaNotificado(idTicket, tipo, db) {
  const [rows] = await db.query(
    `SELECT 1 FROM ticket_notificaciones_enviadas WHERE id_ticket = ? AND tipo = ? LIMIT 1`,
    [idTicket, tipo],
  );
  return rows.length > 0;
}

async function marcarNotificado(idTicket, tipo, db) {
  await db.query(
    `INSERT INTO ticket_notificaciones_enviadas (id_ticket, tipo) VALUES (?, ?)`,
    [idTicket, tipo],
  );
}

function buildTicketCorreo({
  nombreDestinatario,
  modulo,
  ticket,
  enlace,
}) {
  const esMantenimiento = modulo === "mantenimiento";
  const titulo = esMantenimiento
    ? "Ticket de mantenimiento pendiente"
    : "Cierre de ticket pendiente (Procesos)";
  const ruta = esMantenimiento
    ? `${enlace}/dashboard/mantenimiento/tickets`
    : `${enlace}/dashboard/procesos/tickets`;
  const intro = esMantenimiento
    ? "Hay un ticket de mantenimiento pendiente de atención en su área."
    : "Hay un ticket marcado como resuelto que está pendiente de cierre en Procesos.";

  const detalleTexto = [
    `Ticket #${ticket.id_ticket}`,
    `Área: ${ticket.area_nombre}`,
    `Sub área: ${ticket.sub_area_nombre}`,
    `Periodo: ${ticket.periodo_mes}`,
    `Estado: ${ticket.estado}`,
    `Hallazgos: ${ticket.total_hallazgos ?? "—"}`,
    ticket.emp_nombre_asignado
      ? `Asignado: ${ticket.emp_nombre_asignado} (${ticket.emp_id_asignado || "—"})`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const text = [
    `Hola ${nombreDestinatario},`,
    "",
    intro,
    "",
    detalleTexto,
    "",
    `Ingrese al sistema: ${ruta}`,
    "",
    "Mensaje automático. No responda a este correo.",
  ].join("\n");

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;color:#222">
      <p>Hola <strong>${escapeHtml(nombreDestinatario)}</strong>,</p>
      <p>${escapeHtml(intro)}</p>
      <div style="border-left:4px solid ${BRAND};padding:12px 16px;background:#fafafa;margin:16px 0">
        <p style="margin:0 0 8px;font-weight:600">${escapeHtml(titulo)} · #${ticket.id_ticket}</p>
        <p style="margin:4px 0"><strong>Área:</strong> ${escapeHtml(ticket.area_nombre)}</p>
        <p style="margin:4px 0"><strong>Sub área:</strong> ${escapeHtml(ticket.sub_area_nombre)}</p>
        <p style="margin:4px 0"><strong>Periodo:</strong> ${escapeHtml(ticket.periodo_mes)}</p>
        <p style="margin:4px 0"><strong>Estado:</strong> ${escapeHtml(ticket.estado)}</p>
        <p style="margin:4px 0"><strong>Hallazgos:</strong> ${escapeHtml(ticket.total_hallazgos ?? "—")}</p>
        ${
          ticket.emp_nombre_asignado
            ? `<p style="margin:4px 0"><strong>Asignado:</strong> ${escapeHtml(ticket.emp_nombre_asignado)} (${escapeHtml(ticket.emp_id_asignado || "—")})</p>`
            : ""
        }
      </div>
      <p><a href="${escapeHtml(ruta)}" style="color:${BRAND}">Abrir tickets en CAP</a></p>
      <p style="font-size:12px;color:#666">Mensaje automático. No responda a este correo.</p>
    </div>`;

  return { subject: `CAP · ${titulo} — ${ticket.area_nombre}`, text, html };
}

async function enviarNotificacionModulo(idTicket, modulo, db) {
  const tipo = modulo;
  if (await yaNotificado(idTicket, tipo, db)) {
    return { enviados: 0, omitido: "ya_notificado" };
  }

  const [ticketRows] = await db.query(TICKET_NOTIF_SELECT, [idTicket]);
  if (!ticketRows.length) return { enviados: 0, omitido: "sin_ticket" };
  const ticket = ticketRows[0];

  if (modulo === "mantenimiento" && !["abierto", "en_proceso"].includes(ticket.estado)) {
    return { enviados: 0, omitido: "estado_no_aplica" };
  }
  if (modulo === "procesos" && ticket.estado !== "resuelto") {
    return { enviados: 0, omitido: "estado_no_aplica" };
  }

  const destinatarios = await listDestinatariosActivosPorModulo(modulo, db);
  if (!destinatarios.length) return { enviados: 0, omitido: "sin_destinatarios" };

  const enlace = ENLACE_CAP_CORREO;
  let enviados = 0;

  for (const dest of destinatarios) {
    const correo = String(dest.correo ?? "").trim();
    if (!isValidEmail(correo)) continue;
    const nombre = String(dest.nombre || dest.emp_id || "colaborador").trim();
    const { subject, text, html } = buildTicketCorreo({
      nombreDestinatario: nombre,
      modulo,
      ticket,
      enlace,
    });
    try {
      await sendMailMessageWithRetry({ to: correo, subject, text, html });
      enviados += 1;
    } catch (err) {
      console.error(`Notificación ticket ${idTicket} → ${correo}:`, err);
    }
  }

  if (enviados > 0) {
    await marcarNotificado(idTicket, tipo, db);
  }

  return { enviados, omitido: enviados ? null : "sin_correo_valido" };
}

export async function notificarTicketMantenimientoPendiente(idTicket, db) {
  return enviarNotificacionModulo(idTicket, "mantenimiento", db);
}

export async function notificarTicketProcesosPendiente(idTicket, db) {
  return enviarNotificacionModulo(idTicket, "procesos", db);
}

const ESTADOS_REABIERTO_DESDE = ["resuelto", "cerrado", "cancelado"];

/**
 * Tras sincronizar hallazgos Poka Yoke con el ticket del mes.
 */
export async function procesarNotificacionesTicketPostSync(
  idTicket,
  estadoAnterior,
  db,
) {
  if (!idTicket) return;

  const [ticketRows] = await db.query(
    "SELECT estado, id_area FROM tickets_mantenimiento WHERE id_ticket = ?",
    [idTicket],
  );
  if (!ticketRows.length) return;

  const estado = ticketRows[0].estado;
  if (!["abierto", "en_proceso"].includes(estado)) return;

  if (!estadoAnterior || ESTADOS_REABIERTO_DESDE.includes(estadoAnterior)) {
    await resetNotificacionesTicket(idTicket, db);
  }

  await notificarTicketMantenimientoPendiente(idTicket, db);
}

export async function procesarNotificacionesTrasDevolucionProcesos(idTicket, db) {
  if (!idTicket) return;
  await resetNotificacionesTicket(idTicket, db);
  await notificarTicketMantenimientoPendiente(idTicket, db);
}

export async function procesarNotificacionesTrasActualizarMantenimiento(
  idTicket,
  estadoAnterior,
  estadoNuevo,
  db,
) {
  if (!idTicket) return;

  if (
    estadoNuevo === "resuelto" &&
    estadoAnterior !== "resuelto"
  ) {
    await notificarTicketProcesosPendiente(idTicket, db);
    return;
  }

  if (
    estadoNuevo === "abierto" &&
    ESTADOS_REABIERTO_DESDE.includes(estadoAnterior)
  ) {
    await resetNotificacionesTicket(idTicket, db);
    await notificarTicketMantenimientoPendiente(idTicket, db);
  }
}