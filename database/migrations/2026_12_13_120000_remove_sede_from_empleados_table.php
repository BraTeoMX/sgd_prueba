<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * La sede no aplica por ahora: se elimina la columna del empleado
     * y el catálogo de sedes.
     */
    public function up(): void
    {
        if (Schema::hasColumn('empleados', 'sede_id')) {
            Schema::table('empleados', function (Blueprint $table) {
                $table->dropConstrainedForeignId('sede_id');
            });
        }

        Schema::dropIfExists('sedes');
    }

    /**
     * Restaura el catálogo y la columna (vacíos).
     */
    public function down(): void
    {
        Schema::create('sedes', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 100)->unique();
            $table->string('direccion')->nullable();
            $table->string('municipio', 100)->nullable();
            $table->string('estado', 100)->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::table('empleados', function (Blueprint $table) {
            $table->foreignId('sede_id')->nullable()->after('estatus_empleado_id')
                ->constrained('sedes')->nullOnDelete();
        });
    }
};
