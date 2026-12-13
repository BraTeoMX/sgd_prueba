<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Contactos de emergencia del empleado (uno o varios por empleado).
     */
    public function up(): void
    {
        Schema::create('empleado_contactos_emergencia', function (Blueprint $table) {
            $table->id();
            $table->foreignId('empleado_id')->constrained('empleados')->cascadeOnDelete();
            $table->string('nombre', 150);
            $table->string('parentesco', 50)->nullable();
            $table->string('telefono', 20);
            $table->boolean('es_principal')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('empleado_contactos_emergencia');
    }
};
