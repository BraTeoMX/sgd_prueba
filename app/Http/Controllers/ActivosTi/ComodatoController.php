<?php

namespace App\Http\Controllers\ActivosTi;

use App\Http\Controllers\Controller;
use App\Models\Asignacion;
use App\Models\Empresa;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Generador de contratos de comodato (formato FOSI) a partir de las
 * asignaciones vigentes. No guarda nada: arma el formato con los datos
 * de la asignación para imprimirlo o guardarlo como PDF.
 */
class ComodatoController extends Controller
{
    public function index(Request $request): Response
    {
        $asignaciones = Asignacion::query()
            ->vigentes()
            ->with([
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
            ])
            ->orderByDesc('consecutivo')
            ->get();

        return Inertia::render('activos-ti/comodatos', [
            'asignaciones' => $asignaciones->map(fn (Asignacion $a): array => [
                'id' => $a->id,
                'folio' => $a->folio,
                'fecha_entrega' => $a->fecha_entrega->toDateString(),
                'observaciones' => $a->observaciones,
                'empresa_uso_id' => $a->empresa_uso_id,
                'accesorios' => $a->accesorios->map(fn ($acc): array => [
                    'nombre' => $acc->nombre,
                    'cantidad' => (int) ($acc->pivot->cantidad ?? 1),
                ])->values(),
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
            ]),
            'empresas' => Empresa::query()
                ->orderBy('nombre')
                ->get(['id', 'nombre', 'razon_social', 'rfc', 'prefijo']),
            'seleccion' => $request->string('asignacion')->toString() ?: null,
        ]);
    }
}
