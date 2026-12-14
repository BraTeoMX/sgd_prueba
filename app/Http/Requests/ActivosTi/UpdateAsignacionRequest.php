<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Asignacion;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Edición de una asignación: fechas, responsiva, accesorios y observaciones.
 * El equipo y el empleado no se cambian; para eso se cierra y se crea otra.
 */
class UpdateAsignacionRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'fecha_entrega_por_confirmar' => $this->boolean('fecha_entrega_por_confirmar'),
            'accesorios' => array_values(array_filter((array) $this->input('accesorios', []), 'filled')),
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'fecha_entrega' => ['required', 'date', 'before_or_equal:today'],
            'fecha_entrega_por_confirmar' => ['boolean'],
            'fecha_firma_responsiva' => ['nullable', 'date', 'after_or_equal:fecha_entrega', 'before_or_equal:today'],
            'accesorios' => ['array'],
            'accesorios.*' => ['integer', 'distinct', Rule::exists('accesorios', 'id')],
            'observaciones' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                /** @var Asignacion $asignacion */
                $asignacion = $this->route('asignacion');
                $fecha = (string) $this->input('fecha_entrega');

                if ($asignacion->fecha_fin && $fecha > $asignacion->fecha_fin->toDateString()) {
                    $validator->errors()->add('fecha_entrega', 'La entrega no puede ser posterior al cierre ('.$asignacion->fecha_fin->format('d/m/Y').').');
                }

                $ingreso = $asignacion->empleado->fecha_ingreso;

                if ($ingreso && $fecha < $ingreso->toDateString()) {
                    $validator->errors()->add('fecha_entrega', 'La entrega no puede ser anterior al ingreso del empleado ('.$ingreso->format('d/m/Y').').');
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
            'fecha_entrega' => 'fecha de entrega',
            'fecha_firma_responsiva' => 'fecha de firma de la responsiva',
            'accesorios' => 'accesorios',
            'observaciones' => 'observaciones',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha_entrega.before_or_equal' => 'La fecha de entrega no puede ser posterior a hoy.',
            'fecha_firma_responsiva.after_or_equal' => 'La responsiva no puede firmarse antes de la entrega.',
        ];
    }
}
