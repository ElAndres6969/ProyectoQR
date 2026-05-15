SET FOREIGN_KEY_CHECKS=0;
CREATE DATABASE IF NOT EXISTS `PlataformaQR`;
USE `PlataformaQR`;

DROP TABLE IF EXISTS `empresa`;
CREATE TABLE `empresa` (
  `idempresa` int NOT NULL AUTO_INCREMENT,
  `nombre_empresa` varchar(100) NOT NULL,
  PRIMARY KEY (`idempresa`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `empresa` (`idempresa`, `nombre_empresa`) VALUES
(1, 'Administración'),
(2, 'Cadmia');

DROP TABLE IF EXISTS `incidencia`;
CREATE TABLE `incidencia` (
  `idincidencia` int NOT NULL AUTO_INCREMENT,
  `idempresa` int DEFAULT NULL,
  `idusuario` int DEFAULT NULL,
  `tipo` varchar(80) NOT NULL,
  `descripcion` text NOT NULL,
  `estado` enum('pendiente','resuelta') DEFAULT 'pendiente',
  `creado_en` datetime DEFAULT CURRENT_TIMESTAMP,
  `resuelto_por` int DEFAULT NULL,
  `resuelto_en` datetime DEFAULT NULL,
  PRIMARY KEY (`idincidencia`),
  KEY `fk_incidencia_empresa` (`idempresa`),
  KEY `fk_incidencia_usuario` (`idusuario`),
  CONSTRAINT `fk_incidencia_empresa` FOREIGN KEY (`idempresa`) REFERENCES `empresa` (`idempresa`),
  CONSTRAINT `fk_incidencia_usuario` FOREIGN KEY (`idusuario`) REFERENCES `usuario` (`idusuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `logs`;
CREATE TABLE `logs` (
  `idlog` int NOT NULL AUTO_INCREMENT,
  `idempresa` int DEFAULT NULL,
  `idusuario` int DEFAULT NULL,
  `registra` enum('entrada','salida') NOT NULL,
  `fecha` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idlog`),
  KEY `fk_logs_empresa` (`idempresa`),
  KEY `fk_logs_usuario` (`idusuario`),
  CONSTRAINT `fk_logs_empresa` FOREIGN KEY (`idempresa`) REFERENCES `empresa` (`idempresa`),
  CONSTRAINT `fk_logs_usuario` FOREIGN KEY (`idusuario`) REFERENCES `usuario` (`idusuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE IF EXISTS `qr`;
CREATE TABLE `qr` (
  `idqr` int NOT NULL AUTO_INCREMENT,
  `idusuario` int DEFAULT NULL,
  `tokenqr` varchar(255) NOT NULL,
  `creado_en` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idqr`),
  UNIQUE KEY `tokenqr` (`tokenqr`),
  KEY `fk_qr_usuario` (`idusuario`),
  CONSTRAINT `fk_qr_usuario` FOREIGN KEY (`idusuario`) REFERENCES `usuario` (`idusuario`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `qr` (`idqr`, `idusuario`, `tokenqr`, `creado_en`) VALUES
(1, 1, 'dca0eed845ab6257252162f74f6cc97ffd21', '2026-05-15 19:47:06'),
(2, 2, '12327bb5d17211863eb301c890bb86db5d85', '2026-05-15 20:27:52');

DROP TABLE IF EXISTS `rol`;
CREATE TABLE `rol` (
  `idrol` int NOT NULL,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`idrol`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `rol` (`idrol`, `nombre`) VALUES
(1, 'Administrador'),
(2, 'Supervisor Empresa'),
(3, 'Usuario');

DROP TABLE IF EXISTS `usuario`;
CREATE TABLE `usuario` (
  `idusuario` int NOT NULL AUTO_INCREMENT,
  `usuario` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `idempresa` int DEFAULT NULL,
  `idrol` int DEFAULT NULL,
  `hash_pass` varchar(255) NOT NULL,
  `ultima_modificacion` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `ultima_entrada` datetime DEFAULT NULL,
  `ultima_salida` datetime DEFAULT NULL,
  PRIMARY KEY (`idusuario`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_usuario_empresa` (`idempresa`),
  KEY `fk_usuario_rol` (`idrol`),
  CONSTRAINT `fk_usuario_empresa` FOREIGN KEY (`idempresa`) REFERENCES `empresa` (`idempresa`),
  CONSTRAINT `fk_usuario_rol` FOREIGN KEY (`idrol`) REFERENCES `rol` (`idrol`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `usuario` (`idusuario`, `usuario`, `email`, `idempresa`, `idrol`, `hash_pass`, `ultima_modificacion`, `ultima_entrada`, `ultima_salida`) VALUES
(1, 'admin', 'avilvie0702@g.educaand.es', 1, 1, '$2b$10$aDogLYWk/GMRR71famtol.KdjnvY6ZJC3YmHvohLN9UQt2bi9SlA6', '2026-05-15 20:55:54', NULL, NULL),
(2, 'Diego', 'diego@gmail.com', 2, 2, '$2b$10$W4BWS97sCAbZGb35Cicarefz.4StnkG66K73Rz7aoYWAN2KXwWeSO', '2026-05-15 20:21:18', NULL, NULL);

