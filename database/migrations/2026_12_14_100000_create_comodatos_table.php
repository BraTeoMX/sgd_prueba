<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Registro de comodatos generados (formato 7M-FOSI-01 / Go-FOSI-01).
     *
     * - folio: CMD-{plantilla}-{año}-{consecutivo}, p. ej. CMD-7M-2026-0001.
     *   El consecutivo reinicia cada año y es independiente por empresa.
     * - datos: copia de lo que se imprimió (colaborador, equipos, accesorios,
     *   firmantes, código y revisión del formato) para reimprimirlo igual
     *   aunque después cambien los catálogos.
     * - estatus: generado → firmado (con PDF escaneado) | cancelado.
     */
    public function up(): void
    {
        Schema::create('comodatos', function (Blueprint $table) {
            $table->id();
            $table->string('plantilla', 5)->comment('7M | GO');
            $table->unsignedSmallInteger('anio');
            $table->unsignedInteger('consecutivo');
            $table->string('folio', 30)->unique();

            $table->foreignId('empresa_id')->nullable()->constrained('empresas')->restrictOnDelete()
                ->comment('Empresa comodante (propietaria del equipo)');
            $table->foreignId('empleado_id')->constrained('empleados')->restrictOnDelete();

            $table->string('codigo_formato', 20)->comment('7M-FOSI-01 / Go-FOSI-01');
            $table->string('revision_formato', 5);
            $table->date('fecha');
            $table->string('lugar', 120);
            $table->json('datos');

            $table->string('estatus', 15)->default('generado')->comment('generado | firmado | cancelado');
            $table->string('archivo_firmado')->nullable()->comment('Ruta del PDF escaneado en storage/app/private');
            $table->date('fecha_firma')->nullable();
            $table->foreignId('firmado_registrado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->string('motivo_cancelacion')->nullable();
            $table->timestamp('cancelado_at')->nullable();
            $table->foreignId('cancelado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('generado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['plantilla', 'anio', 'consecutivo']);
            $table->index(['empleado_id', 'estatus']);
        });

        Schema::create('asignacion_comodato', function (Blueprint $table) {
            $table->foreignId('comodato_id')->constrained('comodatos')->cascadeOnDelete();
            $table->foreignId('asignacion_id')->constrained('asignaciones')->restrictOnDelete();

            $table->primary(['comodato_id', 'asignacion_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asignacion_comodato');
        Schema::dropIfExists('comodatos');
    }
};
