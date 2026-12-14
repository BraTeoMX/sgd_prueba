-- ============================================================================
-- Registro de comodatos (7mGO · Activos de TI)
-- Crea SOLO las tablas nuevas `comodatos` y `asignacion_comodato`.
-- No modifica ninguna tabla existente.
--
-- Cómo usarlo: en phpMyAdmin selecciona tu base de datos (la de DB_DATABASE
-- en el .env), entra a la pestaña "SQL" o "Importar" y ejecuta este archivo.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `comodatos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `plantilla` VARCHAR(5) NOT NULL COMMENT '7M | GO',
    `anio` SMALLINT UNSIGNED NOT NULL,
    `consecutivo` INT UNSIGNED NOT NULL,
    `folio` VARCHAR(30) NOT NULL,
    `empresa_id` BIGINT UNSIGNED NULL COMMENT 'Empresa comodante (propietaria del equipo)',
    `empleado_id` BIGINT UNSIGNED NOT NULL,
    `codigo_formato` VARCHAR(20) NOT NULL COMMENT '7M-FOSI-01 / Go-FOSI-01',
    `revision_formato` VARCHAR(5) NOT NULL,
    `fecha` DATE NOT NULL,
    `lugar` VARCHAR(120) NOT NULL,
    `datos` LONGTEXT NOT NULL COMMENT 'JSON con lo que se imprimió',
    `estatus` VARCHAR(15) NOT NULL DEFAULT 'generado' COMMENT 'generado | firmado | cancelado',
    `archivo_firmado` VARCHAR(255) NULL COMMENT 'Ruta del PDF escaneado en storage/app/private',
    `fecha_firma` DATE NULL,
    `firmado_registrado_por` BIGINT UNSIGNED NULL,
    `motivo_cancelacion` VARCHAR(255) NULL,
    `cancelado_at` TIMESTAMP NULL,
    `cancelado_por` BIGINT UNSIGNED NULL,
    `generado_por` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `comodatos_folio_unique` (`folio`),
    UNIQUE KEY `comodatos_plantilla_anio_consecutivo_unique` (`plantilla`, `anio`, `consecutivo`),
    KEY `comodatos_empleado_id_estatus_index` (`empleado_id`, `estatus`),
    KEY `comodatos_empresa_id_foreign` (`empresa_id`),
    KEY `comodatos_firmado_registrado_por_foreign` (`firmado_registrado_por`),
    KEY `comodatos_cancelado_por_foreign` (`cancelado_por`),
    KEY `comodatos_generado_por_foreign` (`generado_por`),
    CONSTRAINT `comodatos_empresa_id_foreign` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`),
    CONSTRAINT `comodatos_empleado_id_foreign` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`),
    CONSTRAINT `comodatos_firmado_registrado_por_foreign` FOREIGN KEY (`firmado_registrado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `comodatos_cancelado_por_foreign` FOREIGN KEY (`cancelado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `comodatos_generado_por_foreign` FOREIGN KEY (`generado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `asignacion_comodato` (
    `comodato_id` BIGINT UNSIGNED NOT NULL,
    `asignacion_id` BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (`comodato_id`, `asignacion_id`),
    KEY `asignacion_comodato_asignacion_id_foreign` (`asignacion_id`),
    CONSTRAINT `asignacion_comodato_comodato_id_foreign` FOREIGN KEY (`comodato_id`) REFERENCES `comodatos` (`id`) ON DELETE CASCADE,
    CONSTRAINT `asignacion_comodato_asignacion_id_foreign` FOREIGN KEY (`asignacion_id`) REFERENCES `asignaciones` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Registro en la tabla `migrations` de Laravel, para que un futuro
-- `php artisan migrate` no intente crear estas tablas otra vez.
-- Si tu base no tiene la tabla `migrations`, esta última instrucción marcará
-- error: puedes ignorarlo, las tablas de arriba ya quedaron creadas.
-- ----------------------------------------------------------------------------
INSERT INTO `migrations` (`migration`, `batch`)
SELECT n.`migration`, n.`batch`
FROM (
    SELECT '2026_12_14_100000_create_comodatos_table' AS `migration`,
           (SELECT COALESCE(MAX(`batch`), 0) + 1 FROM `migrations`) AS `batch`
) AS n
WHERE NOT EXISTS (
    SELECT 1 FROM `migrations` m WHERE m.`migration` = n.`migration`
);
