<?php

namespace Database\Seeders;

use App\Models\Accesorio;
use App\Models\EstadoEquipo;
use App\Models\EstatusAsignacion;
use Illuminate\Database\Seeder;

/**
 * Catálogos de asignaciones. Requiere CatalogosEquiposSeeder. Es idempotente.
 */
class CatalogosAsignacionesSeeder extends Seeder
{
    public function run(): void
    {
        $estados = EstadoEquipo::pluck('id', 'clave');

        // Estatus de la hoja "Listas" y el estado en que queda el equipo
        foreach ([
            ['clave' => EstatusAsignacion::ACTIVA, 'nombre' => 'Activa', 'color' => 'success', 'es_vigente' => true, 'resultante' => EstadoEquipo::EN_USO, 'orden' => 1],
            ['clave' => EstatusAsignacion::DEVUELTA, 'nombre' => 'Devuelta', 'color' => 'neutral', 'es_vigente' => false, 'resultante' => EstadoEquipo::DISPONIBLE, 'orden' => 2],
            ['clave' => EstatusAsignacion::REEMPLAZADA, 'nombre' => 'Reemplazada', 'color' => 'info', 'es_vigente' => false, 'resultante' => EstadoEquipo::DISPONIBLE, 'orden' => 3],
            ['clave' => EstatusAsignacion::DANADA, 'nombre' => 'Dañada', 'color' => 'warning', 'es_vigente' => false, 'resultante' => EstadoEquipo::DANADO, 'orden' => 4],
            ['clave' => EstatusAsignacion::EXTRAVIADA, 'nombre' => 'Extraviada', 'color' => 'danger', 'es_vigente' => false, 'resultante' => EstadoEquipo::EXTRAVIADO, 'orden' => 5],
        ] as $estatus) {
            $resultante = $estatus['resultante'];
            unset($estatus['resultante']);

            EstatusAsignacion::updateOrCreate(['clave' => $estatus['clave']], [
                ...$estatus,
                'estado_equipo_resultante_id' => $estados[$resultante] ?? null,
            ]);
        }

        foreach ([
            'Cargador', 'Mouse', 'Teclado', 'Mochila', 'Base / docking', 'Audífonos',
            'Cable USB / USB-C', 'Funda', 'Mica / protector', 'Chip SIM',
        ] as $orden => $nombre) {
            Accesorio::updateOrCreate(['nombre' => $nombre], ['orden' => $orden + 1]);
        }
    }
}
