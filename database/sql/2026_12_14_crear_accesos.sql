-- ============================================================================
-- Recursos por colaborador · Accesos (7mGO)
-- Crea las tablas nuevas `sistemas_acceso` y `accesos`, carga el catálogo
-- inicial y agrega el tipo de equipo "Cámara vehicular" (CAM).
-- No modifica ni borra datos existentes. Se puede ejecutar más de una vez.
--
-- Cómo usarlo: en phpMyAdmin selecciona tu base de datos (DB_DATABASE del
-- .env), entra a "Importar" y ejecuta este archivo.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `sistemas_acceso` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(80) NOT NULL,
    `tipo` VARCHAR(10) NOT NULL DEFAULT 'sistema' COMMENT 'sistema | unidad',
    `orden` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `activo` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `sistemas_acceso_nombre_unique` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `accesos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `empleado_id` BIGINT UNSIGNED NOT NULL,
    `sistema_acceso_id` BIGINT UNSIGNED NOT NULL,
    `forma_acceso` VARCHAR(20) NOT NULL COMMENT 'usuario_contrasena | google | microsoft | app_movil | llave | otro',
    `usuario` VARCHAR(120) NULL COMMENT 'Usuario, correo o identificador (sin contraseña)',
    `rol` VARCHAR(60) NULL COMMENT 'Administrador, editor, consulta...',
    `resguardo_contrasena` VARCHAR(20) NULL COMMENT 'entregada_usuario | gestor | cambio_primer_inicio | no_aplica',
    `equipo_id` BIGINT UNSIGNED NULL COMMENT 'Cámara de la unidad (tipo unidad)',
    `referencia` VARCHAR(80) NULL COMMENT 'Unidad: número económico o placas',
    `estatus` VARCHAR(10) NOT NULL DEFAULT 'activo' COMMENT 'activo | revocado',
    `fecha_alta` DATE NOT NULL,
    `fecha_revocacion` DATE NULL,
    `motivo_revocacion` VARCHAR(255) NULL,
    `notas` TEXT NULL,
    `otorgado_por` BIGINT UNSIGNED NULL,
    `revocado_por` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    KEY `accesos_empleado_id_estatus_index` (`empleado_id`, `estatus`),
    KEY `accesos_sistema_acceso_id_estatus_index` (`sistema_acceso_id`, `estatus`),
    KEY `accesos_equipo_id_foreign` (`equipo_id`),
    KEY `accesos_otorgado_por_foreign` (`otorgado_por`),
    KEY `accesos_revocado_por_foreign` (`revocado_por`),
    CONSTRAINT `accesos_empleado_id_foreign` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`),
    CONSTRAINT `accesos_sistema_acceso_id_foreign` FOREIGN KEY (`sistema_acceso_id`) REFERENCES `sistemas_acceso` (`id`),
    CONSTRAINT `accesos_equipo_id_foreign` FOREIGN KEY (`equipo_id`) REFERENCES `equipos` (`id`),
    CONSTRAINT `accesos_otorgado_por_foreign` FOREIGN KEY (`otorgado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `accesos_revocado_por_foreign` FOREIGN KEY (`revocado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Catálogo inicial (desde la vista se agregan más con la opción "Otro…").
INSERT IGNORE INTO `sistemas_acceso` (`nombre`, `tipo`, `orden`, `activo`, `created_at`, `updated_at`) VALUES
    ('Correo electrónico corporativo', 'sistema', 1, 1, NOW(), NOW()),
    ('OZmap / OZmob', 'sistema', 2, 1, NOW(), NOW()),
    ('WispHub', 'sistema', 3, 1, NOW(), NOW()),
    ('Unidad con cámara', 'unidad', 4, 1, NOW(), NOW());

-- Tipo de equipo para las cámaras de las unidades (con IMEI y línea).
INSERT IGNORE INTO `tipos_equipo`
    (`nombre`, `prefijo`, `icono`, `usa_imei`, `usa_especificaciones`, `usa_linea`, `orden`, `activo`, `created_at`, `updated_at`)
VALUES
    ('Cámara vehicular', 'CAM', 'camara', 1, 0, 1, 8, 1, NOW(), NOW());

-- ----------------------------------------------------------------------------
-- Registro en `migrations` para que un futuro `php artisan migrate` no
-- intente crear estas tablas otra vez. Si tu base no tiene la tabla
-- `migrations`, esta instrucción marcará error: puedes ignorarlo.
-- ----------------------------------------------------------------------------
INSERT INTO `migrations` (`migration`, `batch`)
SELECT n.`migration`, n.`batch`
FROM (
    SELECT '2026_12_14_110000_create_accesos_tables' AS `migration`,
           (SELECT COALESCE(MAX(`batch`), 0) + 1 FROM `migrations`) AS `batch`
) AS n
WHERE NOT EXISTS (
    SELECT 1 FROM `migrations` m WHERE m.`migration` = n.`migration`
);
