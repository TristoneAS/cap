import { jsonError, jsonOk } from "@/libs/api_helpers";
import {
  guardarAreasPokaHabilitadas,
  listAreasConPokaHabilitado,
} from "@/libs/procesos_areas_poka_yoke";

export async function GET() {
  try {
    const rows = await listAreasConPokaHabilitado();
    return jsonOk(rows);
  } catch (error) {
    return jsonError("Error al consultar áreas Poka Yoke", 500, error.message);
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const raw = Array.isArray(body.id_areas) ? body.id_areas : [];
    const result = await guardarAreasPokaHabilitadas(raw);
    return jsonOk(
      result,
      `Configuración guardada (${result.guardadas} área(s) con Poka Yoke)`,
    );
  } catch (error) {
    return jsonError("Error al guardar configuración", 500, error.message);
  }
}