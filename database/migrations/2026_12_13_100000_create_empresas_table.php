<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de empresas del grupo (7m Telecom, GO Telecom...).
     * El prefijo forma la clave visible del empleado: 7M-001, GO-001.
     */
    public function up(): void
    {
        Schema::create('empresas', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 100)->unique();
            $table->string('razon_social', 150)->nullable();
            $table->string('rfc', 13)->nullable()->unique();
            $table->string('prefijo', 5)->unique()->comment('Prefijo de la clave de empleado, p. ej. 7M');
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('empresas');
    }
};
