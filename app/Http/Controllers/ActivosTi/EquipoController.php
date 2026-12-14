<?php

namespace App\Http\Controllers\ActivosTi;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivosTi\CambiarEstadoEquipoRequest;
use App\Http\Requests\ActivosTi\EquipoRequest;
use App\Http\Requests\ActivosTi\StoreEquipoRequest;
use App\Http\Requests\ActivosTi\UpdateEquipoRequest;
use App\Models\CompaniaTelefonica;
use App\Models\Empresa;
use App\Models\Equipo;
use App\Models\EstadoEquipo;
use App\Models\HistorialEstadoEquipo;
use App\Models\Marca;
use App\Models\Modelo;
use App\Models\Proveedor;
use App\Models\TipoEquipo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class EquipoController extends Controller
{
    /**
     * Inventario de equipos con sus catálogos para filtros y formularios.
     */
    public function index(): Response
    {
        $equipos = Equipo::query()
            ->with([
                'tipo:id,nombre,prefijo,icono',
                'modelo:id,marca_id,nombre,numero_parte',
                'modelo.marca:id,nombre',
                'empresa:id,nombre',
                'estado:id,clave,nombre,color,permite_asignar,cuenta_en_inventario',
                'asignacionVigente:id,folio,equipo_vigente_id,empleado_id,fecha_entrega',
                'asignacionVigente.empleado:id,clave,nombres,apellido_paterno,apellido_materno',
            ])
            ->join('tipos_equipo', 'tipos_equipo.id', '=', 'equipos.tipo_equipo_id')
            ->orderBy('tipos_equipo.orden')
            ->orderBy('equipos.consecutivo')
            ->select('equipos.*')
            ->get();

        return Inertia::render('activos-ti/equipos', [
            'equipos' => $equipos->map(fn (Equipo $e): array => [
                'id' => $e->id,
                'etiqueta' => $e->etiqueta,
                'tipo' => $e->tipo->only(['id', 'nombre', 'icono']),
                'marca' => $e->modelo->marca->nombre,
                'modelo' => $e->modelo->nombre,
                'numero_parte' => $e->modelo->numero_parte,
                'numero_serie' => $e->numero_serie,
                'imei_1' => $e->imei_1,
                'numero_linea' => $e->numero_linea,
                'especificaciones' => $this->resumenEspecificaciones($e),
                'empresa' => $e->empresa->only(['id', 'nombre']),
                'estado' => $e->estado->only(['clave', 'nombre', 'color', 'permite_asignar', 'cuenta_en_inventario']),
                'fecha_registro' => $e->fecha_registro->toDateString(),
                'garantia_hasta' => $e->garantia_hasta?->toDateString(),
                'costo' => $e->costo !== null ? (float) $e->costo : null,
                'observaciones' => $e->observaciones,
                'asignado_a' => $e->asignacionVigente ? [
                    'folio' => $e->asignacionVigente->folio,
                    'clave' => $e->asignacionVigente->empleado->clave,
                    'nombre' => $e->asignacionVigente->empleado->nombre_completo,
                    'desde' => $e->asignacionVigente->fecha_entrega->toDateString(),
                ] : null,
            ]),
            'catalogos' => [
                'tipos' => TipoEquipo::query()
                    ->where('activo', true)
                    ->orderBy('orden')
                    ->get()
                    ->map(fn (TipoEquipo $t): array => [
                        ...$t->only(['id', 'nombre', 'prefijo', 'icono', 'usa_imei', 'usa_especificaciones', 'usa_linea']),
                        'siguiente_etiqueta' => Equipo::formatearEtiqueta($t->prefijo, Equipo::siguienteConsecutivo($t->id)),
                    ]),
                'empresas' => Empresa::query()->where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
                'marcas' => Marca::query()
                    ->where('activo', true)
                    ->with(['modelos' => fn ($q) => $q->where('activo', true)->orderBy('nombre')->select(['id', 'marca_id', 'nombre', 'numero_parte'])])
                    ->orderBy('nombre')
                    ->get(['id', 'nombre'])
                    ->map(fn (Marca $m): array => [
                        'id' => $m->id,
                        'nombre' => $m->nombre,
                        'modelos' => $m->modelos->map(fn (Modelo $mo): array => $mo->only(['id', 'nombre', 'numero_parte']))->values(),
                    ]),
                'estados' => EstadoEquipo::query()
                    ->orderBy('orden')
                    ->get(['clave', 'nombre', 'color', 'permite_asignar', 'cuenta_en_inventario']),
                'companias' => CompaniaTelefonica::query()->where('activo', true)->orderBy('id')->get(['id', 'nombre']),
                'proveedores' => Proveedor::query()->where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            ],
        ]);
    }

    /**
     * Datos completos de un equipo para los formularios de edición y cambio
     * de estado (incluye historial).
     */
    public function show(Equipo $equipo): JsonResponse
    {
        $equipo->loadMissing('modelo:id,marca_id,nombre');

        $historial = $equipo->historialEstado()
            ->with(['estadoAnterior:id,nombre', 'estadoNuevo:id,nombre', 'usuario:id,name'])
            ->limit(10)
            ->get()
            ->map(fn (HistorialEstadoEquipo $h): array => [
                'id' => $h->id,
                'fecha' => $h->fecha->toDateString(),
                'estado_anterior' => $h->estadoAnterior?->nombre,
                'estado_nuevo' => $h->estadoNuevo->nombre,
                'notas' => $h->notas,
                'usuario' => $h->usuario?->name,
            ]);

        return response()->json([
            ...$equipo->only([
                'id', 'etiqueta', 'tipo_equipo_id', 'modelo_id', 'numero_serie', 'empresa_id', 'observaciones',
                'imei_1', 'imei_2', 'numero_linea', 'compania_telefonica_id',
                'procesador', 'ram_gb', 'almacenamiento_gb', 'tipo_almacenamiento', 'sistema_operativo',
                'proveedor_id', 'numero_factura',
            ]),
            'marca_id' => $equipo->modelo->marca_id,
            'fecha_registro' => $equipo->fecha_registro->toDateString(),
            'fecha_compra' => $equipo->fecha_compra?->toDateString(),
            'garantia_hasta' => $equipo->garantia_hasta?->toDateString(),
            'costo' => $equipo->costo,
            'historial' => $historial,
        ]);
    }

    /**
     * Alta de equipo. Entra como "Disponible"; el estado "En uso" lo
     * determinarán las asignaciones a empleados.
     */
    public function store(StoreEquipoRequest $request): RedirectResponse
    {
        $equipo = DB::transaction(function () use ($request): Equipo {
            $disponible = EstadoEquipo::where('clave', EstadoEquipo::DISPONIBLE)->firstOrFail();

            $equipo = Equipo::create([
                ...$this->datosEquipo($request),
                'tipo_equipo_id' => $request->integer('tipo_equipo_id'),
                'estado_equipo_id' => $disponible->id,
            ]);

            $equipo->historialEstado()->create([
                'estado_anterior_id' => null,
                'estado_nuevo_id' => $disponible->id,
                'fecha' => $equipo->fecha_registro,
                'notas' => 'Alta en el inventario',
                'user_id' => $request->user()?->id,
            ]);

            return $equipo;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Equipo {$equipo->etiqueta} registrado."]);

        return to_route('activos-ti.equipos.index');
    }

    /**
     * Edición del equipo. El tipo y la etiqueta no cambian; el estado tiene
     * su propio flujo (cambiarEstado).
     */
    public function update(UpdateEquipoRequest $request, Equipo $equipo): RedirectResponse
    {
        DB::transaction(fn () => $equipo->update($this->datosEquipo($request)));

        Inertia::flash('toast', ['type' => 'success', 'message' => "Equipo {$equipo->etiqueta} actualizado."]);

        return to_route('activos-ti.equipos.index');
    }

    /**
     * Cambio de estado (reparación, dañado, baja...). Queda en el historial.
     */
    public function cambiarEstado(CambiarEstadoEquipoRequest $request, Equipo $equipo): RedirectResponse
    {
        $destino = $request->estadoDestino();

        DB::transaction(function () use ($request, $equipo, $destino): void {
            $anterior = $equipo->estado_equipo_id;

            $equipo->update(['estado_equipo_id' => $destino->id]);

            $equipo->historialEstado()->create([
                'estado_anterior_id' => $anterior,
                'estado_nuevo_id' => $destino->id,
                'fecha' => $request->date('fecha'),
                'notas' => $request->input('notas'),
                'user_id' => $request->user()?->id,
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$equipo->etiqueta} cambió a «{$destino->nombre}».",
        ]);

        return to_route('activos-ti.equipos.index');
    }

    /**
     * Datos validados listos para guardar. Crea la marca, el modelo o el
     * proveedor cuando el usuario escribió uno nuevo.
     *
     * @return array<string, mixed>
     */
    private function datosEquipo(EquipoRequest $request): array
    {
        $datos = $request->validated();

        $marcaId = filled($datos['marca_nueva'] ?? null)
            ? Marca::firstOrCreate(['nombre' => $datos['marca_nueva']])->id
            : (int) $datos['marca_id'];

        $modeloId = filled($datos['modelo_nuevo'] ?? null)
            ? Modelo::firstOrCreate(
                ['marca_id' => $marcaId, 'nombre' => $datos['modelo_nuevo']],
                ['numero_parte' => $datos['numero_parte'] ?? null],
            )->id
            : (int) $datos['modelo_id'];

        $proveedorId = filled($datos['proveedor_nuevo'] ?? null)
            ? Proveedor::firstOrCreate(['nombre' => $datos['proveedor_nuevo']])->id
            : ($datos['proveedor_id'] ?? null);

        return [
            ...Arr::except($datos, [
                'tipo_equipo_id', 'marca_id', 'marca_nueva', 'modelo_id', 'modelo_nuevo',
                'numero_parte', 'proveedor_id', 'proveedor_nuevo',
            ]),
            'modelo_id' => $modeloId,
            'proveedor_id' => $proveedorId,
        ];
    }

    /** Resumen corto: "Core i5 · 16 GB RAM · 512 GB SSD". */
    private function resumenEspecificaciones(Equipo $equipo): ?string
    {
        $partes = array_filter([
            $equipo->procesador,
            $equipo->ram_gb ? "{$equipo->ram_gb} GB RAM" : null,
            $equipo->almacenamiento_gb
                ? trim(($equipo->almacenamiento_gb >= 1000 ? round($equipo->almacenamiento_gb / 1000, 1).' TB' : "{$equipo->almacenamiento_gb} GB").' '.($equipo->tipo_almacenamiento ?? ''))
                : null,
            $equipo->sistema_operativo,
        ]);

        return $partes === [] ? null : implode(' · ', $partes);
    }
}
