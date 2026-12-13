<?php

namespace Database\Seeders;

use App\Models\CompaniaTelefonica;
use App\Models\EstadoEquipo;
use App\Models\Marca;
use App\Models\Modelo;
use App\Models\TipoEquipo;
use Illuminate\Database\Seeder;

/**
 * Catálogos del módulo Activos de TI. Es idempotente.
 */
class CatalogosEquiposSeeder extends Seeder
{
    public function run(): void
    {
        // Tipos de equipo: los 3 del Excel + los que ya mostraba la vista
        foreach ([
            ['nombre' => 'Computadora', 'prefijo' => 'PC', 'icono' => 'computadora', 'usa_especificaciones' => true, 'orden' => 1],
            ['nombre' => 'Laptop', 'prefijo' => 'LAP', 'icono' => 'laptop', 'usa_especificaciones' => true, 'orden' => 2],
            ['nombre' => 'Celular', 'prefijo' => 'CEL', 'icono' => 'celular', 'usa_imei' => true, 'usa_linea' => true, 'orden' => 3],
            ['nombre' => 'Tablet', 'prefijo' => 'TAB', 'icono' => 'tablet', 'usa_imei' => true, 'usa_especificaciones' => true, 'usa_linea' => true, 'orden' => 4],
            ['nombre' => 'Monitor', 'prefijo' => 'MON', 'icono' => 'monitor', 'orden' => 5],
            ['nombre' => 'Impresora', 'prefijo' => 'IMP', 'icono' => 'impresora', 'orden' => 6],
            ['nombre' => 'Equipo de red', 'prefijo' => 'RED', 'icono' => 'red', 'orden' => 7],
        ] as $tipo) {
            TipoEquipo::updateOrCreate(['prefijo' => $tipo['prefijo']], [
                'usa_imei' => false,
                'usa_especificaciones' => false,
                'usa_linea' => false,
                ...$tipo,
            ]);
        }

        // Estados: los 4 del Excel + En reparación y Extraviado
        foreach ([
            ['clave' => EstadoEquipo::DISPONIBLE, 'nombre' => 'Disponible', 'color' => 'success', 'permite_asignar' => true, 'cuenta_en_inventario' => true, 'orden' => 1],
            ['clave' => EstadoEquipo::EN_USO, 'nombre' => 'En uso', 'color' => 'info', 'permite_asignar' => false, 'cuenta_en_inventario' => true, 'orden' => 2],
            ['clave' => EstadoEquipo::EN_REPARACION, 'nombre' => 'En reparación', 'color' => 'warning', 'permite_asignar' => false, 'cuenta_en_inventario' => true, 'orden' => 3],
            ['clave' => EstadoEquipo::DANADO, 'nombre' => 'Dañado', 'color' => 'danger', 'permite_asignar' => false, 'cuenta_en_inventario' => true, 'orden' => 4],
            ['clave' => EstadoEquipo::EXTRAVIADO, 'nombre' => 'Extraviado', 'color' => 'danger', 'permite_asignar' => false, 'cuenta_en_inventario' => false, 'orden' => 5],
            ['clave' => EstadoEquipo::BAJA, 'nombre' => 'Baja', 'color' => 'neutral', 'permite_asignar' => false, 'cuenta_en_inventario' => false, 'orden' => 6],
        ] as $estado) {
            EstadoEquipo::updateOrCreate(['clave' => $estado['clave']], $estado);
        }

        foreach (['Telcel', 'AT&T', 'Movistar', 'Unefon', 'Bait', 'Otra'] as $compania) {
            CompaniaTelefonica::updateOrCreate(['nombre' => $compania]);
        }

        // Marcas y modelos tomados de la hoja "Equipos"
        $modelos = [
            'AOC' => [['PA3', null], ['3A3', null], ['AM16PRO', null]],
            'POCO' => [['M7', '25062PC34G']],
            'Lenovo' => [['83ER', null], ['X1 YOGA', null]],
            'KINGNONG' => [['ES', null]],
            'NUC' => [['NUC12W', null]],
        ];

        foreach ($modelos as $nombreMarca => $lista) {
            $marca = Marca::updateOrCreate(['nombre' => $nombreMarca]);

            foreach ($lista as [$modelo, $numeroParte]) {
                Modelo::updateOrCreate(
                    ['marca_id' => $marca->id, 'nombre' => $modelo],
                    ['numero_parte' => $numeroParte],
                );
            }
        }
    }
}
