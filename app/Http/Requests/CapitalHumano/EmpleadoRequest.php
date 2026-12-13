<?php

namespace App\Http\Requests\CapitalHumano;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

abstract class EmpleadoRequest extends FormRequest
{
    /**
     * Normaliza los datos antes de validar: espacios, mayúsculas en
     * RFC/CURP, número de empleado a 3 dígitos y teléfonos solo con dígitos.
     */
    protected function prepareForValidation(): void
    {
        $texto = fn (string $campo): ?string => filled($this->input($campo))
            ? Str::squish((string) $this->input($campo))
            : null;
        $digitos = fn (?string $valor): ?string => filled($valor)
            ? preg_replace('/\D+/', '', (string) $valor)
            : null;

        $numero = $texto('numero_empleado');
        $contacto = (array) $this->input('contacto_emergencia', []);

        $this->merge([
            'numero_empleado' => $numero !== null && ctype_digit($numero)
                ? str_pad($numero, 3, '0', STR_PAD_LEFT)
                : $numero,
            'nombres' => $texto('nombres'),
            'apellido_paterno' => $texto('apellido_paterno'),
            'apellido_materno' => $texto('apellido_materno'),
            'correo_corporativo' => $texto('correo_corporativo') ? Str::lower($texto('correo_corporativo')) : null,
            'correo_personal' => $texto('correo_personal') ? Str::lower($texto('correo_personal')) : null,
            'telefono' => $digitos($this->input('telefono')),
            'rfc' => $texto('rfc') ? Str::upper($texto('rfc')) : null,
            'curp' => $texto('curp') ? Str::upper($texto('curp')) : null,
            'nss' => $digitos($this->input('nss')),
            'requiere_celular' => $this->boolean('requiere_celular'),
            'contacto_emergencia' => [
                'nombre' => filled($contacto['nombre'] ?? null) ? Str::squish($contacto['nombre']) : null,
                'parentesco' => filled($contacto['parentesco'] ?? null) ? Str::squish($contacto['parentesco']) : null,
                'telefono' => $digitos($contacto['telefono'] ?? null),
            ],
        ]);
    }

    /**
     * Id del empleado que se edita (null en el alta). Sirve para que las
     * reglas de unicidad ignoren al propio registro.
     */
    abstract protected function empleadoId(): ?int;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $id = $this->empleadoId();

        return [
            'empresa_id' => ['required', 'integer', Rule::exists('empresas', 'id')->where('activo', true)],
            'numero_empleado' => [
                'required', 'regex:/^\d{3,6}$/',
                Rule::unique('empleados', 'numero_empleado')->where('empresa_id', $this->integer('empresa_id'))->ignore($id),
            ],
            'nombres' => ['required', 'string', 'max:100'],
            'apellido_paterno' => ['nullable', 'string', 'max:100'],
            'apellido_materno' => ['nullable', 'string', 'max:100'],
            'puesto_id' => ['required', 'integer', Rule::exists('puestos', 'id')->where('activo', true)],
            'jefe_inmediato_id' => ['nullable', 'integer', Rule::exists('empleados', 'id')->whereNull('deleted_at'), Rule::notIn(array_filter([$id]))],
            'fecha_ingreso' => ['nullable', 'date', 'before_or_equal:today'],
            'requiere_celular' => ['boolean'],

            'correo_corporativo' => ['nullable', 'email', 'max:255', Rule::unique('empleados', 'correo_corporativo')->ignore($id)],
            'correo_personal' => ['nullable', 'email', 'max:255'],
            'telefono' => ['nullable', 'digits:10'],

            'rfc' => ['nullable', 'regex:/^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/u', Rule::unique('empleados', 'rfc')->ignore($id)],
            'curp' => ['nullable', 'regex:/^[A-Z]{4}\d{6}[HMX][A-Z]{5}[A-Z0-9]\d$/', Rule::unique('empleados', 'curp')->ignore($id)],
            'nss' => ['nullable', 'digits:11', Rule::unique('empleados', 'nss')->ignore($id)],

            'contacto_emergencia.nombre' => ['nullable', 'required_with:contacto_emergencia.telefono', 'string', 'max:150'],
            'contacto_emergencia.parentesco' => ['nullable', 'string', 'max:50'],
            'contacto_emergencia.telefono' => ['nullable', 'required_with:contacto_emergencia.nombre', 'digits:10'],

            'notas' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'empresa_id' => 'empresa',
            'numero_empleado' => 'número de empleado',
            'nombres' => 'nombre(s)',
            'apellido_paterno' => 'apellido paterno',
            'apellido_materno' => 'apellido materno',
            'puesto_id' => 'puesto',
            'jefe_inmediato_id' => 'jefe inmediato',
            'fecha_ingreso' => 'fecha de ingreso',
            'requiere_celular' => 'requiere celular',
            'correo_corporativo' => 'correo corporativo',
            'correo_personal' => 'correo personal',
            'telefono' => 'teléfono',
            'rfc' => 'RFC',
            'curp' => 'CURP',
            'nss' => 'NSS',
            'contacto_emergencia.nombre' => 'nombre del contacto de emergencia',
            'contacto_emergencia.parentesco' => 'parentesco',
            'contacto_emergencia.telefono' => 'teléfono del contacto de emergencia',
            'notas' => 'notas',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'numero_empleado.regex' => 'El número de empleado debe tener solo dígitos (3 a 6).',
            'numero_empleado.unique' => 'Ese número de empleado ya existe en la empresa seleccionada.',
            'rfc.regex' => 'El RFC debe tener 13 caracteres con el formato de persona física (ej. GOCE800101AB1).',
            'curp.regex' => 'La CURP debe tener 18 caracteres con un formato válido.',
            'fecha_ingreso.before_or_equal' => 'La fecha de ingreso no puede ser posterior a hoy.',
            'jefe_inmediato_id.not_in' => 'Un empleado no puede ser su propio jefe inmediato.',
        ];
    }
}
