-- Destinatarios de correo para tickets: área Mantenimiento o Procesos (sin área de planta)
USE cap;

CREATE TABLE IF NOT EXISTS procesos_notificar_destinatarios (
  id_destinatario INT AUTO_INCREMENT PRIMARY KEY,
  modulo ENUM('mantenimiento', 'procesos') NOT NULL COMMENT 'Área: flujo Mantenimiento o Procesos',
  emp_id VARCHAR(50) NOT NULL,
  nombre VARCHAR(200) NOT NULL,
  correo VARCHAR(255) NOT NULL,
  estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_notificar_modulo_emp (modulo, emp_id),
  KEY idx_notificar_modulo_estado (modulo, estado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ticket_notificaciones_enviadas (
  id_ticket INT NOT NULL,
  tipo ENUM('mantenimiento', 'procesos') NOT NULL,
  fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_ticket, tipo),
  CONSTRAINT fk_tne_ticket FOREIGN KEY (id_ticket) REFERENCES tickets_mantenimiento (id_ticket) ON DELETE CASCADE
) ENGINE=InnoDB;