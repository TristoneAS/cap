-- Si ya ejecutó 031 con id_area, aplique este script para alinear el esquema
USE cap;

SET @fk_exists = (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND CONSTRAINT_NAME = 'fk_notificar_area'
);

SET @sql_drop_fk = IF(
  @fk_exists > 0,
  'ALTER TABLE procesos_notificar_destinatarios DROP FOREIGN KEY fk_notificar_area',
  'SELECT 1'
);
PREPARE stmt FROM @sql_drop_fk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND COLUMN_NAME = 'id_area'
);

SET @sql_drop_col = IF(
  @col_exists > 0,
  'ALTER TABLE procesos_notificar_destinatarios DROP COLUMN id_area',
  'SELECT 1'
);
PREPARE stmt FROM @sql_drop_col;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Índices antiguos (ignorar error si no existen)
SET @uk_old = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND INDEX_NAME = 'uk_notificar_modulo_emp_area'
);
SET @sql_uk = IF(
  @uk_old > 0,
  'ALTER TABLE procesos_notificar_destinatarios DROP INDEX uk_notificar_modulo_emp_area',
  'SELECT 1'
);
PREPARE stmt FROM @sql_uk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_old = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND INDEX_NAME = 'idx_notificar_area_modulo'
);
SET @sql_idx = IF(
  @idx_old > 0,
  'ALTER TABLE procesos_notificar_destinatarios DROP INDEX idx_notificar_area_modulo',
  'SELECT 1'
);
PREPARE stmt FROM @sql_idx;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @uk_new = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND INDEX_NAME = 'uk_notificar_modulo_emp'
);
SET @sql_add_uk = IF(
  @uk_new = 0,
  'ALTER TABLE procesos_notificar_destinatarios ADD UNIQUE KEY uk_notificar_modulo_emp (modulo, emp_id)',
  'SELECT 1'
);
PREPARE stmt FROM @sql_add_uk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_new = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'procesos_notificar_destinatarios'
    AND INDEX_NAME = 'idx_notificar_modulo_estado'
);
SET @sql_add_idx = IF(
  @idx_new = 0,
  'ALTER TABLE procesos_notificar_destinatarios ADD KEY idx_notificar_modulo_estado (modulo, estado)',
  'SELECT 1'
);
PREPARE stmt FROM @sql_add_idx;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;