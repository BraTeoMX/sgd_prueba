<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Accesorios entregados en cada asignación (relación muchos a muchos).
     */
    public function up(): void
    {
        Schema::create('asignacion_accesorio', function (Blueprint $table) {
            $table->foreignId('asignacion_id')->constrained('asignaciones')->cascadeOnDelete();
            $table->foreignId('accesorio_id')->constrained('accesorios')->restrictOnDelete();
            $table->unsignedSmallInteger('cantidad')->default(1);

            $table->primary(['asignacion_id', 'accesorio_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asignacion_accesorio');
    }
};
