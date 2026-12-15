<?php

namespace App\Http\Controllers\ActivosTi;

use App\Http\Controllers\Controller;
use App\Http\Requests\ActivosTi\AccesoRequest;
use App\Models\Acceso;
use App\Models\Asignacion;
use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\Equipo;
use App\Models\SistemaAcceso;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Recursos por colaborador: equipos asignados, líneas de la empresa y
 * accesos a sistemas o unidades con cámara. Nunca guarda contraseñas.
 */
class RecursoController extends Controller
{
    public function index(): Response
    {
        $empleados = Empleado::query()
            ->activos()
            ->with(['empresa:id,nombre', 'puesto:id,nombre,area_id', 'puesto.area:id,nombre'])
            ->orderBy('empresa_id')
            ->orderBy('numero_empleado')
            ->get();

        $ids = $empleados->pluck('id');

        $asignaciones = Asignacion::query()
            ->vigentes()
            ->whereIn('empleado_id', $ids)
            ->with([
                'equipo:id,etiqueta,tipo_equipo_id,modelo_id,numero_serie,imei_1,numero_linea,compania_telefonica_id',
                'equipo.tipo:id,nombre,icono,orden',
                'equipo.modelo:id,marca_id,nombre',
                'equipo.modelo.marca:id,nombre',
                'equipo.companiaTelefonica:id,nombre',
                'comodatos' => fn ($q) => $q->vigentes()->select('comodatos.id', 'folio', 'estatus'),
            ])
            ->orderBy('fecha_entrega')
            ->get()
            ->groupBy('empleado_id');

        $accesos = Acceso::query()
            ->whereIn('empleado_id', $ids)
            ->with([
                'sistema:id,nombre,tipo',
                'equipo:id,etiqueta,modelo_id,numero_serie,imei_1,numero_linea,compania_telefonica_id',
                'equipo.modelo:id,marca_id,nombre',
                'equipo.modelo.marca:id,nombre',
                'equipo.companiaTelefonica:id,nombre',
                'otorgadoPor:id,name',
                'revocadoPor:id,name',
            ])
            ->orderByDesc('fecha_alta')
            ->orderByDesc('id')
            ->get()
            ->groupBy('empleado_id');

        return Inertia::render('activos-ti/recursos', [
            'colaboradores' => $empleados->map(fn (Empleado $e): array => [
                'id' => $e->id,
                'clave' => $e->clave,
                'nombre' => $e->nombre_completo,
                'puesto' => $e->puesto?->nombre,
                'area' => $e->puesto?->area?->nombre,
                'empresa' => $e->empresa?->only(['id', 'nombre']),
                'correo_corporativo' => $e->correo_corporativo,
                'requiere_celular' => $e->requiere_celular,
                'equipos' => ($asignaciones[$e->id] ?? collect())->map(fn (Asignacion $a): array => [
                    'asignacion' => $a->folio,
                    'fecha_entrega' => $a->fecha_entrega->toDateString(),
                    'etiqueta' => $a->equipo->etiqueta,
                    'tipo' => $a->equipo->tipo->only(['nombre', 'icono', 'orden']),
                    'descripcion' => trim(($a->equipo->modelo?->marca?->nombre ?? '').' '.($a->equipo->modelo?->nombre ?? '')),
                    'marca' => $a->equipo->modelo?->marca?->nombre,
                    'modelo' => $a->equipo->modelo?->nombre,
                    'numero_serie' => $a->equipo->numero_serie,
                    'imei' => $a->equipo->imei_1,
                    'numero_linea' => $a->equipo->numero_linea,
                    'compania' => $a->equipo->companiaTelefonica?->nombre,
                    'comodato' => $a->comodatos->first()?->only(['folio', 'estatus']),
                ])->values(),
                'accesos' => ($accesos[$e->id] ?? collect())->map(fn (Acceso $x): array => $this->filaAcceso($x))->values(),
            ]),
            'sistemas' => SistemaAcceso::query()
                ->where('activo', true)
                ->orderBy('orden')
                ->orderBy('nombre')
                ->get(['id', 'nombre', 'tipo']),
            'camaras' => Equipo::query()
                ->enInventario()
                ->whereHas('tipo', fn ($q) => $q->where('prefijo', 'CAM'))
                ->with(['modelo:id,marca_id,nombre', 'modelo.marca:id,nombre', 'companiaTelefonica:id,nombre'])
                ->orderBy('etiqueta')
                ->get(['id', 'etiqueta', 'modelo_id', 'numero_linea', 'compania_telefonica_id'])
                ->map(fn (Equipo $c): array => [
                    'id' => $c->id,
                    'etiqueta' => $c->etiqueta,
                    'descripcion' => trim(($c->modelo?->marca?->nombre ?? '').' '.($c->modelo?->nombre ?? '')),
                    'numero_linea' => $c->numero_linea,
                    'compania' => $c->companiaTelefonica?->nombre,
                ]),
            'empresas' => Empresa::query()->orderBy('nombre')->get(['id', 'nombre']),
        ]);
    }

    public function store(AccesoRequest $request): RedirectResponse
    {
        $datos = $this->datosAcceso($request);

        Acceso::create([
            ...$datos,
            'empleado_id' => $request->integer('empleado_id'),
            'estatus' => Acceso::ACTIVO,
            'otorgado_por' => $request->user()?->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Acceso registrado.']);

        return back();
    }

    public function update(AccesoRequest $request, Acceso $acceso): RedirectResponse
    {
        abort_if($acceso->estatus === Acceso::REVOCADO, 422, 'El acceso está revocado.');

        $acceso->update($this->datosAcceso($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Acceso actualizado.']);

        return back();
    }

    public function revocar(Request $request, Acceso $acceso): RedirectResponse
    {
        abort_if($acceso->estatus === Acceso::REVOCADO, 422, 'El acceso ya está revocado.');

        $datos = $request->validate([
            'fecha_revocacion' => ['required', 'date', 'after_or_equal:'.$acceso->fecha_alta->toDateString(), 'before_or_equal:today'],
            'motivo_revocacion' => ['required', 'string', 'max:255'],
        ], [
            'fecha_revocacion.after_or_equal' => 'No puede ser anterior a la fecha de alta.',
            'motivo_revocacion.required' => 'Indica el motivo.',
        ]);

        $acceso->update([
            ...$datos,
            'estatus' => Acceso::REVOCADO,
            'revocado_por' => $request->user()?->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Acceso revocado.']);

        return back();
    }

    /**
     * Campos comunes de alta y edición. Si el acceso es "Otro…", lo agrega
     * al catálogo (o reutiliza el que ya exista con ese nombre).
     *
     * @return array<string, mixed>
     */
    private function datosAcceso(AccesoRequest $request): array
    {
        $sistemaId = $request->integer('sistema_acceso_id');

        if (! $sistemaId) {
            $sistemaId = SistemaAcceso::query()->firstOrCreate(
                ['nombre' => trim((string) $request->input('sistema_nuevo'))],
                [
                    'tipo' => $request->tipoSistema(),
                    'orden' => (int) SistemaAcceso::query()->max('orden') + 1,
                    'activo' => true,
                ],
            )->id;
        }

        $esUnidad = $request->tipoSistema() === SistemaAcceso::UNIDAD;

        return [
            'sistema_acceso_id' => $sistemaId,
            'forma_acceso' => $request->input('forma_acceso'),
            'usuario' => $esUnidad ? null : $request->input('usuario'),
            'rol' => $request->input('rol'),
            'resguardo_contrasena' => $esUnidad ? null : $request->input('resguardo_contrasena'),
            'equipo_id' => $esUnidad ? $request->integer('equipo_id') : null,
            'referencia' => $esUnidad ? $request->input('referencia') : null,
            'fecha_alta' => $request->input('fecha_alta'),
            'notas' => $request->input('notas'),
        ];
    }

    /** @return array<string, mixed> */
    private function filaAcceso(Acceso $x): array
    {
        return [
            'id' => $x->id,
            'sistema' => $x->sistema->only(['id', 'nombre', 'tipo']),
            'forma_acceso' => $x->forma_acceso,
            'usuario' => $x->usuario,
            'rol' => $x->rol,
            'resguardo_contrasena' => $x->resguardo_contrasena,
            'equipo' => $x->equipo ? [
                'id' => $x->equipo->id,
                'etiqueta' => $x->equipo->etiqueta,
                'descripcion' => trim(($x->equipo->modelo?->marca?->nombre ?? '').' '.($x->equipo->modelo?->nombre ?? '')),
                'numero_serie' => $x->equipo->numero_serie,
                'imei' => $x->equipo->imei_1,
                'numero_linea' => $x->equipo->numero_linea,
                'compania' => $x->equipo->companiaTelefonica?->nombre,
            ] : null,
            'referencia' => $x->referencia,
            'estatus' => $x->estatus,
            'fecha_alta' => $x->fecha_alta->toDateString(),
            'fecha_revocacion' => $x->fecha_revocacion?->toDateString(),
            'motivo_revocacion' => $x->motivo_revocacion,
            'notas' => $x->notas,
            'otorgado_por' => $x->otorgadoPor?->name,
            'revocado_por' => $x->revocadoPor?->name,
        ];
    }
}
