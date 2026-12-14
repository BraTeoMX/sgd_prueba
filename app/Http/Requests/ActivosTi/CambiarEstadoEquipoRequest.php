<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Equipo;
use App\Models\EstadoEquipo;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Cambio de estado del equipo (reparación, dañado, baja, etc.).
 */
class CambiarEstadoEquipoRequest extends FormRequest
{
    public function estadoDestino(): ?EstadoEquipo
    {
        return once(fn () => EstadoEquipo::where('clave', $this->input('estado'))->first());
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $destino = $this->estadoDestino();
        // Baja y extravío requieren explicar el motivo.
        $requiereNotas = $destino !== null && ! $destino->cuenta_en_inventario;

        return [
            'estado' => ['required', 'string', Rule::exists('estados_equipo', 'clave')],
            'fecha' => ['required', 'date', 'before_or_equal:today'],
            'notas' => [Rule::requiredIf($requiereNotas), 'nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                /** @var Equipo $equipo */
                $equipo = $this->route('equipo');
                $destino = $this->estadoDestino();

                if ($destino && $destino->id === $equipo->estado_equipo_id) {
                    $validator->errors()->add('estado', "El equipo ya está en estado {$destino->nombre}.");
                }

                // El estado de un equipo asignado lo controla su asignación.
                $vigente = $equipo->asignacionVigente;

                if ($vigente) {
                    $validator->errors()->add(
                        'estado',
                        "{$equipo->etiqueta} está asignado ({$vigente->folio}). Cierra la asignación para cambiar su estado.",
                    );
                } elseif ($destino && $destino->clave === EstadoEquipo::EN_USO) {
                    $validator->errors()->add('estado', 'El estado «En uso» se asigna automáticamente al entregar el equipo desde Asignaciones.');
                }

                $fecha = $this->input('fecha');

                if ($fecha && $fecha < $equipo->fecha_registro->toDateString()) {
                    $validator->errors()->add(
                        'fecha',
                        'La fecha no puede ser anterior al registro del equipo ('.$equipo->fecha_registro->format('d/m/Y').').',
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
        return ['estado' => 'estado', 'fecha' => 'fecha', 'notas' => 'notas'];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha.before_or_equal' => 'La fecha no puede ser posterior a hoy.',
            'notas.required' => 'Describe el motivo (obligatorio para baja o extravío).',
        ];
    }
}
