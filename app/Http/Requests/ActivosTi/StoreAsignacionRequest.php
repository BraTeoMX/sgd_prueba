<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Empleado;
use App\Models\Equipo;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Nueva asignación de un equipo disponible a un empleado activo.
 */
class StoreAsignacionRequest extends FormRequest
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
            'empleado_id' => ['required', 'integer', Rule::exists('empleados', 'id')->whereNull('deleted_at')],
            'equipo_id' => ['required', 'integer', Rule::exists('equipos', 'id')->whereNull('deleted_at')],
            'fecha_entrega' => ['required', 'date', 'before_or_equal:today'],
            'fecha_entrega_por_confirmar' => ['boolean'],
            'fecha_firma_responsiva' => ['nullable', 'date', 'after_or_equal:fecha_entrega', 'before_or_equal:today'],
            'accesorios' => ['array'],
            'accesorios.*' => ['integer', 'distinct', Rule::exists('accesorios', 'id')->where('activo', true)],
            'observaciones' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * Reglas que dependen del estado actual del empleado y del equipo.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $empleado = Empleado::with('estatus')->find($this->integer('empleado_id'));
                $equipo = Equipo::with(['estado', 'asignacionVigente'])->find($this->integer('equipo_id'));
                $fecha = (string) $this->input('fecha_entrega');

                if ($empleado && ! $empleado->estatus->cuenta_como_activo) {
                    $validator->errors()->add('empleado_id', "{$empleado->clave} está dado de baja; no se le puede asignar equipo.");
                }

                if ($equipo && $equipo->asignacionVigente) {
                    $validator->errors()->add('equipo_id', "{$equipo->etiqueta} ya está asignado ({$equipo->asignacionVigente->folio}).");
                } elseif ($equipo && ! $equipo->estado->permite_asignar) {
                    $validator->errors()->add('equipo_id', "{$equipo->etiqueta} está en estado «{$equipo->estado->nombre}» y no se puede asignar.");
                }

                if ($empleado?->fecha_ingreso && $fecha < $empleado->fecha_ingreso->toDateString()) {
                    $validator->errors()->add('fecha_entrega', 'La entrega no puede ser anterior al ingreso del empleado ('.$empleado->fecha_ingreso->format('d/m/Y').').');
                }

                if ($equipo?->fecha_compra && $fecha < $equipo->fecha_compra->toDateString()) {
                    $validator->errors()->add('fecha_entrega', 'La entrega no puede ser anterior a la compra del equipo ('.$equipo->fecha_compra->format('d/m/Y').').');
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
            'empleado_id' => 'colaborador',
            'equipo_id' => 'equipo',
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
