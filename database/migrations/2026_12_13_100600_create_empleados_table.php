<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tabla principal de empleados.
     *
     * Llaves:
     * - id: llave primaria técnica. Es la que usan todas las relaciones
     *   (asignaciones, requisiciones, etc.).
     * - clave: identificador de negocio que ve el usuario (7M-001). Se arma
     *   con el prefijo de la empresa + número de empleado y es única.
     * - (empresa_id, numero_empleado): el número se repite entre empresas
     *   (7M-001 y GO-001), por eso es único solo dentro de cada empresa.
     */
    public function up(): void
    {
        Schema::create('empleados', function (Blueprint $table) {
            $table->id();

            // Identificación (columnas del Excel)
            $table->foreignId('empresa_id')->constrained('empresas')->restrictOnDelete();
            $table->string('numero_empleado', 10)->comment('Con ceros a la izquierda, p. ej. 001');
            $table->string('clave', 20)->unique()->comment('Prefijo de empresa + número, p. ej. 7M-001');
            $table->string('nombres', 100);
            $table->string('apellido_paterno', 100)->nullable();
            $table->string('apellido_materno', 100)->nullable();
            $table->foreignId('puesto_id')->constrained('puestos')->restrictOnDelete();
            $table->foreignId('estatus_empleado_id')->constrained('estatus_empleado')->restrictOnDelete();

            // Datos laborales
            $table->foreignId('sede_id')->nullable()->constrained('sedes')->nullOnDelete();
            $table->foreignId('jefe_inmediato_id')->nullable()->constrained('empleados')->nullOnDelete();
            $table->date('fecha_ingreso')->nullable();
            $table->date('fecha_baja')->nullable();
            $table->foreignId('motivo_baja_id')->nullable()->constrained('motivos_baja')->restrictOnDelete();
            $table->boolean('requiere_celular')->default(false);

            // Contacto
            $table->string('correo_corporativo')->nullable()->unique();
            $table->string('correo_personal')->nullable();
            $table->string('telefono', 20)->nullable();

            // Fiscales / IMSS (datos sensibles: ocultos por defecto en el modelo)
            $table->string('rfc', 13)->nullable()->unique();
            $table->string('curp', 18)->nullable()->unique();
            $table->string('nss', 11)->nullable()->unique();

            $table->text('notas')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['empresa_id', 'numero_empleado']);
            $table->index(['apellido_paterno', 'apellido_materno', 'nombres'], 'empleados_nombre_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('empleados');
    }
};
