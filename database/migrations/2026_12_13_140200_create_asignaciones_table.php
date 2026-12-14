<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Asignaciones de equipo a empleados (hoja "Asignaciones").
     *
     * Llaves:
     * - id: llave técnica para relaciones.
     * - folio: identificador visible (ASIG-001), consecutivo global.
     * - equipo_vigente_id: igual a equipo_id mientras la asignación está
     *   vigente y NULL al cerrarla. Su índice único impide que un mismo
     *   equipo tenga dos asignaciones vigentes a la vez.
     *
     * Nombre, tipo y empresa propietaria NO se guardan aquí: se obtienen
     * del empleado y del equipo. "¿Uso cruzado?" se calcula comparando la
     * empresa propietaria del equipo con empresa_uso_id.
     */
    public function up(): void
    {
        Schema::create('asignaciones', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('consecutivo')->unique();
            $table->string('folio', 20)->unique()->comment('ASIG- + consecutivo');

            $table->foreignId('equipo_id')->constrained('equipos')->restrictOnDelete();
            $table->foreignId('empleado_id')->constrained('empleados')->restrictOnDelete();
            $table->foreignId('empresa_uso_id')->constrained('empresas')->restrictOnDelete()
                ->comment('Empresa del empleado al momento de la entrega');
            $table->foreignId('estatus_asignacion_id')->constrained('estatus_asignacion')->restrictOnDelete();
            $table->unsignedBigInteger('equipo_vigente_id')->nullable()->unique()
                ->comment('= equipo_id mientras está vigente; evita dos asignaciones vigentes del mismo equipo');

            $table->date('fecha_entrega');
            $table->boolean('fecha_entrega_por_confirmar')->default(false)
                ->comment('La fecha es aproximada y debe validarse');
            $table->date('fecha_firma_responsiva')->nullable();

            // Cierre (columnas "Fecha de baja" y "Motivo" del Excel)
            $table->date('fecha_fin')->nullable();
            $table->string('motivo_fin')->nullable();

            $table->text('observaciones')->nullable();
            $table->foreignId('registrado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('cerrado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['empleado_id', 'estatus_asignacion_id']);
            $table->index('fecha_entrega');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asignaciones');
    }
};
