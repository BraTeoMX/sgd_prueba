<?php

namespace App\Http\Controllers\CapitalHumano;

use App\Http\Controllers\Controller;
use App\Http\Requests\CapitalHumano\StoreEmpleadoRequest;
use App\Models\Area;
use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\EstatusEmpleado;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class EmpleadoController extends Controller
{
    /**
     * Directorio de empleados con sus catálogos para filtros y alta.
     */
    public function index(): Response
    {
        $empleados = Empleado::query()
            ->with([
                'empresa:id,nombre,prefijo',
                'puesto:id,nombre,area_id',
                'puesto.area:id,nombre',
                'estatus:id,clave,nombre,color,cuenta_como_activo',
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
                        'puestos' => $area->puestos->map(fn ($p): array => Arr::only($p->toArray(), ['id', 'nombre']))->values(),
                    ]),
                'estatus' => EstatusEmpleado::query()
                    ->orderBy('orden')
                    ->get(['clave', 'nombre']),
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
     * Alta de empleado. Siempre entra con estatus "Activo"; la baja se
     * registrará con su propio flujo (fecha y motivo).
     */
    public function store(StoreEmpleadoRequest $request): RedirectResponse
    {
        $datos = $request->validated();

        $empleado = DB::transaction(function () use ($datos): Empleado {
            $empleado = Empleado::create([
                ...Arr::except($datos, ['contacto_emergencia']),
                'estatus_empleado_id' => EstatusEmpleado::where('clave', EstatusEmpleado::ACTIVO)->value('id'),
            ]);

            $contacto = $datos['contacto_emergencia'] ?? [];

            if (filled($contacto['nombre'] ?? null)) {
                $empleado->contactosEmergencia()->create([
                    'nombre' => $contacto['nombre'],
                    'parentesco' => $contacto['parentesco'] ?? null,
                    'telefono' => $contacto['telefono'],
                    'es_principal' => true,
                ]);
            }

            return $empleado;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Empleado {$empleado->clave} registrado.",
        ]);

        return to_route('capital-humano.empleados.index');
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
