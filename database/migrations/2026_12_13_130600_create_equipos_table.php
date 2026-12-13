<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tabla principal del inventario de equipos.
     *
     * Llaves:
     * - id: llave primaria técnica; la usarán las asignaciones a empleados.
     * - etiqueta: identificador visible (PC-001). Prefijo del tipo + consecutivo
     *   por tipo, igual que en el Excel. No cambia después del alta porque
     *   suele estar pegada físicamente en el equipo.
     * - (tipo_equipo_id, consecutivo): garantiza que el consecutivo no se repita.
     */
    public function up(): void
    {
        Schema::create('equipos', function (Blueprint $table) {
            $table->id();

            // Identificación (columnas del Excel)
            $table->foreignId('tipo_equipo_id')->constrained('tipos_equipo')->restrictOnDelete();
            $table->unsignedInteger('consecutivo');
            $table->string('etiqueta', 20)->unique()->comment('Prefijo del tipo + consecutivo, p. ej. PC-001');
            $table->foreignId('modelo_id')->constrained('modelos')->restrictOnDelete();
            $table->string('numero_serie', 100)->nullable()->unique();
            $table->foreignId('empresa_id')->constrained('empresas')->restrictOnDelete()->comment('Empresa propietaria');
            $table->foreignId('estado_equipo_id')->constrained('estados_equipo')->restrictOnDelete();
            $table->date('fecha_registro');
            $table->text('observaciones')->nullable();

            // Celulares y tablets
            $table->string('imei_1', 15)->nullable()->unique();
            $table->string('imei_2', 15)->nullable()->unique();
            $table->string('numero_linea', 10)->nullable()->unique();
            $table->foreignId('compania_telefonica_id')->nullable()->constrained('companias_telefonicas')->nullOnDelete();

            // Especificaciones técnicas (computadoras, laptops, tablets)
            $table->string('procesador', 100)->nullable();
            $table->unsignedSmallInteger('ram_gb')->nullable();
            $table->unsignedInteger('almacenamiento_gb')->nullable();
            $table->string('tipo_almacenamiento', 10)->nullable()->comment('SSD, HDD, eMMC');
            $table->string('sistema_operativo', 60)->nullable();

            // Compra y garantía
            $table->date('fecha_compra')->nullable();
            $table->foreignId('proveedor_id')->nullable()->constrained('proveedores')->nullOnDelete();
            $table->string('numero_factura', 50)->nullable();
            $table->decimal('costo', 12, 2)->nullable()->comment('MXN, IVA incluido');
            $table->date('garantia_hasta')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->unique(['tipo_equipo_id', 'consecutivo']);
            $table->index('garantia_hasta');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('equipos');
    }
};
