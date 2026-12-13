<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo de modelos. Cada modelo pertenece a una marca; el equipo solo
     * guarda modelo_id y la marca se obtiene a través del modelo.
     */
    public function up(): void
    {
        Schema::create('modelos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('marca_id')->constrained('marcas')->restrictOnDelete();
            $table->string('nombre', 80);
            $table->string('numero_parte', 60)->nullable()->comment('Código del fabricante, p. ej. 25062PC34G');
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->unique(['marca_id', 'nombre']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modelos');
    }
};
