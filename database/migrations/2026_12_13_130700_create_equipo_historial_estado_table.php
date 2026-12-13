<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Bitácora de cambios de estado del equipo (reparación, daño, baja...).
     */
    public function up(): void
    {
        Schema::create('equipo_historial_estado', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipo_id')->constrained('equipos')->cascadeOnDelete();
            $table->foreignId('estado_anterior_id')->nullable()->constrained('estados_equipo')->restrictOnDelete();
            $table->foreignId('estado_nuevo_id')->constrained('estados_equipo')->restrictOnDelete();
            $table->date('fecha');
            $table->text('notas')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['equipo_id', 'fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('equipo_historial_estado');
    }
};
