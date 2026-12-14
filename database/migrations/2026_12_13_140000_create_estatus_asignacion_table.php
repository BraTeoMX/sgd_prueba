<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de estatus de asignación (hoja "Listas": Activa, Reemplazada,
     * Devuelta, Dañada, Extraviada).
     * - es_vigente: el equipo sigue en manos del empleado.
     * - estado_equipo_resultante_id: estado en que queda el equipo al pasar
     *   la asignación a este estatus (p. ej. Devuelta → Disponible).
     */
    public function up(): void
    {
        Schema::create('estatus_asignacion', function (Blueprint $table) {
            $table->id();
            $table->string('clave', 30)->unique();
            $table->string('nombre', 50);
            $table->string('color', 20)->default('neutral');
            $table->boolean('es_vigente')->default(false);
            $table->foreignId('estado_equipo_resultante_id')->nullable()->constrained('estados_equipo')->restrictOnDelete();
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estatus_asignacion');
    }
};
