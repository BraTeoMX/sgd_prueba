<?php

namespace App\Http\Requests\ActivosTi;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

/**
 * Alta de equipo. Las reglas comunes están en EquipoRequest.
 */
class StoreEquipoRequest extends EquipoRequest
{
    protected function equipoId(): ?int
    {
        return null;
    }

    protected function tipoEquipoId(): ?int
    {
        return $this->integer('tipo_equipo_id') ?: null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'tipo_equipo_id' => ['required', 'integer', Rule::exists('tipos_equipo', 'id')->where('activo', true)],
            ...parent::rules(),
        ];
    }
}
