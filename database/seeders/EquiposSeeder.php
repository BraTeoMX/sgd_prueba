<?php

namespace Database\Seeders;

use App\Models\Empresa;
use App\Models\Equipo;
use App\Models\EstadoEquipo;
use App\Models\Marca;
use App\Models\Modelo;
use App\Models\TipoEquipo;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Equipos importados de la hoja "Equipos" del archivo
 * "Control de equipos de cómputo y celulares".
 *
 * - "POCO M7 / 25062PC34G" se separa en marca POCO, modelo M7 y número de parte.
 * - "No. serie / IMEI" se importa como número de serie (los IMEI quedan por capturar).
 * - Se omite la fila "#ERROR!" del Excel.
 *
 * Es idempotente: identifica cada equipo por su etiqueta.
 */
class EquiposSeeder extends Seeder
{
    /**
     * [prefijo tipo, consecutivo, marca, modelo, número de serie, prefijo empresa, estado, fecha de registro, observaciones]
     *
     * @var list<array{0: string, 1: int, 2: string, 3: string, 4: ?string, 5: string, 6: string, 7: string, 8: ?string}>
     */
    private const EQUIPOS = [
        ['PC', 1, 'AOC', 'PA3', 'CCA2604160344265050206', '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 1, 'POCO', 'M7', '68571/66RB00672', '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 2, 'POCO', 'M7', '68571/66RB01454', '7M', 'en_uso', '2026-12-05', 'a reserva, no se define bien'],
        ['CEL', 3, 'POCO', 'M7', '68571/66RB01480', '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 4, 'POCO', 'M7', '68571/66RB01083', '7M', 'en_uso', '2026-12-05', 'se le asigno a cesar pero falta el numero de serie'],
        ['PC', 2, 'AOC', '3A3', 'CCA2604160343265070331', '7M', 'en_uso', '2026-12-05', null],
        ['PC', 3, 'AOC', '3A3', 'CCA2604160343265070264', '7M', 'en_uso', '2026-12-05', null],
        ['LAP', 1, 'Lenovo', '83ER', 'PF58VXQM', '7M', 'en_uso', '2026-12-05', null],
        ['LAP', 2, 'AOC', 'AM16PRO', 'EAUJX0805001202509240100/ADPAC', '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 5, 'POCO', 'M7', null, '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 6, 'POCO', 'M7', null, '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 7, 'KINGNONG', 'ES', null, '7M', 'en_uso', '2026-12-05', null],
        ['PC', 4, 'NUC', 'NUC12W', null, '7M', 'en_uso', '2026-12-05', null],
        ['CEL', 8, 'POCO', 'M7', null, '7M', 'en_uso', '2026-12-05', null],
        ['LAP', 3, 'Lenovo', 'X1 YOGA', 'PF2JGW7Z', '7M', 'disponible', '2026-12-08', null],
    ];

    public function run(): void
    {
        $tipos = TipoEquipo::all()->keyBy('prefijo');
        $empresas = Empresa::pluck('id', 'prefijo');
        $estados = EstadoEquipo::pluck('id', 'clave');
        $marcas = Marca::pluck('id', 'nombre');

        foreach (self::EQUIPOS as [$tipo, $consecutivo, $marca, $modelo, $serie, $empresa, $estado, $fecha, $observaciones]) {
            $tipoEquipo = $tipos[$tipo] ?? throw new RuntimeException("Tipo no encontrado: {$tipo}");
            $marcaId = $marcas[$marca] ?? throw new RuntimeException("Marca no encontrada: {$marca}");
            $modeloId = Modelo::where('marca_id', $marcaId)->where('nombre', $modelo)->value('id')
                ?? throw new RuntimeException("Modelo no encontrado: {$marca} {$modelo}");

            $etiqueta = Equipo::formatearEtiqueta($tipoEquipo->prefijo, $consecutivo);

            // Se asignan consecutivo y etiqueta aquí porque DatabaseSeeder
            // desactiva los eventos de modelo (WithoutModelEvents).
            $equipo = Equipo::withTrashed()->firstOrNew(['etiqueta' => $etiqueta]);
            $equipo->fill([
                'tipo_equipo_id' => $tipoEquipo->id,
                'modelo_id' => $modeloId,
                'numero_serie' => $serie,
                'empresa_id' => $empresas[$empresa] ?? throw new RuntimeException("Empresa no encontrada: {$empresa}"),
                'estado_equipo_id' => $estados[$estado] ?? throw new RuntimeException("Estado no encontrado: {$estado}"),
                'fecha_registro' => $fecha,
                'observaciones' => $observaciones,
            ]);
            $equipo->consecutivo = $consecutivo;
            $equipo->etiqueta = $etiqueta;
            $equipo->save();
        }
    }
}
