<?php

namespace Database\Seeders;

use App\Models\Area;
use App\Models\Empresa;
use App\Models\EstatusEmpleado;
use App\Models\MotivoBaja;
use App\Models\Puesto;
use Illuminate\Database\Seeder;

/**
 * Catálogos base del módulo de Capital humano.
 * Es idempotente: se puede ejecutar varias veces sin duplicar registros.
 */
class CatalogosSeeder extends Seeder
{
    public function run(): void
    {
        // Empresas (hoja "Listas" del Excel)
        foreach ([
            ['nombre' => '7m Telecom', 'prefijo' => '7M'],
            ['nombre' => 'GO Telecom', 'prefijo' => 'GO'],
        ] as $empresa) {
            Empresa::updateOrCreate(['prefijo' => $empresa['prefijo']], $empresa);
        }

        // Estatus de empleado (hoja "Listas" del Excel)
        foreach ([
            ['clave' => EstatusEmpleado::ACTIVO, 'nombre' => 'Activo', 'color' => 'success', 'cuenta_como_activo' => true, 'orden' => 1],
            ['clave' => EstatusEmpleado::BAJA, 'nombre' => 'Baja', 'color' => 'danger', 'cuenta_como_activo' => false, 'orden' => 2],
        ] as $estatus) {
            EstatusEmpleado::updateOrCreate(['clave' => $estatus['clave']], $estatus);
        }

        // Motivos de baja
        foreach ([
            'Renuncia voluntaria',
            'Término de contrato',
            'Despido justificado',
            'Despido injustificado',
            'Abandono de trabajo',
            'Jubilación',
            'Fallecimiento',
            'Otro',
        ] as $motivo) {
            MotivoBaja::updateOrCreate(['nombre' => $motivo]);
        }

        // Áreas y sus puestos (puestos tomados de la columna "Puesto/Área")
        $areas = [
            'Dirección general' => [
                'Gerente general',
                'Coordinadora de procesos',
            ],
            'Operaciones y planta externa' => [
                'Líder de cuadrilla',
                'Coordinador de cuadrillas',
                'Instalador',
                'Técnico planta externa',
                'Auxiliar técnico de planta externa',
                'Auxiliar técnico',
                'Especialista técnico en implementación y certificación de redes y fibra óptica',
                'Auxiliar administrativo de redes',
            ],
            'Atención a clientes' => [
                'Atención a clientes',
                'Auxiliar de atención a clientes',
            ],
            'Administración y finanzas' => [
                'Contador general',
                'Encargado administrativo y de almacén',
            ],
            'Recursos humanos' => [
                'Gerente de recursos humanos',
            ],
        ];

        foreach ($areas as $nombreArea => $puestos) {
            $area = Area::updateOrCreate(['nombre' => $nombreArea]);

            foreach ($puestos as $puesto) {
                Puesto::updateOrCreate(['nombre' => $puesto], ['area_id' => $area->id]);
            }
        }
    }
}
