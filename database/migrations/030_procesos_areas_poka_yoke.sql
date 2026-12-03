-- Áreas con checklist Poka Yoke en auditorías LPA (configuración Procesos)
USE cap;

CREATE TABLE IF NOT EXISTS procesos_areas_poka_yoke (
  id_area INT NOT NULL PRIMARY KEY,
  fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_papoka_area FOREIGN KEY (id_area) REFERENCES areas (id_area) ON DELETE CASCADE
) ENGINE=InnoDB;