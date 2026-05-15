CREATE DATABASE IF NOT EXISTS PlataformaQR;
use PlataformaQR;
-- 1. Tabla Rol (Catálogo de niveles de acceso)
CREATE TABLE IF NOT EXISTS Rol (
    idrol INT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL
);

-- 2. Tabla Empresa
CREATE TABLE IF NOT EXISTS Empresa (
    idempresa INT AUTO_INCREMENT PRIMARY KEY,
    nombre_empresa VARCHAR(100) NOT NULL
);

-- 3. Tabla Usuario
CREATE TABLE IF NOT EXISTS Usuario (
    idusuario INT AUTO_INCREMENT PRIMARY KEY,
    usuario VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    idempresa INT,
    idrol INT,
    hash_pass VARCHAR(255) NOT NULL,
    ultima_modificacion DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    ultima_entrada DATETIME,
    ultima_salida DATETIME,
    CONSTRAINT fk_usuario_empresa FOREIGN KEY (idempresa) REFERENCES Empresa(idempresa),
    CONSTRAINT fk_usuario_rol FOREIGN KEY (idrol) REFERENCES Rol(idrol)
);

-- 4. Tabla Logs (Histórico de movimientos)
CREATE TABLE IF NOT EXISTS logs (
    idlog INT AUTO_INCREMENT PRIMARY KEY,
    idempresa INT,
    idusuario INT,
    registra ENUM('entrada', 'salida') NOT NULL,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_logs_empresa FOREIGN KEY (idempresa) REFERENCES Empresa(idempresa),
    CONSTRAINT fk_logs_usuario FOREIGN KEY (idusuario) REFERENCES Usuario(idusuario)
);

-- 5. Tabla QR
CREATE TABLE IF NOT EXISTS QR (
    idqr INT AUTO_INCREMENT PRIMARY KEY,
    idusuario INT,
    tokenqr VARCHAR(255) NOT NULL UNIQUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_qr_usuario FOREIGN KEY (idusuario) REFERENCES Usuario(idusuario)
);

-- 6. Tabla Incidencias
CREATE TABLE IF NOT EXISTS Incidencia (
    idincidencia INT AUTO_INCREMENT PRIMARY KEY,
    idempresa INT,
    idusuario INT,
    tipo VARCHAR(80) NOT NULL,
    descripcion TEXT NOT NULL,
    estado ENUM('pendiente','resuelta') DEFAULT 'pendiente',
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
    resuelto_por INT NULL,
    resuelto_en DATETIME NULL,
    CONSTRAINT fk_incidencia_empresa FOREIGN KEY (idempresa) REFERENCES Empresa(idempresa),
    CONSTRAINT fk_incidencia_usuario FOREIGN KEY (idusuario) REFERENCES Usuario(idusuario)
);

INSERT IGNORE INTO Rol (idrol, nombre) VALUES (1, 'Administrador'), (2, 'Supervisor Empresa'), (3, 'Usuario');
INSERT IGNORE INTO Empresa (nombre_empresa) VALUES ('Administración');
INSERT IGNORE INTO Usuario (usuario, email, idempresa, idrol, hash_pass)
VALUES ('admin', 'avilvie0702@g.educaand.es', 1, 1, '$10$aDogLYWk/GMRR71famtol.KdjnvY6ZJC3YmHvohLN9UQt2bi9SlA6');