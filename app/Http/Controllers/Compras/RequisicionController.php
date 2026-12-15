<?php

namespace App\Http\Controllers\Compras;

use App\Http\Controllers\Controller;
use App\Http\Requests\Compras\StoreRequisicionRequest;
use App\Models\Area;
use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\Equipo;
use App\Models\Modelo;
use App\Models\Proveedor;
use App\Models\Requisicion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Requisiciones de compra (7M-FOAL-01 / Go-FOAL-01): asistente para
 * generarlas, folio REQ-7M-2026-0001, historial, PDF firmado y estatus.
 */
class RequisicionController extends Controller
{
    private const CARPETA = 'requisiciones';

    public function index(Request $request): Response
    {
        // Tipo de equipo más común de cada modelo (los modelos no guardan tipo).
        $tipoPorModelo = DB::table('equipos')
            ->join('tipos_equipo', 'tipos_equipo.id', '=', 'equipos.tipo_equipo_id')
            ->whereNotNull('equipos.modelo_id')
            ->select('equipos.modelo_id', 'tipos_equipo.nombre', DB::raw('COUNT(*) as total'))
            ->groupBy('equipos.modelo_id', 'tipos_equipo.nombre')
            ->orderByDesc('total')
            ->get()
            ->unique('modelo_id')
            ->pluck('nombre', 'modelo_id');

        return Inertia::render('compras/requisiciones', [
            'empleados' => Empleado::query()
                ->activos()
                ->with(['puesto:id,nombre,area_id', 'puesto.area:id,nombre'])
                ->orderBy('nombres')
                ->get()
                ->map(fn (Empleado $e): array => [
                    'id' => $e->id,
                    'clave' => $e->clave,
                    'nombre' => $e->nombre_completo,
                    'puesto' => $e->puesto?->nombre,
                    'area' => $e->puesto?->area?->nombre,
                    'empresa_id' => $e->empresa_id,
                ]),
            'empresas' => Empresa::query()->orderBy('nombre')->get(['id', 'nombre', 'razon_social', 'rfc', 'prefijo']),
            'areas' => Area::query()->where('activo', true)->orderBy('nombre')->pluck('nombre'),
            'modelos' => Modelo::query()
                ->where('activo', true)
                ->with('marca:id,nombre')
                ->get(['id', 'marca_id', 'nombre', 'numero_parte'])
                ->map(fn (Modelo $m): array => [
                    'id' => $m->id,
                    'marca' => $m->marca?->nombre,
                    'nombre' => $m->nombre,
                    'numero_parte' => $m->numero_parte,
                    'tipo' => $tipoPorModelo[$m->id] ?? null,
                ])
                ->sortBy(fn ($m) => ($m['tipo'] ?? 'zzz').' '.$m['marca'].' '.$m['nombre'])
                ->values(),
            'equipos' => Equipo::query()
                ->with(['tipo:id,nombre', 'modelo:id,marca_id,nombre', 'modelo.marca:id,nombre'])
                ->orderBy('etiqueta')
                ->get(['id', 'etiqueta', 'tipo_equipo_id', 'modelo_id', 'numero_serie'])
                ->map(fn (Equipo $e): array => [
                    'id' => $e->id,
                    'etiqueta' => $e->etiqueta,
                    'descripcion' => trim($e->tipo?->nombre.' '.($e->modelo?->marca?->nombre ?? '').' '.($e->modelo?->nombre ?? '')),
                    'numero_serie' => $e->numero_serie,
                ]),
            'proveedores' => Proveedor::query()->where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            'historial' => Requisicion::query()
                ->with(['generadoPor:id,name', 'actualizadoPor:id,name'])
                ->withCount('partidas')
                ->latest('id')
                ->get()
                ->map(fn (Requisicion $r): array => [
                    'id' => $r->id,
                    'folio' => $r->folio,
                    'plantilla' => $r->plantilla,
                    'codigo_formato' => $r->codigo_formato,
                    'fecha' => $r->fecha->toDateString(),
                    'fecha_requerida' => $r->fecha_requerida?->toDateString(),
                    'prioridad' => $r->prioridad,
                    'estatus' => $r->estatus,
                    'partidas' => $r->partidas_count,
                    'tiene_archivo' => filled($r->archivo_firmado),
                    'fecha_autorizacion' => $r->fecha_autorizacion?->toDateString(),
                    'fecha_surtida' => $r->fecha_surtida?->toDateString(),
                    'motivo' => $r->motivo,
                    'generado_por' => $r->generadoPor?->name,
                    'actualizado_por' => $r->actualizadoPor?->name,
                    'datos' => $r->datos,
                ]),
            'buscar' => $request->string('buscar')->toString() ?: null,
        ]);
    }

    public function store(StoreRequisicionRequest $request): RedirectResponse
    {
        $v = $request->validated();

        $requisicion = DB::transaction(function () use ($v, $request): Requisicion {
            $personas = Empleado::query()
                ->withTrashed()
                ->with(['puesto:id,nombre,area_id', 'puesto.area:id,nombre'])
                ->whereIn('id', [$v['elabora_empleado_id'], $v['solicitante_empleado_id']])
                ->get()
                ->keyBy('id');

            $persona = fn (int $id): array => [
                'id' => $id,
                'clave' => $personas[$id]?->clave,
                'nombre' => $personas[$id]?->nombre_completo,
                'puesto' => $personas[$id]?->puesto?->nombre,
                'area' => $personas[$id]?->puesto?->area?->nombre,
            ];

            $equipos = Equipo::query()->withTrashed()
                ->whereIn('id', collect($v['partidas'])->pluck('equipo_reemplazo_id')->filter())
                ->pluck('etiqueta', 'id');
            $proveedores = Proveedor::query()
                ->whereIn('id', collect($v['partidas'])->pluck('proveedor_id')->filter())
                ->pluck('nombre', 'id');

            $partidas = collect($v['partidas'])->values()->map(fn (array $p, int $i): array => [
                'orden' => $i + 1,
                'cantidad' => (float) $p['cantidad'],
                'unidad' => $p['unidad'],
                'descripcion' => trim($p['descripcion']),
                'modelo_id' => $p['modelo_id'] ?? null,
                'equipo_reemplazo_id' => $p['equipo_reemplazo_id'] ?? null,
                'reemplazo' => isset($p['equipo_reemplazo_id']) ? ($equipos[$p['equipo_reemplazo_id']] ?? null) : null,
                'destino' => $p['destino'] ?? null,
                'proveedor_id' => $p['proveedor_id'] ?? null,
                'proveedor' => isset($p['proveedor_id']) ? ($proveedores[$p['proveedor_id']] ?? null) : ($p['proveedor_texto'] ?? null),
                'proveedor_texto' => isset($p['proveedor_id']) ? null : ($p['proveedor_texto'] ?? null),
                'precio_unitario' => isset($p['precio_unitario']) ? (float) $p['precio_unitario'] : null,
                'enlace' => $p['enlace'] ?? null,
            ]);

            $requisicion = Requisicion::create([
                'plantilla' => $v['plantilla'],
                'empresa_id' => $v['empresa_id'] ?? null,
                'codigo_formato' => $v['codigo_formato'],
                'revision_formato' => $v['revision_formato'],
                'elabora_empleado_id' => $v['elabora_empleado_id'],
                'solicitante_empleado_id' => $v['solicitante_empleado_id'],
                'area_solicitante' => $v['area_solicitante'] ?? null,
                'fecha' => $v['fecha'],
                'fecha_requerida' => $v['fecha_requerida'] ?? null,
                'prioridad' => $v['prioridad'],
                'justificacion' => $v['justificacion'],
                'observaciones' => $v['observaciones'] ?? null,
                'mostrar_precios' => (bool) ($v['mostrar_precios'] ?? false),
                'estatus' => Requisicion::EN_AUTORIZACION,
                'generado_por' => $request->user()?->id,
                'datos' => [
                    'plantilla' => [
                        'clave' => $v['plantilla'],
                        'codigo' => $v['codigo_formato'],
                        'revision' => $v['revision_formato'],
                        'fechaEmision' => $v['fecha_emision'],
                        'fechaRevision' => $v['fecha_revision'],
                        'nombreDocumento' => $v['nombre_documento'],
                    ],
                    'razonSocial' => $v['razon_social'],
                    'rfc' => $v['rfc'] ?? null,
                    'fecha' => $v['fecha'],
                    'fechaRequerida' => $v['fecha_requerida'] ?? null,
                    'prioridad' => $v['prioridad'],
                    'elabora' => $persona((int) $v['elabora_empleado_id']),
                    'solicitante' => $persona((int) $v['solicitante_empleado_id']),
                    'areaSolicitante' => $v['area_solicitante'] ?? null,
                    'justificacion' => $v['justificacion'],
                    'observaciones' => $v['observaciones'] ?? null,
                    'mostrarPrecios' => (bool) ($v['mostrar_precios'] ?? false),
                    'firmas' => array_values($v['firmas']),
                    'partidas' => $partidas->all(),
                ],
            ]);

            $requisicion->partidas()->createMany(
                $partidas->map(fn (array $p): array => collect($p)->except(['reemplazo', 'proveedor'])->all())->all(),
            );

            return $requisicion;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Requisición {$requisicion->folio} generada."]);
        Inertia::flash('requisicion_generada', $requisicion->folio);

        return to_route('compras.requisiciones');
    }

    /** Sube el PDF firmado: la requisición queda autorizada. */
    public function firmado(Request $request, Requisicion $requisicion): RedirectResponse
    {
        abort_unless($requisicion->abierta(), 422, 'La requisición ya está cerrada.');

        $datos = $request->validate([
            'archivo' => ['required', 'file', 'mimes:pdf', 'max:10240'],
            'fecha_autorizacion' => ['required', 'date', 'after_or_equal:'.$requisicion->fecha->toDateString(), 'before_or_equal:today'],
        ], [
            'archivo.required' => 'Adjunta el PDF firmado.',
            'archivo.mimes' => 'El archivo debe ser PDF.',
            'archivo.max' => 'El PDF no debe pasar de 10 MB.',
            'fecha_autorizacion.after_or_equal' => 'No puede ser anterior a la fecha de la requisición.',
        ]);

        $ruta = $request->file('archivo')->storeAs(self::CARPETA, "{$requisicion->folio}.pdf", 'local');

        $requisicion->update([
            'estatus' => Requisicion::AUTORIZADA,
            'archivo_firmado' => $ruta,
            'fecha_autorizacion' => $datos['fecha_autorizacion'],
            'actualizado_por' => $request->user()?->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Requisición {$requisicion->folio} autorizada."]);

        return back();
    }

    public function archivo(Requisicion $requisicion): StreamedResponse
    {
        abort_unless($requisicion->archivo_firmado && Storage::disk('local')->exists($requisicion->archivo_firmado), 404);

        return Storage::disk('local')->response($requisicion->archivo_firmado, "{$requisicion->folio}.pdf");
    }

    /** Surtida (con fecha), rechazada o cancelada (con motivo). */
    public function estatus(Request $request, Requisicion $requisicion): RedirectResponse
    {
        abort_unless($requisicion->abierta(), 422, 'La requisición ya está cerrada.');

        $datos = $request->validate([
            'estatus' => ['required', Rule::in([Requisicion::SURTIDA, Requisicion::RECHAZADA, Requisicion::CANCELADA])],
            'fecha_surtida' => ['exclude_unless:estatus,surtida', 'required', 'date', 'before_or_equal:today'],
            'motivo' => ['exclude_if:estatus,surtida', 'required', 'string', 'max:255'],
        ], [
            'fecha_surtida.required' => 'Indica la fecha en que se surtió.',
            'motivo.required' => 'Indica el motivo.',
        ]);

        abort_if(
            $datos['estatus'] === Requisicion::SURTIDA && $requisicion->estatus !== Requisicion::AUTORIZADA,
            422,
            'Solo se puede marcar como surtida una requisición autorizada.',
        );

        $requisicion->update([...$datos, 'actualizado_por' => $request->user()?->id]);

        $texto = ['surtida' => 'marcada como surtida', 'rechazada' => 'rechazada', 'cancelada' => 'cancelada'][$datos['estatus']];
        Inertia::flash('toast', ['type' => 'success', 'message' => "Requisición {$requisicion->folio} {$texto}."]);

        return back();
    }
}
