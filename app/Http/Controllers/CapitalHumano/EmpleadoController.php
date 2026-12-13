<?php

namespace App\Http\Controllers\CapitalHumano;

use App\Http\Controllers\Controller;
use App\Http\Requests\CapitalHumano\CambiarEstatusEmpleadoRequest;
use App\Http\Requests\CapitalHumano\StoreEmpleadoRequest;
use App\Http\Requests\CapitalHumano\UpdateEmpleadoRequest;
use App\Models\Area;
use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\EstatusEmpleado;
use App\Models\HistorialEstatusEmpleado;
use App\Models\MotivoBaja;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class EmpleadoController extends Controller
{
    /**
     * Directorio de empleados con sus catálogos para filtros y formularios.
     */
    public function index(): Response
    {
        $empleados = Empleado::query()
            ->with([
                'empresa:id,nombre,prefijo',
                'puesto:id,nombre,area_id',
                'puesto.area:id,nombre',
                'estatus:id,clave,nombre,color,cuenta_como_activo',
                'motivoBaja:id,nombre',
                'jefeInmediato:id,nombres,apellido_paterno,apellido_materno',
            ])
            ->join('empresas', 'empresas.id', '=', 'empleados.empresa_id')
            ->orderBy('empresas.nombre')
            ->orderBy('empleados.numero_empleado')
            ->select('empleados.*')
            ->get();

        return Inertia::render('capital-humano/empleados', [
            'empleados' => $empleados->map(fn (Empleado $e): array => [
                'id' => $e->id,
                'clave' => $e->clave,
                'numero_empleado' => $e->numero_empleado,
                'nombre_completo' => $e->nombre_completo,
                'empresa' => ['id' => $e->empresa->id, 'nombre' => $e->empresa->nombre],
                'puesto' => ['id' => $e->puesto->id, 'nombre' => $e->puesto->nombre],
                'area' => $e->puesto->area
                    ? ['id' => $e->puesto->area->id, 'nombre' => $e->puesto->area->nombre]
                    : null,
                'estatus' => [
                    'clave' => $e->estatus->clave,
                    'nombre' => $e->estatus->nombre,
                    'color' => $e->estatus->color,
                    'cuenta_como_activo' => $e->estatus->cuenta_como_activo,
                ],
                'fecha_baja' => $e->fecha_baja?->toDateString(),
                'motivo_baja' => $e->motivoBaja?->nombre,
                'jefe_inmediato' => $e->jefeInmediato?->nombre_completo,
                'fecha_ingreso' => $e->fecha_ingreso?->toDateString(),
                'requiere_celular' => $e->requiere_celular,
                'correo_corporativo' => $e->correo_corporativo,
                'telefono' => $e->telefono,
            ]),
            'catalogos' => [
                'empresas' => Empresa::query()
                    ->where('activo', true)
                    ->orderBy('nombre')
                    ->get(['id', 'nombre', 'prefijo'])
                    ->map(fn (Empresa $empresa): array => [
                        ...$empresa->only(['id', 'nombre', 'prefijo']),
                        'siguiente_numero' => $this->siguienteNumero($empresa->id),
                    ]),
                'areas' => Area::query()
                    ->where('activo', true)
                    ->with(['puestos' => fn ($q) => $q->where('activo', true)->orderBy('nombre')->select(['id', 'area_id', 'nombre'])])
                    ->orderBy('nombre')
                    ->get(['id', 'nombre'])
                    ->map(fn (Area $area): array => [
                        'id' => $area->id,
                        'nombre' => $area->nombre,
                        'puestos' => $area->puestos->map(fn ($p): array => $p->only(['id', 'nombre']))->values(),
                    ]),
                'estatus' => EstatusEmpleado::query()
                    ->orderBy('orden')
                    ->get(['clave', 'nombre', 'cuenta_como_activo']),
                'motivos_baja' => MotivoBaja::query()
                    ->where('activo', true)
                    ->orderBy('id')
                    ->get(['id', 'nombre']),
                'jefes' => Empleado::query()
                    ->activos()
                    ->orderBy('nombres')
                    ->get(['id', 'clave', 'nombres', 'apellido_paterno', 'apellido_materno'])
                    ->map(fn (Empleado $e): array => [
                        'id' => $e->id,
                        'clave' => $e->clave,
                        'nombre' => $e->nombre_completo,
                    ]),
            ],
        ]);
    }

    /**
     * Datos completos de un empleado para los formularios de edición y
     * cambio de estatus (incluye los datos sensibles y el historial).
     */
    public function show(Empleado $empleado): JsonResponse
    {
        $contacto = $empleado->contactoPrincipal();

        $historial = $empleado->historialEstatus()
            ->with(['estatusAnterior:id,nombre', 'estatusNuevo:id,nombre', 'motivoBaja:id,nombre', 'usuario:id,name'])
            ->limit(10)
            ->get()
            ->map(fn (HistorialEstatusEmpleado $h): array => [
                'id' => $h->id,
                'fecha' => $h->fecha->toDateString(),
                'estatus_anterior' => $h->estatusAnterior?->nombre,
                'estatus_nuevo' => $h->estatusNuevo->nombre,
                'motivo_baja' => $h->motivoBaja?->nombre,
                'notas' => $h->notas,
                'usuario' => $h->usuario?->name,
            ]);

        return response()->json([
            'id' => $empleado->id,
            'clave' => $empleado->clave,
            'empresa_id' => $empleado->empresa_id,
            'numero_empleado' => $empleado->numero_empleado,
            'nombres' => $empleado->nombres,
            'apellido_paterno' => $empleado->apellido_paterno,
            'apellido_materno' => $empleado->apellido_materno,
            'puesto_id' => $empleado->puesto_id,
            'jefe_inmediato_id' => $empleado->jefe_inmediato_id,
            'fecha_ingreso' => $empleado->fecha_ingreso?->toDateString(),
            'fecha_baja' => $empleado->fecha_baja?->toDateString(),
            'requiere_celular' => $empleado->requiere_celular,
            'correo_corporativo' => $empleado->correo_corporativo,
            'correo_personal' => $empleado->correo_personal,
            'telefono' => $empleado->telefono,
            'rfc' => $empleado->rfc,
            'curp' => $empleado->curp,
            'nss' => $empleado->nss,
            'notas' => $empleado->notas,
            'contacto_emergencia' => [
                'nombre' => $contacto?->nombre,
                'parentesco' => $contacto?->parentesco,
                'telefono' => $contacto?->telefono,
            ],
            'historial' => $historial,
        ]);
    }

    /**
     * Alta de empleado. Siempre entra con estatus "Activo".
     */
    public function store(StoreEmpleadoRequest $request): RedirectResponse
    {
        $datos = $request->validated();

        $empleado = DB::transaction(function () use ($datos, $request): Empleado {
            $activo = EstatusEmpleado::where('clave', EstatusEmpleado::ACTIVO)->firstOrFail();

            $empleado = Empleado::create([
                ...Arr::except($datos, ['contacto_emergencia']),
                'estatus_empleado_id' => $activo->id,
            ]);

            $this->guardarContacto($empleado, $datos['contacto_emergencia'] ?? []);

            $empleado->historialEstatus()->create([
                'estatus_anterior_id' => null,
                'estatus_nuevo_id' => $activo->id,
                'fecha' => $empleado->fecha_ingreso ?? now(),
                'notas' => 'Alta en el sistema',
                'user_id' => $request->user()?->id,
            ]);

            return $empleado;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Empleado {$empleado->clave} registrado."]);

        return to_route('capital-humano.empleados.index');
    }

    /**
     * Edición de los datos del empleado. El estatus no se cambia aquí:
     * tiene su propio flujo (cambiarEstatus) para registrar fecha y motivo.
     */
    public function update(UpdateEmpleadoRequest $request, Empleado $empleado): RedirectResponse
    {
        $datos = $request->validated();
        $claveAnterior = $empleado->clave;

        DB::transaction(function () use ($empleado, $datos): void {
            $empleado->update(Arr::except($datos, ['contacto_emergencia']));
            $this->guardarContacto($empleado, $datos['contacto_emergencia'] ?? []);
        });

        $mensaje = $claveAnterior === $empleado->clave
            ? "Empleado {$empleado->clave} actualizado."
            : "Empleado actualizado. Su clave cambió de {$claveAnterior} a {$empleado->clave}.";

        Inertia::flash('toast', ['type' => 'success', 'message' => $mensaje]);

        return to_route('capital-humano.empleados.index');
    }

    /**
     * Baja o reactivación del empleado. Guarda el movimiento en el historial.
     */
    public function cambiarEstatus(CambiarEstatusEmpleadoRequest $request, Empleado $empleado): RedirectResponse
    {
        $destino = $request->estatusDestino();
        $esBaja = $request->esBaja();
        $fecha = $request->date('fecha');

        DB::transaction(function () use ($request, $empleado, $destino, $esBaja, $fecha): void {
            $anterior = $empleado->estatus_empleado_id;

            $empleado->update([
                'estatus_empleado_id' => $destino->id,
                'fecha_baja' => $esBaja ? $fecha : null,
                'motivo_baja_id' => $esBaja ? $request->integer('motivo_baja_id') : null,
            ]);

            $empleado->historialEstatus()->create([
                'estatus_anterior_id' => $anterior,
                'estatus_nuevo_id' => $destino->id,
                'fecha' => $fecha,
                'motivo_baja_id' => $esBaja ? $request->integer('motivo_baja_id') : null,
                'notas' => $request->input('notas'),
                'user_id' => $request->user()?->id,
            ]);
        });

        $mensaje = $esBaja
            ? "Se registró la baja de {$empleado->clave}."
            : "{$empleado->clave} se reactivó como {$destino->nombre}.";

        Inertia::flash('toast', ['type' => 'success', 'message' => $mensaje]);

        return to_route('capital-humano.empleados.index');
    }

    /**
     * Crea, actualiza o elimina el contacto de emergencia principal.
     *
     * @param  array{nombre?: ?string, parentesco?: ?string, telefono?: ?string}  $datos
     */
    private function guardarContacto(Empleado $empleado, array $datos): void
    {
        $contacto = $empleado->contactoPrincipal();

        if (blank($datos['nombre'] ?? null)) {
            $contacto?->delete();

            return;
        }

        $valores = [
            'nombre' => $datos['nombre'],
            'parentesco' => $datos['parentesco'] ?? null,
            'telefono' => $datos['telefono'] ?? '',
            'es_principal' => true,
        ];

        $contacto
            ? $contacto->update($valores)
            : $empleado->contactosEmergencia()->create($valores);
    }

    /**
     * Siguiente número disponible en la empresa (incluye bajas y eliminados
     * para no reutilizar números).
     */
    private function siguienteNumero(int $empresaId): string
    {
        $maximo = Empleado::withTrashed()
            ->where('empresa_id', $empresaId)
            ->pluck('numero_empleado')
            ->map(fn (string $n): int => (int) $n)
            ->max() ?? 0;

        return str_pad((string) ($maximo + 1), 3, '0', STR_PAD_LEFT);
    }
}
