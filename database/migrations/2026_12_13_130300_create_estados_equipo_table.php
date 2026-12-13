<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de estados del equipo (Disponible, En uso, Dañado, Baja...).
     * - permite_asignar: el equipo puede entregarse a un empleado.
     * - cuenta_en_inventario: false para equipos que ya no existen físicamente
     *   o no se pueden usar (baja, extraviado).
     */
    public function up(): void
    {
        Schema::create('estados_equipo', function (Blueprint $table) {
            $table->id();
            $table->string('clave', 30)->unique();
            $table->string('nombre', 50);
            $table->string('color', 20)->default('neutral');
            $table->boolean('permite_asignar')->default(false);
            $table->boolean('cuenta_en_inventario')->default(true);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estados_equipo');
    }
};
