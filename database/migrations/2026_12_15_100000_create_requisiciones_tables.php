<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Requisiciones de compra (formato 7M-FOAL-01 / Go-FOAL-01).
     *
     * - folio: REQ-{plantilla}-{año}-{consecutivo}, p. ej. REQ-7M-2026-0001.
     * - datos: copia de lo impreso (empresa, personas, firmas, código del
     *   formato) para reimprimirla igual aunque cambien los catálogos.
     * - estatus: en_autorizacion → autorizada (PDF firmado) → surtida
     *   | rechazada | cancelada.
     */
    public function up(): void
    {
        Schema::create('requisiciones', function (Blueprint $table) {
            $table->id();
            $table->string('plantilla', 5)->comment('7M | GO');
            $table->unsignedSmallInteger('anio');
            $table->unsignedInteger('consecutivo');
            $table->string('folio', 30)->unique();
            $table->foreignId('empresa_id')->nullable()->constrained('empresas')->restrictOnDelete();
            $table->string('codigo_formato', 20);
            $table->string('revision_formato', 5);

            $table->foreignId('elabora_empleado_id')->constrained('empleados')->restrictOnDelete();
            $table->foreignId('solicitante_empleado_id')->constrained('empleados')->restrictOnDelete();
            $table->string('area_solicitante', 100)->nullable();

            $table->date('fecha');
            $table->date('fecha_requerida')->nullable();
            $table->string('prioridad', 10)->default('normal')->comment('baja | normal | alta | urgente');
            $table->text('justificacion');
            $table->text('observaciones')->nullable();
            $table->boolean('mostrar_precios')->default(false);
            $table->json('datos');

            $table->string('estatus', 20)->default('en_autorizacion')
                ->comment('en_autorizacion | autorizada | surtida | rechazada | cancelada');
            $table->string('archivo_firmado')->nullable()->comment('PDF firmado en storage/app/private');
            $table->date('fecha_autorizacion')->nullable();
            $table->date('fecha_surtida')->nullable();
            $table->string('motivo')->nullable()->comment('Motivo de rechazo o cancelación');
            $table->foreignId('generado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('actualizado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['plantilla', 'anio', 'consecutivo']);
            $table->index('estatus');
        });

        Schema::create('requisicion_partidas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('requisicion_id')->constrained('requisiciones')->cascadeOnDelete();
            $table->unsignedSmallInteger('orden');
            $table->decimal('cantidad', 10, 2);
            $table->string('unidad', 20)->default('Pieza');
            $table->string('descripcion', 500);
            $table->foreignId('modelo_id')->nullable()->constrained('modelos')->nullOnDelete()
                ->comment('Referencia opcional al catálogo de inventario');
            $table->foreignId('equipo_reemplazo_id')->nullable()->constrained('equipos')->nullOnDelete()
                ->comment('Equipo del inventario que se reemplaza');
            $table->string('destino', 150)->nullable()->comment('Para quién o qué área es');
            $table->foreignId('proveedor_id')->nullable()->constrained('proveedores')->nullOnDelete();
            $table->string('proveedor_texto', 120)->nullable();
            $table->decimal('precio_unitario', 12, 2)->nullable();
            $table->string('enlace', 500)->nullable()->comment('Liga de referencia o cotización');
            $table->timestamps();

            $table->index(['requisicion_id', 'orden']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('requisicion_partidas');
        Schema::dropIfExists('requisiciones');
    }
};
