-- Procesos devuelve ticket a Mantenimiento si la resolución no es correcta
USE cap;

ALTER TABLE tickets_mantenimiento
  ADD COLUMN notas_devolucion TEXT NULL AFTER notas_cierre,
  ADD COLUMN fecha_devolucion TIMESTAMP NULL AFTER fecha_cierre;