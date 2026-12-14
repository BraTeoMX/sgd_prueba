<?php

namespace Database\Seeders;

use App\Models\Asignacion;
use App\Models\Empleado;
use App\Models\Equipo;
use App\Models\EstadoEquipo;
use App\Models\EstatusAsignacion;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Asignaciones importadas de la hoja "Asignaciones" del archivo
 * "Control de equipos de cómputo y celulares". Requiere empleados y equipos.
 *
 * Decisiones de la conciliación:
 * - Empresa de uso = empresa del empleado (el Excel tenía 7m Telecom en todas).
 * - Las fechas 01/01/2026 se marcan como "por confirmar".
 * - César López (GO-006) conserva CEL-004 y Damaris Villa (7M-006) CEL-002.
 * - Al final, el estado de cada equipo se alinea con sus asignaciones:
 *   "En uso" solo si tiene una asignación vigente (PC-004 pasa a Disponible).
 *
 * Es idempotente: identifica cada asignación por su folio.
 */
class AsignacionesSeeder extends Seeder
{
    /**
     * [consecutivo, clave empleado, etiqueta equipo, fecha de entrega, estatus, fecha por confirmar]
     *
     * @var list<array{0: int, 1: string, 2: string, 3: string, 4: string, 5: bool}>
     */
    private const ASIGNACIONES = [
        [1, 'GO-005', 'PC-001', '2026-11-24', 'activa', false],
        [2, 'GO-005', 'CEL-001', '2026-12-04', 'activa', false],
        [3, 'GO-006', 'CEL-004', '2026-11-17', 'activa', false],
        [4, 'GO-003', 'PC-002', '2026-11-16', 'activa', false],
        [5, 'GO-004', 'PC-003', '2026-11-23', 'activa', false],
        [6, '7M-004', 'LAP-001', '2026-10-27', 'activa', false],
        [7, '7M-007', 'LAP-002', '2026-11-23', 'activa', false],
        [8, '7M-003', 'CEL-005', '2026-01-01', 'activa', true],
        [9, '7M-002', 'CEL-006', '2026-01-01', 'activa', true],
        [10, 'GO-001', 'CEL-007', '2026-06-01', 'activa', false],
        [11, 'GO-002', 'CEL-008', '2026-01-01', 'activa', true],
        [12, '7M-006', 'CEL-002', '2026-12-07', 'activa', false],
        [13, '7M-007', 'CEL-003', '2026-12-08', 'activa', false],
    ];

    public function run(): void
    {
        $estatus = EstatusAsignacion::all()->keyBy('clave');

        foreach (self::ASIGNACIONES as [$consecutivo, $claveEmpleado, $etiqueta, $fecha, $claveEstatus, $porConfirmar]) {
            $empleado = Empleado::where('clave', $claveEmpleado)->first()
                ?? throw new RuntimeException("Empleado no encontrado: {$claveEmpleado}");
            $equipo = Equipo::where('etiqueta', $etiqueta)->first()
                ?? throw new RuntimeException("Equipo no encontrado: {$etiqueta}");
            $estado = $estatus[$claveEstatus] ?? throw new RuntimeException("Estatus no encontrado: {$claveEstatus}");

            $folio = Asignacion::formatearFolio($consecutivo);

            // Se asignan aquí consecutivo, folio y equipo_vigente_id porque
            // DatabaseSeeder desactiva los eventos de modelo.
            $asignacion = Asignacion::firstOrNew(['folio' => $folio]);
            $asignacion->fill([
                'equipo_id' => $equipo->id,
                'empleado_id' => $empleado->id,
                'empresa_uso_id' => $empleado->empresa_id,
                'estatus_asignacion_id' => $estado->id,
                'fecha_entrega' => $fecha,
                'fecha_entrega_por_confirmar' => $porConfirmar,
            ]);
            $asignacion->consecutivo = $consecutivo;
            $asignacion->folio = $folio;
            $asignacion->equipo_vigente_id = $estado->es_vigente ? $equipo->id : null;
            $asignacion->save();
        }

        $this->conciliarEstadosDeEquipos();
    }

    /**
     * Alinea el estado de los equipos con sus asignaciones y deja constancia
     * en el historial del equipo.
     */
    private function conciliarEstadosDeEquipos(): void
    {
        $enUso = EstadoEquipo::where('clave', EstadoEquipo::EN_USO)->firstOrFail();
        $disponible = EstadoEquipo::where('clave', EstadoEquipo::DISPONIBLE)->firstOrFail();

        foreach (Equipo::with('asignacionVigente')->get() as $equipo) {
            $asignado = $equipo->asignacionVigente !== null;
            $destino = null;
            $nota = null;

            if ($asignado && $equipo->estado_equipo_id !== $enUso->id) {
                $destino = $enUso;
                $nota = "Conciliación: tiene la asignación vigente {$equipo->asignacionVigente->folio}.";
            } elseif (! $asignado && $equipo->estado_equipo_id === $enUso->id) {
                $destino = $disponible;
                $nota = 'Conciliación: estaba "En uso" en el Excel sin ninguna asignación registrada.';
            }

            if ($destino === null) {
                continue;
            }

            $anterior = $equipo->estado_equipo_id;
            $equipo->update(['estado_equipo_id' => $destino->id]);
            $equipo->historialEstado()->create([
                'estado_anterior_id' => $anterior,
                'estado_nuevo_id' => $destino->id,
                'fecha' => now()->toDateString(),
                'notas' => $nota,
            ]);
        }
    }
}
