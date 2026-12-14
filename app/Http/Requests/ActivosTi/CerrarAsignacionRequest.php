<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Asignacion;
use App\Models\EstatusAsignacion;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Cierre de una asignación vigente: devolución, reemplazo, daño o extravío.
 */
class CerrarAsignacionRequest extends FormRequest
{
    public function estatusDestino(): ?EstatusAsignacion
    {
        return once(fn () => EstatusAsignacion::with('estadoEquipoResultante')->where('clave', $this->input('estatus'))->first());
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // En una devolución normal el motivo es opcional; en los demás casos se explica.
        $requiereMotivo = $this->input('estatus') !== EstatusAsignacion::DEVUELTA;

        return [
            'estatus' => ['required', 'string', Rule::exists('estatus_asignacion', 'clave')->where('es_vigente', false)],
            'fecha_fin' => ['required', 'date', 'before_or_equal:today'],
            'motivo_fin' => [Rule::requiredIf($requiereMotivo), 'nullable', 'string', 'max:255'],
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

                if ($asignacion->equipo_vigente_id === null) {
                    $validator->errors()->add('estatus', "La asignación {$asignacion->folio} ya está cerrada.");

                    return;
                }

                $fecha = (string) $this->input('fecha_fin');

                if ($fecha !== '' && $fecha < $asignacion->fecha_entrega->toDateString()) {
                    $validator->errors()->add('fecha_fin', 'La fecha de cierre no puede ser anterior a la entrega ('.$asignacion->fecha_entrega->format('d/m/Y').').');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['estatus' => 'estatus', 'fecha_fin' => 'fecha de cierre', 'motivo_fin' => 'motivo'];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'estatus.exists' => 'Selecciona cómo se cierra la asignación.',
            'fecha_fin.before_or_equal' => 'La fecha de cierre no puede ser posterior a hoy.',
            'motivo_fin.required' => 'Explica el motivo del reemplazo, daño o extravío.',
        ];
    }
}
