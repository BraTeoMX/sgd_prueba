<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Acceso;
use App\Models\SistemaAcceso;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Alta y edición de un acceso. El sistema puede venir del catálogo
 * (sistema_acceso_id) o ser uno nuevo ("Otro…" → sistema_nuevo), que se
 * agrega al catálogo al guardar.
 */
class AccesoRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $esAlta = $this->route('acceso') === null;

        return [
            'empleado_id' => [$esAlta ? 'required' : 'prohibited', 'integer', 'exists:empleados,id'],
            'sistema_acceso_id' => ['nullable', 'required_without:sistema_nuevo', 'integer', 'exists:sistemas_acceso,id'],
            'sistema_nuevo' => ['nullable', 'required_without:sistema_acceso_id', 'string', 'max:80'],
            'sistema_nuevo_tipo' => ['nullable', Rule::in([SistemaAcceso::SISTEMA, SistemaAcceso::UNIDAD])],
            'forma_acceso' => ['required', Rule::in(Acceso::FORMAS)],
            'usuario' => ['nullable', 'string', 'max:120'],
            'rol' => ['nullable', 'string', 'max:60'],
            'resguardo_contrasena' => ['nullable', Rule::in(Acceso::RESGUARDOS)],
            'equipo_id' => ['nullable', 'integer', 'exists:equipos,id'],
            'referencia' => ['nullable', 'string', 'max:80'],
            'fecha_alta' => ['required', 'date', 'before_or_equal:today'],
            'notas' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'sistema_acceso_id.required_without' => 'Elige el acceso o escribe uno nuevo.',
            'sistema_nuevo.required_without' => 'Escribe el nombre del nuevo acceso.',
            'fecha_alta.before_or_equal' => 'La fecha de alta no puede ser futura.',
        ];
    }

    /** Tipo del acceso elegido (del catálogo o del nuevo). */
    public function tipoSistema(): string
    {
        if ($this->filled('sistema_acceso_id')) {
            return SistemaAcceso::query()->whereKey($this->integer('sistema_acceso_id'))->value('tipo') ?? SistemaAcceso::SISTEMA;
        }

        return $this->input('sistema_nuevo_tipo') ?: SistemaAcceso::SISTEMA;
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

                /** @var Acceso|null $actual */
                $actual = $this->route('acceso');
                $empleadoId = $actual?->empleado_id ?? $this->integer('empleado_id');
                $esUnidad = $this->tipoSistema() === SistemaAcceso::UNIDAD;

                if ($esUnidad && ! $this->filled('equipo_id')) {
                    $validator->errors()->add('equipo_id', 'Elige la cámara de la unidad.');

                    return;
                }

                // Sistema nuevo cuyo nombre ya existe: se usa el del catálogo.
                $sistemaId = $this->integer('sistema_acceso_id') ?: SistemaAcceso::query()
                    ->where('nombre', trim((string) $this->input('sistema_nuevo')))
                    ->value('id');

                if (! $sistemaId) {
                    return;
                }

                $duplicado = Acceso::query()
                    ->activos()
                    ->where('empleado_id', $empleadoId)
                    ->where('sistema_acceso_id', $sistemaId)
                    ->when($esUnidad, fn ($q) => $q->where('equipo_id', $this->integer('equipo_id')))
                    ->when($actual, fn ($q) => $q->whereKeyNot($actual->id))
                    ->exists();

                if ($duplicado) {
                    $validator->errors()->add(
                        $esUnidad ? 'equipo_id' : 'sistema_acceso_id',
                        $esUnidad ? 'El colaborador ya tiene acceso a esta unidad.' : 'El colaborador ya tiene este acceso activo. Edítalo en lugar de agregar otro.',
                    );
                }
            },
        ];
    }
}
