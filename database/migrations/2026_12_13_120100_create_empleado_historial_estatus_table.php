<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Bitácora de cambios de estatus (bajas y reingresos). Conserva el
     * historial aunque el empleado vuelva a quedar activo.
     */
    public function up(): void
    {
        Schema::create('empleado_historial_estatus', function (Blueprint $table) {
            $table->id();
            $table->foreignId('empleado_id')->constrained('empleados')->cascadeOnDelete();
            $table->foreignId('estatus_anterior_id')->nullable()->constrained('estatus_empleado')->restrictOnDelete();
            $table->foreignId('estatus_nuevo_id')->constrained('estatus_empleado')->restrictOnDelete();
            $table->date('fecha')->comment('Fecha efectiva del cambio (baja o reingreso)');
            $table->foreignId('motivo_baja_id')->nullable()->constrained('motivos_baja')->restrictOnDelete();
            $table->text('notas')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()
                ->comment('Usuario que registró el cambio');
            $table->timestamps();

            $table->index(['empleado_id', 'fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('empleado_historial_estatus');
    }
};
