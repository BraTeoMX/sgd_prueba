<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de tipos de equipo (Computadora, Laptop, Celular...).
     * - prefijo: forma la etiqueta del equipo (PC-001, LAP-001, CEL-001).
     * - usa_imei / usa_especificaciones / usa_linea: qué secciones del
     *   formulario aplican a este tipo.
     */
    public function up(): void
    {
        Schema::create('tipos_equipo', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 60)->unique();
            $table->string('prefijo', 5)->unique();
            $table->string('icono', 30)->default('otro')->comment('Clave del ícono en la interfaz');
            $table->boolean('usa_imei')->default(false);
            $table->boolean('usa_especificaciones')->default(false);
            $table->boolean('usa_linea')->default(false);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tipos_equipo');
    }
};
