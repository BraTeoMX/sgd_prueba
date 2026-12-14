<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Asignacion;
use App\Models\Comodato;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Generación de un comodato: asignaciones vigentes de un mismo colaborador
 * que todavía no tienen un comodato vigente.
 */
class StoreComodatoRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'plantilla' => ['required', Rule::in(Comodato::PLANTILLAS)],
            'empresa_id' => ['nullable', 'integer', 'exists:empresas,id'],
            'asignaciones' => ['required', 'array', 'min:1', 'max:5'],
            'asignaciones.*' => ['integer', 'distinct', 'exists:asignaciones,id'],
            'lugar' => ['required', 'string', 'max:120'],
            'fecha' => ['required', 'date'],
            'estado_fisico' => ['nullable', 'string', 'max:255'],
            'entrega_nombre' => ['required', 'string', 'max:120'],
            'entrega_cargo' => ['nullable', 'string', 'max:120'],
            'gerente_nombre' => ['nullable', 'string', 'max:120'],
            'razon_social' => ['required', 'string', 'max:160'],
            'rfc' => ['nullable', 'string', 'max:20'],
            'codigo_formato' => ['required', 'string', 'max:20'],
            'revision_formato' => ['required', 'string', 'max:5'],
            'fecha_emision' => ['required', 'string', 'max:12'],
            'fecha_revision' => ['required', 'string', 'max:12'],
            'nombre_documento' => ['required', 'string', 'max:120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'asignaciones.required' => 'Elige al menos una asignación.',
            'asignaciones.max' => 'Un comodato admite hasta 5 equipos.',
            'lugar.required' => 'Indica el lugar.',
            'entrega_nombre.required' => 'Indica quién entrega el equipo.',
        ];
    }

    /** Asignaciones elegidas, con lo necesario para validarlas. */
    public function asignacionesElegidas(): Collection
    {
        return once(fn () => Asignacion::query()
            ->with('estatus:id,es_vigente')
            ->whereIn('id', (array) $this->input('asignaciones', []))
            ->get());
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $asignaciones = $this->asignacionesElegidas();

                if ($asignaciones->contains(fn (Asignacion $a) => ! $a->estatus->es_vigente)) {
                    $validator->errors()->add('asignaciones', 'Solo se pueden incluir asignaciones vigentes.');
                }

                if ($asignaciones->pluck('empleado_id')->unique()->count() > 1) {
                    $validator->errors()->add('asignaciones', 'Todas las asignaciones deben ser del mismo colaborador.');
                }

                $existente = Comodato::query()
                    ->vigentes()
                    ->whereHas('asignaciones', fn ($q) => $q->whereIn('asignaciones.id', $asignaciones->pluck('id')))
                    ->value('folio');

                if ($existente) {
                    $validator->errors()->add(
                        'asignaciones',
                        "Ya existe el comodato {$existente} para este equipo. Reimprímelo desde el historial o cancélalo para generar uno nuevo.",
                    );
                }
            },
        ];
    }
}
