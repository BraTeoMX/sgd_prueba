<?php

namespace App\Http\Controllers\ActivosTi;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivosTi\CerrarAsignacionRequest;
use App\Http\Requests\ActivosTi\StoreAsignacionRequest;
use App\Http\Requests\ActivosTi\UpdateAsignacionRequest;
use App\Models\Accesorio;
use App\Models\Asignacion;
use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\Equipo;
use App\Models\EstadoEquipo;
use App\Models\EstatusAsignacion;
use App\Models\TipoEquipo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AsignacionController extends Controller
{
    /**
     * Asignaciones con los datos de empleado y equipo, y catálogos para
     * filtros, alta y pendientes de cobertura.
     */
    public function index(): Response
    {
        $asignaciones = Asignacion::query()
            ->with([
                'empleado:id,clave,nombres,apellido_paterno,apellido_materno,empresa_id,estatus_empleado_id',
                'empleado.estatus:id,cuenta_como_activo',
                'equipo:id,etiqueta,tipo_equipo_id,modelo_id,empresa_id,numero_serie',
                'equipo.tipo:id,nombre,icono',
                'equipo.modelo:id,marca_id,nombre',
                'equipo.modelo.marca:id,nombre',
                'equipo.empresa:id,nombre',
                'empresaUso:id,nombre',
                'estatus:id,clave,nombre,color,es_vigente',
                'accesorios:id,nombre',
                'comodatos' => fn ($q) => $q->vigentes()->select('comodatos.id', 'folio', 'estatus'),
            ])
            ->orderByDesc('consecutivo')
            ->get();

        $empleados = Empleado::query()
            ->activos()
            ->with([
                'empresa:id,nombre',
                'puesto:id,nombre',
                'asignaciones' => fn ($q) => $q->vigentes()->with(['equipo:id,etiqueta,tipo_equipo_id', 'equipo.tipo:id,nombre,icono']),
            ])
            ->orderBy('nombres')
            ->get();

        $equiposDisponibles = Equipo::query()
            ->whereDoesntHave('asignacionVigente')
            ->whereHas('estado', fn ($q) => $q->where('permite_asignar', true))
            ->with(['tipo:id,nombre,icono,orden', 'modelo:id,marca_id,nombre', 'modelo.marca:id,nombre', 'empresa:id,nombre'])
            ->orderBy('etiqueta')
            ->get();

        return Inertia::render('activos-ti/asignaciones', [
            'asignaciones' => $asignaciones->map(fn (Asignacion $a): array => [
                'id' => $a->id,
                'folio' => $a->folio,
                'empleado' => [
                    'id' => $a->empleado->id,
                    'clave' => $a->empleado->clave,
                    'nombre' => $a->empleado->nombre_completo,
                    'activo' => (bool) $a->empleado->estatus?->cuenta_como_activo,
                ],
                'equipo' => [
                    'id' => $a->equipo->id,
                    'etiqueta' => $a->equipo->etiqueta,
                    'tipo' => $a->equipo->tipo->only(['id', 'nombre', 'icono']),
                    'descripcion' => "{$a->equipo->modelo->marca->nombre} {$a->equipo->modelo->nombre}",
                    'numero_serie' => $a->equipo->numero_serie,
                    'empresa' => $a->equipo->empresa->only(['id', 'nombre']),
                ],
                'empresa_uso' => $a->empresaUso->only(['id', 'nombre']),
                'uso_cruzado' => $a->equipo->empresa_id !== $a->empresa_uso_id,
                'estatus' => $a->estatus->only(['clave', 'nombre', 'color', 'es_vigente']),
                'fecha_entrega' => $a->fecha_entrega->toDateString(),
                'fecha_entrega_por_confirmar' => $a->fecha_entrega_por_confirmar,
                'fecha_firma_responsiva' => $a->fecha_firma_responsiva?->toDateString(),
                'fecha_fin' => $a->fecha_fin?->toDateString(),
                'motivo_fin' => $a->motivo_fin,
                'accesorios' => $a->accesorios->pluck('nombre'),
                'observaciones' => $a->observaciones,
                'comodato' => $a->comodatos->first()?->only(['folio', 'estatus']),
            ]),
            'catalogos' => [
                'empleados' => $empleados->map(fn (Empleado $e): array => [
                    'id' => $e->id,
                    'clave' => $e->clave,
                    'nombre' => $e->nombre_completo,
                    'puesto' => $e->puesto->nombre,
                    'empresa' => $e->empresa->only(['id', 'nombre']),
                    'fecha_ingreso' => $e->fecha_ingreso?->toDateString(),
                    'requiere_celular' => $e->requiere_celular,
                    'equipos' => $e->asignaciones->map(fn (Asignacion $a): array => [
                        'etiqueta' => $a->equipo->etiqueta,
                        'tipo' => $a->equipo->tipo->only(['nombre', 'icono']),
                    ])->values(),
                ]),
                'equipos_disponibles' => $equiposDisponibles->map(fn (Equipo $e): array => [
                    'id' => $e->id,
                    'etiqueta' => $e->etiqueta,
                    'tipo' => $e->tipo->only(['id', 'nombre', 'icono']),
                    'descripcion' => "{$e->modelo->marca->nombre} {$e->modelo->nombre}",
                    'empresa' => $e->empresa->only(['id', 'nombre']),
                    'fecha_compra' => $e->fecha_compra?->toDateString(),
                ]),
                'estatus' => EstatusAsignacion::query()
                    ->with('estadoEquipoResultante:id,nombre')
                    ->orderBy('orden')
                    ->get()
                    ->map(fn (EstatusAsignacion $s): array => [
                        ...$s->only(['clave', 'nombre', 'color', 'es_vigente']),
                        'estado_equipo_resultante' => $s->estadoEquipoResultante?->nombre,
                    ]),
                'accesorios' => Accesorio::query()->where('activo', true)->orderBy('orden')->get(['id', 'nombre']),
                'empresas' => Empresa::query()->where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
                'tipos' => TipoEquipo::query()->where('activo', true)->orderBy('orden')->get(['id', 'nombre', 'icono']),
            ],
        ]);
    }

    /**
     * Datos editables de una asignación (JSON para el formulario de edición).
     */
    public function show(Asignacion $asignacion): JsonResponse
    {
        return response()->json([
            'id' => $asignacion->id,
            'folio' => $asignacion->folio,
            'fecha_entrega' => $asignacion->fecha_entrega->toDateString(),
            'fecha_entrega_por_confirmar' => $asignacion->fecha_entrega_por_confirmar,
            'fecha_firma_responsiva' => $asignacion->fecha_firma_responsiva?->toDateString(),
            'fecha_fin' => $asignacion->fecha_fin?->toDateString(),
            'observaciones' => $asignacion->observaciones,
            'accesorios' => $asignacion->accesorios()->pluck('accesorios.id'),
        ]);
    }

    /**
     * Entrega un equipo a un empleado. El equipo pasa a "En uso".
     */
    public function store(StoreAsignacionRequest $request): RedirectResponse
    {
        $datos = $request->validated();

        $asignacion = DB::transaction(function () use ($datos, $request): Asignacion {
            $empleado = Empleado::findOrFail($datos['empleado_id']);
            $equipo = Equipo::lockForUpdate()->findOrFail($datos['equipo_id']);
            $activa = EstatusAsignacion::where('clave', EstatusAsignacion::ACTIVA)->firstOrFail();

            $asignacion = Asignacion::create([
                ...Arr::except($datos, ['accesorios']),
                'empresa_uso_id' => $empleado->empresa_id,
                'estatus_asignacion_id' => $activa->id,
                'registrado_por' => $request->user()?->id,
            ]);

            $asignacion->accesorios()->sync($datos['accesorios'] ?? []);

            $this->cambiarEstadoEquipo(
                $equipo,
                EstadoEquipo::where('clave', EstadoEquipo::EN_USO)->firstOrFail(),
                $asignacion->fecha_entrega->toDateString(),
                "Entregado a {$empleado->nombre_completo} ({$empleado->clave}) · {$asignacion->folio}",
                $request->user()?->id,
            );

            return $asignacion;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Asignación {$asignacion->folio} registrada."]);

        return to_route('activos-ti.asignaciones.index');
    }

    /**
     * Edición de fechas, responsiva, accesorios y observaciones.
     */
    public function update(UpdateAsignacionRequest $request, Asignacion $asignacion): RedirectResponse
    {
        $datos = $request->validated();

        DB::transaction(function () use ($asignacion, $datos): void {
            $asignacion->update(Arr::except($datos, ['accesorios']));
            $asignacion->accesorios()->sync($datos['accesorios'] ?? []);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Asignación {$asignacion->folio} actualizada."]);

        return to_route('activos-ti.asignaciones.index');
    }

    /**
     * Cierra la asignación y deja el equipo en el estado que corresponde
     * (Devuelta/Reemplazada → Disponible, Dañada → Dañado, Extraviada → Extraviado).
     */
    public function cerrar(CerrarAsignacionRequest $request, Asignacion $asignacion): RedirectResponse
    {
        $destino = $request->estatusDestino();

        DB::transaction(function () use ($request, $asignacion, $destino): void {
            $asignacion->update([
                'estatus_asignacion_id' => $destino->id,
                'fecha_fin' => $request->date('fecha_fin'),
                'motivo_fin' => $request->input('motivo_fin'),
                'cerrado_por' => $request->user()?->id,
            ]);

            if ($destino->estadoEquipoResultante) {
                $empleado = $asignacion->empleado;
                $this->cambiarEstadoEquipo(
                    Equipo::lockForUpdate()->findOrFail($asignacion->equipo_id),
                    $destino->estadoEquipoResultante,
                    $request->date('fecha_fin')->toDateString(),
                    trim("{$asignacion->folio} {$destino->nombre} por {$empleado->nombre_completo}. ".($request->input('motivo_fin') ?? '')),
                    $request->user()?->id,
                );
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$asignacion->folio} cerrada como «{$destino->nombre}».",
        ]);

        return to_route('activos-ti.asignaciones.index');
    }

    /** Cambia el estado del equipo y lo registra en su historial. */
    private function cambiarEstadoEquipo(Equipo $equipo, EstadoEquipo $destino, string $fecha, string $nota, ?int $usuarioId): void
    {
        if ($equipo->estado_equipo_id === $destino->id) {
            return;
        }

        $anterior = $equipo->estado_equipo_id;
        $equipo->update(['estado_equipo_id' => $destino->id]);
        $equipo->historialEstado()->create([
            'estado_anterior_id' => $anterior,
            'estado_nuevo_id' => $destino->id,
            'fecha' => $fecha,
            'notas' => $nota,
            'user_id' => $usuarioId,
        ]);
    }
}
