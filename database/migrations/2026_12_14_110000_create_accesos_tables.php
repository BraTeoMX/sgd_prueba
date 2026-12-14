<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Accesos de los colaboradores (Recursos por colaborador).
     *
     * - sistemas_acceso: catálogo (correo, OZmap / OZmob, WispHub...). tipo:
     *   "sistema" = plataforma con usuario; "unidad" = vehículo con cámara y chip.
     * - accesos: qué tiene cada colaborador. NUNCA se guarda la contraseña,
     *   solo el usuario, la forma de acceso y dónde quedó la contraseña.
     * - Tipo de equipo "Cámara vehicular" (CAM) para registrar en el
     *   inventario las cámaras de las unidades con su línea y compañía.
     */
    public function up(): void
    {
        Schema::create('sistemas_acceso', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 80)->unique();
            $table->string('tipo', 10)->default('sistema')->comment('sistema | unidad');
            $table->unsignedSmallInteger('orden')->default(0);
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::create('accesos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('empleado_id')->constrained('empleados')->restrictOnDelete();
            $table->foreignId('sistema_acceso_id')->constrained('sistemas_acceso')->restrictOnDelete();
            $table->string('forma_acceso', 20)->comment('usuario_contrasena | google | microsoft | app_movil | llave | otro');
            $table->string('usuario', 120)->nullable()->comment('Usuario, correo o identificador (sin contraseña)');
            $table->string('rol', 60)->nullable()->comment('Administrador, editor, consulta...');
            $table->string('resguardo_contrasena', 20)->nullable()
                ->comment('entregada_usuario | gestor | cambio_primer_inicio | no_aplica');
            $table->foreignId('equipo_id')->nullable()->constrained('equipos')->restrictOnDelete()
                ->comment('Cámara de la unidad (tipo unidad)');
            $table->string('referencia', 80)->nullable()->comment('Unidad: número económico o placas');
            $table->string('estatus', 10)->default('activo')->comment('activo | revocado');
            $table->date('fecha_alta');
            $table->date('fecha_revocacion')->nullable();
            $table->string('motivo_revocacion')->nullable();
            $table->text('notas')->nullable();
            $table->foreignId('otorgado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('revocado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['empleado_id', 'estatus']);
            $table->index(['sistema_acceso_id', 'estatus']);
        });

        $ahora = now();

        DB::table('sistemas_acceso')->insertOrIgnore([
            ['nombre' => 'Correo electrónico corporativo', 'tipo' => 'sistema', 'orden' => 1, 'activo' => true, 'created_at' => $ahora, 'updated_at' => $ahora],
            ['nombre' => 'OZmap / OZmob', 'tipo' => 'sistema', 'orden' => 2, 'activo' => true, 'created_at' => $ahora, 'updated_at' => $ahora],
            ['nombre' => 'WispHub', 'tipo' => 'sistema', 'orden' => 3, 'activo' => true, 'created_at' => $ahora, 'updated_at' => $ahora],
            ['nombre' => 'Unidad con cámara', 'tipo' => 'unidad', 'orden' => 4, 'activo' => true, 'created_at' => $ahora, 'updated_at' => $ahora],
        ]);

        DB::table('tipos_equipo')->insertOrIgnore([
            'nombre' => 'Cámara vehicular',
            'prefijo' => 'CAM',
            'icono' => 'camara',
            'usa_imei' => true,
            'usa_especificaciones' => false,
            'usa_linea' => true,
            'orden' => 8,
            'activo' => true,
            'created_at' => $ahora,
            'updated_at' => $ahora,
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('accesos');
        Schema::dropIfExists('sistemas_acceso');
        DB::table('tipos_equipo')->where('prefijo', 'CAM')->whereNotExists(
            fn ($q) => $q->select(DB::raw(1))->from('equipos')->whereColumn('equipos.tipo_equipo_id', 'tipos_equipo.id'),
        )->delete();
    }
};
