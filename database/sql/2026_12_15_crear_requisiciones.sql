-- ============================================================================
-- Requisiciones de compra (7mGO · Compras)
-- Crea SOLO las tablas nuevas `requisiciones` y `requisicion_partidas`.
-- No modifica ninguna tabla existente. Se puede ejecutar más de una vez.
--
-- Cómo usarlo: en phpMyAdmin selecciona tu base de datos (DB_DATABASE del
-- .env), entra a "Importar" y ejecuta este archivo.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `requisiciones` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `plantilla` VARCHAR(5) NOT NULL COMMENT '7M | GO',
    `anio` SMALLINT UNSIGNED NOT NULL,
    `consecutivo` INT UNSIGNED NOT NULL,
    `folio` VARCHAR(30) NOT NULL,
    `empresa_id` BIGINT UNSIGNED NULL,
    `codigo_formato` VARCHAR(20) NOT NULL,
    `revision_formato` VARCHAR(5) NOT NULL,
    `elabora_empleado_id` BIGINT UNSIGNED NOT NULL,
    `solicitante_empleado_id` BIGINT UNSIGNED NOT NULL,
    `area_solicitante` VARCHAR(100) NULL,
    `fecha` DATE NOT NULL,
    `fecha_requerida` DATE NULL,
    `prioridad` VARCHAR(10) NOT NULL DEFAULT 'normal' COMMENT 'baja | normal | alta | urgente',
    `justificacion` TEXT NOT NULL,
    `observaciones` TEXT NULL,
    `mostrar_precios` TINYINT(1) NOT NULL DEFAULT 0,
    `datos` LONGTEXT NOT NULL COMMENT 'JSON con lo que se imprimió',
    `estatus` VARCHAR(20) NOT NULL DEFAULT 'en_autorizacion' COMMENT 'en_autorizacion | autorizada | surtida | rechazada | cancelada',
    `archivo_firmado` VARCHAR(255) NULL COMMENT 'PDF firmado en storage/app/private',
    `fecha_autorizacion` DATE NULL,
    `fecha_surtida` DATE NULL,
    `motivo` VARCHAR(255) NULL COMMENT 'Motivo de rechazo o cancelación',
    `generado_por` BIGINT UNSIGNED NULL,
    `actualizado_por` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `requisiciones_folio_unique` (`folio`),
    UNIQUE KEY `requisiciones_plantilla_anio_consecutivo_unique` (`plantilla`, `anio`, `consecutivo`),
    KEY `requisiciones_estatus_index` (`estatus`),
    KEY `requisiciones_empresa_id_foreign` (`empresa_id`),
    KEY `requisiciones_elabora_empleado_id_foreign` (`elabora_empleado_id`),
    KEY `requisiciones_solicitante_empleado_id_foreign` (`solicitante_empleado_id`),
    KEY `requisiciones_generado_por_foreign` (`generado_por`),
    KEY `requisiciones_actualizado_por_foreign` (`actualizado_por`),
    CONSTRAINT `requisiciones_empresa_id_foreign` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`),
    CONSTRAINT `requisiciones_elabora_empleado_id_foreign` FOREIGN KEY (`elabora_empleado_id`) REFERENCES `empleados` (`id`),
    CONSTRAINT `requisiciones_solicitante_empleado_id_foreign` FOREIGN KEY (`solicitante_empleado_id`) REFERENCES `empleados` (`id`),
    CONSTRAINT `requisiciones_generado_por_foreign` FOREIGN KEY (`generado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `requisiciones_actualizado_por_foreign` FOREIGN KEY (`actualizado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `requisicion_partidas` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `requisicion_id` BIGINT UNSIGNED NOT NULL,
    `orden` SMALLINT UNSIGNED NOT NULL,
    `cantidad` DECIMAL(10, 2) NOT NULL,
    `unidad` VARCHAR(20) NOT NULL DEFAULT 'Pieza',
    `descripcion` VARCHAR(500) NOT NULL,
    `modelo_id` BIGINT UNSIGNED NULL COMMENT 'Referencia opcional al catálogo de inventario',
    `equipo_reemplazo_id` BIGINT UNSIGNED NULL COMMENT 'Equipo del inventario que se reemplaza',
    `destino` VARCHAR(150) NULL COMMENT 'Para quién o qué área es',
    `proveedor_id` BIGINT UNSIGNED NULL,
    `proveedor_texto` VARCHAR(120) NULL,
    `precio_unitario` DECIMAL(12, 2) NULL,
    `enlace` VARCHAR(500) NULL COMMENT 'Liga de referencia o cotización',
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    PRIMARY KEY (`id`),
    KEY `requisicion_partidas_requisicion_id_orden_index` (`requisicion_id`, `orden`),
    KEY `requisicion_partidas_modelo_id_foreign` (`modelo_id`),
    KEY `requisicion_partidas_equipo_reemplazo_id_foreign` (`equipo_reemplazo_id`),
    KEY `requisicion_partidas_proveedor_id_foreign` (`proveedor_id`),
    CONSTRAINT `requisicion_partidas_requisicion_id_foreign` FOREIGN KEY (`requisicion_id`) REFERENCES `requisiciones` (`id`) ON DELETE CASCADE,
    CONSTRAINT `requisicion_partidas_modelo_id_foreign` FOREIGN KEY (`modelo_id`) REFERENCES `modelos` (`id`) ON DELETE SET NULL,
    CONSTRAINT `requisicion_partidas_equipo_reemplazo_id_foreign` FOREIGN KEY (`equipo_reemplazo_id`) REFERENCES `equipos` (`id`) ON DELETE SET NULL,
    CONSTRAINT `requisicion_partidas_proveedor_id_foreign` FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Registro en `migrations` para que un futuro `php artisan migrate` no
-- intente crear estas tablas otra vez. Si tu base no tiene la tabla
-- `migrations`, esta instrucción marcará error: puedes ignorarlo.
-- ----------------------------------------------------------------------------
INSERT INTO `migrations` (`migration`, `batch`)
SELECT n.`migration`, n.`batch`
FROM (
    SELECT '2026_12_15_100000_create_requisiciones_tables' AS `migration`,
           (SELECT COALESCE(MAX(`batch`), 0) + 1 FROM `migrations`) AS `batch`
) AS n
WHERE NOT EXISTS (
    SELECT 1 FROM `migrations` m WHERE m.`migration` = n.`migration`
);
