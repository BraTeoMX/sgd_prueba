<?php

namespace Database\Seeders;

use App\Models\Empleado;
use App\Models\Empresa;
use App\Models\EstatusEmpleado;
use App\Models\Puesto;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Empleados importados de la hoja "Empleados" del archivo
 * "Control de equipos de cómputo y celulares".
 *
 * - Nombres en formato Título y sin espacios sobrantes.
 * - Nombre separado en nombres / apellido paterno / apellido materno.
 * - requiere_celular viene de la hoja "Celular" (columna "¿Requiere celular?").
 * - No se corrigen posibles errores de captura (ver GO-007).
 *
 * Es idempotente: identifica a cada empleado por empresa + número.
 */
class EmpleadosSeeder extends Seeder
{
    /**
     * [prefijo empresa, número, nombres, apellido paterno, apellido materno, puesto, estatus, requiere celular]
     *
     * @var list<array{0: string, 1: string, 2: string, 3: ?string, 4: ?string, 5: string, 6: string, 7: bool}>
     */
    private const EMPLEADOS = [
        ['7M', '001', 'Gumaro', 'Antonio', 'Doroteo', 'Líder de cuadrilla', 'activo', true],
        ['7M', '002', 'Miguel', 'Antonio', 'Doroteo', 'Instalador', 'activo', true],
        ['7M', '003', 'Jorge Luis', 'Antonio', 'Doroteo', 'Instalador', 'activo', true],
        ['7M', '004', 'Andrea Yunnuen', 'Hernandez', 'Pastrana', 'Coordinadora de procesos', 'activo', true],
        ['7M', '005', 'Perla', 'Alvarez', 'Chaparro', 'Atención a clientes', 'activo', true],
        ['7M', '006', 'Damaris Jocabeth', 'Villa', 'Garcia', 'Auxiliar de atención a clientes', 'activo', true],
        ['7M', '007', 'Daniela', 'Legorreta', 'Lopez', 'Gerente de recursos humanos', 'activo', true],
        ['7M', '008', 'Alexis', 'Baltazar', 'Antonio', 'Técnico planta externa', 'activo', true],
        ['7M', '009', 'Alejandro', 'Cruz', 'Martinez', 'Auxiliar técnico de planta externa', 'baja', false],
        ['GO', '001', 'Edgar', 'Gomez', 'Contreras', 'Encargado administrativo y de almacén', 'activo', true],
        ['GO', '002', 'Rodrigo', 'Fuentes', 'Solorzano', 'Especialista técnico en implementación y certificación de redes y fibra óptica', 'activo', true],
        ['GO', '003', 'Odilia', 'Sanchez', 'Martinez', 'Auxiliar de atención a clientes', 'activo', true],
        ['GO', '004', 'Cristobal', 'Rodriguez', 'Enriquez', 'Contador general', 'activo', true],
        ['GO', '005', 'Brayam', 'Teofilo', 'Jimenez', 'Auxiliar administrativo de redes', 'activo', true],
        ['GO', '006', 'Cesar', 'Lopez', 'Ramirez', 'Coordinador de cuadrillas', 'activo', true],
        ['GO', '007', 'Rogrigo', 'Moreno', 'Fidel', 'Auxiliar técnico', 'activo', false],
        ['GO', '008', 'Aldo', null, null, 'Auxiliar técnico', 'activo', false],
        ['GO', '009', 'Alma Yadira', null, null, 'Gerente general', 'activo', true],
    ];

    public function run(): void
    {
        $empresas = Empresa::pluck('id', 'prefijo');
        $puestos = Puesto::pluck('id', 'nombre');
        $estatus = EstatusEmpleado::pluck('id', 'clave');

        foreach (self::EMPLEADOS as [$prefijo, $numero, $nombres, $paterno, $materno, $puesto, $clave, $celular]) {
            $empresaId = $empresas[$prefijo] ?? throw new RuntimeException("Empresa no encontrada: {$prefijo}");
            $puestoId = $puestos[$puesto] ?? throw new RuntimeException("Puesto no encontrado: {$puesto}");
            $estatusId = $estatus[$clave] ?? throw new RuntimeException("Estatus no encontrado: {$clave}");

            // La clave se asigna aquí también porque DatabaseSeeder
            // desactiva los eventos de modelo (WithoutModelEvents).
            $empleado = Empleado::firstOrNew([
                'empresa_id' => $empresaId,
                'numero_empleado' => $numero,
            ]);

            $empleado->fill([
                'nombres' => $nombres,
                'apellido_paterno' => $paterno,
                'apellido_materno' => $materno,
                'puesto_id' => $puestoId,
                'estatus_empleado_id' => $estatusId,
                'requiere_celular' => $celular,
            ]);
            $empleado->clave = "{$prefijo}-{$numero}";
            $empleado->save();
        }
    }
}
