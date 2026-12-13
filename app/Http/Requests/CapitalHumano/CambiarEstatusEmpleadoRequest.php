<?php

namespace App\Http\Requests\CapitalHumano;

use App\Models\Empleado;
use App\Models\EstatusEmpleado;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Cambio de estatus: baja (requiere fecha y motivo) o reactivación.
 */
class CambiarEstatusEmpleadoRequest extends FormRequest
{
    public function estatusDestino(): ?EstatusEmpleado
    {
        return EstatusEmpleado::where('clave', $this->input('estatus'))->first();
    }

    public function esBaja(): bool
    {
        return $this->estatusDestino()?->cuenta_como_activo === false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $baja = $this->esBaja();

        return [
            'estatus' => ['required', 'string', Rule::exists('estatus_empleado', 'clave')],
            'fecha' => ['required', 'date', 'before_or_equal:today'],
            'motivo_baja_id' => [
                Rule::requiredIf($baja),
                'nullable',
                'integer',
                Rule::exists('motivos_baja', 'id')->where('activo', true),
            ],
            'notas' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                /** @var Empleado $empleado */
                $empleado = $this->route('empleado');
                $destino = $this->estatusDestino();

                if ($destino && $destino->id === $empleado->estatus_empleado_id) {
                    $validator->errors()->add('estatus', "El empleado ya tiene el estatus {$destino->nombre}.");
                }

                $fecha = $this->input('fecha');

                if ($this->esBaja() && $fecha && $empleado->fecha_ingreso && $fecha < $empleado->fecha_ingreso->toDateString()) {
                    $validator->errors()->add(
                        'fecha',
                        'La fecha de baja no puede ser anterior a la fecha de ingreso ('.$empleado->fecha_ingreso->format('d/m/Y').').',
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'estatus' => 'estatus',
            'fecha' => 'fecha',
            'motivo_baja_id' => 'motivo de baja',
            'notas' => 'notas',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha.before_or_equal' => 'La fecha no puede ser posterior a hoy.',
            'motivo_baja_id.required' => 'Selecciona el motivo de la baja.',
        ];
    }
}
