import { capDb } from "@/libs/cap_db";

export async function areaAplicaPokaYoke(idArea, db = capDb) {
  const id = Number(idArea);
  if (!id) return false;
  const [rows] = await db.query(
    `SELECT 1 FROM procesos_areas_poka_yoke pap
     INNER JOIN areas a ON a.id_area = pap.id_area AND a.estado = 'activo'
     WHERE pap.id_area = ?`,
    [id],
  );
  return rows.length > 0;
}

export async function idAreaDesdeAuditoria(idAuditoria, db = capDb) {
  const [rows] = await db.query(
    `SELECT id_area FROM auditorias WHERE id_auditoria = ?`,
    [idAuditoria],
  );
  return rows[0]?.id_area != null ? Number(rows[0].id_area) : null;
}

export async function areaAuditoriaAplicaPoka(idAuditoria, db = capDb) {
  const idArea = await idAreaDesdeAuditoria(idAuditoria, db);
  if (idArea == null) return false;
  return areaAplicaPokaYoke(idArea, db);
}

export async function listAreasConPokaHabilitado(db = capDb) {
  const [rows] = await db.query(
    `SELECT a.id_area, a.nombre, a.descripcion,
            (pap.id_area IS NOT NULL) AS poka_habilitado
     FROM areas a
     LEFT JOIN procesos_areas_poka_yoke pap ON pap.id_area = a.id_area
     WHERE a.estado = 'activo'
     ORDER BY a.nombre ASC`,
  );
  return rows.map((r) => ({
    id_area: r.id_area,
    nombre: r.nombre,
    descripcion: r.descripcion,
    poka_habilitado: Boolean(Number(r.poka_habilitado)),
  }));
}

export async function guardarAreasPokaHabilitadas(idAreas, db = capDb) {
  const ids = [...new Set(idAreas.map((x) => Number(x)).filter((x) => x > 0))];
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(`DELETE FROM procesos_areas_poka_yoke`);
    let guardadas = 0;
    if (ids.length) {
      const placeholders = ids.map(() => "?").join(", ");
      const [activas] = await conn.query(
        `SELECT id_area FROM areas WHERE estado = 'activo' AND id_area IN (${placeholders})`,
        ids,
      );
      for (const row of activas) {
        await conn.query(`INSERT INTO procesos_areas_poka_yoke (id_area) VALUES (?)`, [
          row.id_area,
        ]);
        guardadas += 1;
      }
    }
    await conn.commit();
    return { guardadas };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}