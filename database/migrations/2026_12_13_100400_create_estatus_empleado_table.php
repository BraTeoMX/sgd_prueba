<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de estatus laboral del empleado (Activo, Baja...).
     * - clave: identificador fijo para usar en el código.
     * - color: tono para la etiqueta en la interfaz (success, danger...).
     * - cuenta_como_activo: si el empleado en este estatus forma parte de la plantilla activa.
     */
    public function up(): void
    {
        Schema::create('estatus_empleado', function (Blueprint $table) {
            $table->id();
            $table->string('clave', 30)->unique();
            $table->string('nombre', 50);
            $table->string('color', 20)->default('neutral');
            $table->boolean('cuenta_como_activo')->default(true);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estatus_empleado');
    }
};
