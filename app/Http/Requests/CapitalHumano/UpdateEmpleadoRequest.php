<?php

namespace App\Http\Requests\CapitalHumano;

use App\Models\Empleado;
use Illuminate\Validation\Validator;

/**
 * Edición de empleado. Usa las mismas reglas que el alta, ignorando
 * al propio registro en las validaciones de unicidad.
 */
class UpdateEmpleadoRequest extends EmpleadoRequest
{
    protected function empleadoId(): ?int
    {
        return $this->empleado()->id;
    }

    private function empleado(): Empleado
    {
        /** @var Empleado $empleado */
        $empleado = $this->route('empleado');

        return $empleado;
    }

    /**
     * Validaciones que dependen de datos ya guardados.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $empleado = $this->empleado();

                // La fecha de ingreso no puede quedar después de la fecha de baja.
                $ingreso = $this->input('fecha_ingreso');

                if ($ingreso && $empleado->fecha_baja && $ingreso > $empleado->fecha_baja->toDateString()) {
                    $validator->errors()->add(
                        'fecha_ingreso',
                        'La fecha de ingreso no puede ser posterior a la fecha de baja ('.$empleado->fecha_baja->format('d/m/Y').').',
                    );
                }

                // Evita ciclos: el jefe elegido no puede depender (directa o
                // indirectamente) de este empleado.
                $jefeId = $this->integer('jefe_inmediato_id') ?: null;
                $visitados = [];

                while ($jefeId !== null && ! in_array($jefeId, $visitados, true)) {
                    if ($jefeId === $empleado->id) {
                        $validator->errors()->add(
                            'jefe_inmediato_id',
                            'El jefe elegido depende de este empleado; se formaría un ciclo.',
                        );
                        break;
                    }

                    $visitados[] = $jefeId;
                    $jefeId = Empleado::whereKey($jefeId)->value('jefe_inmediato_id');
                }
            },
        ];
    }
}
