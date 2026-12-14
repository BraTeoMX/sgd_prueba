<?php

namespace App\Http\Controllers\ActivosTi;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivosTi\StoreComodatoRequest;
use App\Models\Asignacion;
use App\Models\Comodato;
use App\Models\Empresa;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Comodatos de equipo (formato 7M-FOSI-01 / Go-FOSI-01).
 *
 * Al generar uno se guarda con folio CMD-7M-2026-0001 y una copia de lo
 * impreso; después se sube el PDF firmado o se cancela.
 */
class ComodatoController extends Controller
{
    /** Carpeta del disco "local" (storage/app/private) para los PDF firmados. */
    private const CARPETA = 'comodatos';

    public function index(Request $request): Response
    {
        $asignaciones = $this->consultaAsignaciones()
            ->vigentes()
            ->with(['comodatos' => fn ($q) => $q->vigentes()->select('comodatos.id', 'folio', 'estatus')])
            ->orderByDesc('consecutivo')
            ->get();

        $historial = Comodato::query()
            ->with(['empleado:id,clave,nombres,apellido_paterno,apellido_materno', 'generadoPor:id,name', 'canceladoPor:id,name'])
            ->latest('id')
            ->get();

        return Inertia::render('activos-ti/comodatos', [
            'asignaciones' => $asignaciones->map(fn (Asignacion $a): array => [
                ...$this->filaAsignacion($a),
                'comodato' => $a->comodatos->first()?->only(['folio', 'estatus']),
            ]),
            'historial' => $historial->map(fn (Comodato $c): array => [
                'id' => $c->id,
                'folio' => $c->folio,
                'plantilla' => $c->plantilla,
                'codigo_formato' => $c->codigo_formato,
                'fecha' => $c->fecha->toDateString(),
                'estatus' => $c->estatus,
                'empleado' => [
                    'clave' => $c->empleado?->clave,
                    'nombre' => $c->empleado?->nombre_completo,
                ],
                'equipos' => collect($c->datos['asignaciones'] ?? [])->pluck('equipo.etiqueta')->values(),
                'asignaciones' => collect($c->datos['asignaciones'] ?? [])->pluck('folio')->values(),
                'tiene_archivo' => filled($c->archivo_firmado),
                'fecha_firma' => $c->fecha_firma?->toDateString(),
                'motivo_cancelacion' => $c->motivo_cancelacion,
                'cancelado_at' => $c->cancelado_at?->toDateString(),
                'cancelado_por' => $c->canceladoPor?->name,
                'generado_por' => $c->generadoPor?->name,
                'generado_at' => $c->created_at?->toDateTimeString(),
                'datos' => $c->datos,
            ]),
            'empresas' => Empresa::query()
                ->orderBy('nombre')
                ->get(['id', 'nombre', 'razon_social', 'rfc', 'prefijo']),
            'seleccion' => $request->string('asignacion')->toString() ?: null,
            'buscar' => $request->string('buscar')->toString() ?: null,
        ]);
    }

    /**
     * Guarda el comodato con su folio y una copia de lo que se imprime.
     */
    public function store(StoreComodatoRequest $request): RedirectResponse
    {
        $datos = $request->validated();

        $comodato = DB::transaction(function () use ($datos, $request): Comodato {
            $asignaciones = $this->consultaAsignaciones()
                ->whereIn('asignaciones.id', $datos['asignaciones'])
                ->orderBy('consecutivo')
                ->get();

            $comodato = Comodato::create([
                'plantilla' => $datos['plantilla'],
                'empresa_id' => $datos['empresa_id'] ?? null,
                'empleado_id' => $asignaciones->first()->empleado_id,
                'codigo_formato' => $datos['codigo_formato'],
                'revision_formato' => $datos['revision_formato'],
                'fecha' => $datos['fecha'],
                'lugar' => $datos['lugar'],
                'estatus' => Comodato::GENERADO,
                'generado_por' => $request->user()?->id,
                'datos' => [
                    'plantilla' => [
                        'clave' => $datos['plantilla'],
                        'codigo' => $datos['codigo_formato'],
                        'revision' => $datos['revision_formato'],
                        'fechaEmision' => $datos['fecha_emision'],
                        'fechaRevision' => $datos['fecha_revision'],
                        'nombreDocumento' => $datos['nombre_documento'],
                    ],
                    'razonSocial' => $datos['razon_social'],
                    'rfc' => $datos['rfc'] ?? null,
                    'lugar' => $datos['lugar'],
                    'fecha' => $datos['fecha'],
                    'estadoFisico' => $datos['estado_fisico'] ?? '',
                    'entregaNombre' => $datos['entrega_nombre'],
                    'entregaCargo' => $datos['entrega_cargo'] ?? '',
                    'gerenteNombre' => $datos['gerente_nombre'] ?? '',
                    'asignaciones' => $asignaciones->map(fn (Asignacion $a) => $this->filaAsignacion($a))->all(),
                ],
            ]);

            $comodato->asignaciones()->sync($asignaciones->pluck('id'));

            return $comodato;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Comodato {$comodato->folio} generado."]);
        Inertia::flash('comodato_generado', $comodato->folio);

        return to_route('activos-ti.comodatos.index');
    }

    /**
     * Sube el PDF escaneado con firmas. Marca el comodato como firmado y
     * registra la fecha de firma de responsiva en las asignaciones.
     */
    public function firmado(Request $request, Comodato $comodato): RedirectResponse
    {
        abort_if($comodato->estatus === Comodato::CANCELADO, 422, 'El comodato está cancelado.');

        $datos = $request->validate([
            'archivo' => ['required', 'file', 'mimes:pdf', 'max:10240'],
            'fecha_firma' => ['required', 'date', 'after_or_equal:'.$comodato->fecha->toDateString(), 'before_or_equal:today'],
        ], [
            'archivo.required' => 'Adjunta el PDF firmado.',
            'archivo.mimes' => 'El archivo debe ser PDF.',
            'archivo.max' => 'El PDF no debe pasar de 10 MB.',
            'fecha_firma.after_or_equal' => 'La firma no puede ser anterior a la fecha del comodato.',
        ]);

        DB::transaction(function () use ($request, $comodato, $datos): void {
            $ruta = $request->file('archivo')->storeAs(self::CARPETA, "{$comodato->folio}.pdf", 'local');

            $comodato->update([
                'estatus' => Comodato::FIRMADO,
                'archivo_firmado' => $ruta,
                'fecha_firma' => $datos['fecha_firma'],
                'firmado_registrado_por' => $request->user()?->id,
            ]);

            Asignacion::query()
                ->whereIn('id', $comodato->asignaciones()->pluck('asignaciones.id'))
                ->whereNull('fecha_firma_responsiva')
                ->update(['fecha_firma_responsiva' => $datos['fecha_firma']]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Comodato {$comodato->folio} marcado como firmado."]);

        return back();
    }

    /** Muestra el PDF firmado en el navegador. */
    public function archivo(Comodato $comodato): StreamedResponse
    {
        abort_unless($comodato->archivo_firmado && Storage::disk('local')->exists($comodato->archivo_firmado), 404);

        return Storage::disk('local')->response($comodato->archivo_firmado, "{$comodato->folio}.pdf");
    }

    /** Cancela el comodato (el folio no se reutiliza). */
    public function cancelar(Request $request, Comodato $comodato): RedirectResponse
    {
        abort_if($comodato->estatus === Comodato::CANCELADO, 422, 'El comodato ya está cancelado.');

        $datos = $request->validate(
            ['motivo_cancelacion' => ['required', 'string', 'max:255']],
            ['motivo_cancelacion.required' => 'Indica el motivo de la cancelación.'],
        );

        $comodato->update([
            'estatus' => Comodato::CANCELADO,
            'motivo_cancelacion' => $datos['motivo_cancelacion'],
            'cancelado_at' => now(),
            'cancelado_por' => $request->user()?->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Comodato {$comodato->folio} cancelado."]);

        return back();
    }

    /** @return Builder<Asignacion> */
    private function consultaAsignaciones(): Builder
    {
        return Asignacion::query()->with([
            'empleado:id,clave,nombres,apellido_paterno,apellido_materno,empresa_id,puesto_id,correo_corporativo',
            'empleado.puesto:id,area_id,nombre',
            'empleado.puesto.area:id,nombre',
            'empleado.empresa:id,nombre',
            'equipo' => fn ($q) => $q->select([
                'id', 'etiqueta', 'tipo_equipo_id', 'modelo_id', 'empresa_id', 'numero_serie',
                'imei_1', 'imei_2', 'numero_linea', 'compania_telefonica_id',
                'procesador', 'ram_gb', 'almacenamiento_gb', 'tipo_almacenamiento', 'sistema_operativo',
            ]),
            'equipo.tipo:id,nombre,icono',
            'equipo.modelo:id,marca_id,nombre',
            'equipo.modelo.marca:id,nombre',
            'equipo.companiaTelefonica:id,nombre',
            'accesorios:id,nombre',
        ]);
    }

    /** Datos de una asignación tal como se muestran e imprimen en el formato. */
    private function filaAsignacion(Asignacion $a): array
    {
        return [
            'id' => $a->id,
            'folio' => $a->folio,
            'fecha_entrega' => $a->fecha_entrega->toDateString(),
            'observaciones' => $a->observaciones,
            'empresa_uso_id' => $a->empresa_uso_id,
            'accesorios' => $a->accesorios->map(fn ($acc): array => [
                'nombre' => $acc->nombre,
                'cantidad' => (int) ($acc->pivot->cantidad ?? 1),
            ])->values()->all(),
            'empleado' => [
                'id' => $a->empleado->id,
                'clave' => $a->empleado->clave,
                'nombre' => $a->empleado->nombre_completo,
                'puesto' => $a->empleado->puesto?->nombre,
                'area' => $a->empleado->puesto?->area?->nombre,
                'empresa' => $a->empleado->empresa?->only(['id', 'nombre']),
                'correo' => $a->empleado->correo_corporativo,
            ],
            'equipo' => [
                'etiqueta' => $a->equipo->etiqueta,
                'tipo' => $a->equipo->tipo->only(['nombre', 'icono']),
                'marca' => $a->equipo->modelo?->marca?->nombre,
                'modelo' => $a->equipo->modelo?->nombre,
                'numero_serie' => $a->equipo->numero_serie,
                'empresa_id' => $a->equipo->empresa_id,
                'imei_1' => $a->equipo->imei_1,
                'imei_2' => $a->equipo->imei_2,
                'numero_linea' => $a->equipo->numero_linea,
                'compania' => $a->equipo->companiaTelefonica?->nombre,
                'procesador' => $a->equipo->procesador,
                'ram_gb' => $a->equipo->ram_gb,
                'almacenamiento_gb' => $a->equipo->almacenamiento_gb,
                'tipo_almacenamiento' => $a->equipo->tipo_almacenamiento,
                'sistema_operativo' => $a->equipo->sistema_operativo,
            ],
        ];
    }
}
