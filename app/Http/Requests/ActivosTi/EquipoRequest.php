<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\TipoEquipo;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Reglas comunes para alta y edición de equipos.
 */
abstract class EquipoRequest extends FormRequest
{
    /** Id del equipo que se edita (null en el alta). */
    abstract protected function equipoId(): ?int;

    /** Tipo de equipo que aplica (en edición es el tipo actual, no cambia). */
    abstract protected function tipoEquipoId(): ?int;

    protected function tipo(): ?TipoEquipo
    {
        return once(fn () => TipoEquipo::find($this->tipoEquipoId()));
    }

    /**
     * Normaliza antes de validar y descarta los campos que no aplican al
     * tipo de equipo (p. ej. IMEI en una laptop).
     */
    protected function prepareForValidation(): void
    {
        $texto = fn (string $campo): ?string => filled($this->input($campo))
            ? Str::squish((string) $this->input($campo))
            : null;
        $digitos = fn (string $campo): ?string => filled($this->input($campo))
            ? preg_replace('/\D+/', '', (string) $this->input($campo))
            : null;

        $datos = [];

        foreach ([
            'marca_nueva', 'modelo_nuevo', 'numero_parte', 'numero_serie', 'observaciones',
            'procesador', 'sistema_operativo', 'proveedor_nuevo', 'numero_factura',
        ] as $campo) {
            $datos[$campo] = $texto($campo);
        }

        foreach (['imei_1', 'imei_2', 'numero_linea'] as $campo) {
            $datos[$campo] = $digitos($campo);
        }

        $datos['costo'] = filled($this->input('costo'))
            ? str_replace([',', '$', ' '], '', (string) $this->input('costo'))
            : null;

        $tipo = $this->tipo();

        if ($tipo && ! $tipo->usa_imei) {
            $datos['imei_1'] = $datos['imei_2'] = null;
        }

        if ($tipo && ! $tipo->usa_linea) {
            $datos['numero_linea'] = null;
            $datos['compania_telefonica_id'] = null;
        }

        if ($tipo && ! $tipo->usa_especificaciones) {
            $datos['procesador'] = $datos['sistema_operativo'] = null;
            $datos['ram_gb'] = $datos['almacenamiento_gb'] = $datos['tipo_almacenamiento'] = null;
        }

        $this->merge($datos);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $id = $this->equipoId();

        return [
            'empresa_id' => ['required', 'integer', Rule::exists('empresas', 'id')->where('activo', true)],
            'fecha_registro' => ['required', 'date', 'before_or_equal:today'],

            'marca_id' => ['nullable', 'required_without:marca_nueva', 'integer', Rule::exists('marcas', 'id')],
            'marca_nueva' => ['nullable', 'string', 'max:60'],
            'modelo_id' => [
                'nullable', 'required_without:modelo_nuevo', 'integer',
                Rule::exists('modelos', 'id')->where('marca_id', $this->integer('marca_id')),
            ],
            'modelo_nuevo' => ['nullable', 'required_with:marca_nueva', 'string', 'max:80'],
            'numero_parte' => ['nullable', 'string', 'max:60'],

            'numero_serie' => ['nullable', 'string', 'max:100', Rule::unique('equipos', 'numero_serie')->ignore($id)],
            'imei_1' => ['nullable', 'digits:15', $this->imeiValido(), Rule::unique('equipos', 'imei_1')->ignore($id), Rule::unique('equipos', 'imei_2')->ignore($id)],
            'imei_2' => ['nullable', 'digits:15', 'different:imei_1', $this->imeiValido(), Rule::unique('equipos', 'imei_2')->ignore($id), Rule::unique('equipos', 'imei_1')->ignore($id)],
            'numero_linea' => ['nullable', 'digits:10', Rule::unique('equipos', 'numero_linea')->ignore($id)],
            'compania_telefonica_id' => ['nullable', 'integer', Rule::exists('companias_telefonicas', 'id')->where('activo', true)],

            'procesador' => ['nullable', 'string', 'max:100'],
            'ram_gb' => ['nullable', 'integer', 'min:1', 'max:1024'],
            'almacenamiento_gb' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'tipo_almacenamiento' => ['nullable', Rule::in(['SSD', 'HDD', 'eMMC'])],
            'sistema_operativo' => ['nullable', 'string', 'max:60'],

            'fecha_compra' => ['nullable', 'date', 'before_or_equal:today'],
            'proveedor_id' => ['nullable', 'integer', Rule::exists('proveedores', 'id')],
            'proveedor_nuevo' => ['nullable', 'string', 'max:120'],
            'numero_factura' => ['nullable', 'string', 'max:50'],
            'costo' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'garantia_hasta' => ['nullable', 'date', 'after_or_equal:fecha_compra'],

            'observaciones' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /** Verifica el dígito de control del IMEI (algoritmo de Luhn). */
    private function imeiValido(): Closure
    {
        return function (string $atributo, mixed $valor, Closure $falla): void {
            if (! is_string($valor) || ! ctype_digit($valor) || strlen($valor) !== 15) {
                return;
            }

            $suma = 0;

            foreach (str_split(strrev($valor)) as $i => $digito) {
                $n = (int) $digito * ($i % 2 === 1 ? 2 : 1);
                $suma += $n > 9 ? $n - 9 : $n;
            }

            if ($suma % 10 !== 0) {
                $falla('El :attribute no es válido; revisa que esté bien capturado.');
            }
        };
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'tipo_equipo_id' => 'tipo de equipo',
            'empresa_id' => 'empresa propietaria',
            'fecha_registro' => 'fecha de registro',
            'marca_id' => 'marca',
            'marca_nueva' => 'marca',
            'modelo_id' => 'modelo',
            'modelo_nuevo' => 'modelo',
            'numero_parte' => 'número de parte',
            'numero_serie' => 'número de serie',
            'imei_1' => 'IMEI 1',
            'imei_2' => 'IMEI 2',
            'numero_linea' => 'número de línea',
            'compania_telefonica_id' => 'compañía telefónica',
            'procesador' => 'procesador',
            'ram_gb' => 'memoria RAM',
            'almacenamiento_gb' => 'almacenamiento',
            'tipo_almacenamiento' => 'tipo de almacenamiento',
            'sistema_operativo' => 'sistema operativo',
            'fecha_compra' => 'fecha de compra',
            'proveedor_id' => 'proveedor',
            'proveedor_nuevo' => 'proveedor',
            'numero_factura' => 'número de factura',
            'costo' => 'costo',
            'garantia_hasta' => 'fin de garantía',
            'observaciones' => 'observaciones',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'marca_id.required_without' => 'Selecciona la marca o escribe una nueva.',
            'modelo_id.required_without' => 'Selecciona el modelo o escribe uno nuevo.',
            'modelo_id.exists' => 'El modelo no pertenece a la marca seleccionada.',
            'modelo_nuevo.required_with' => 'Para una marca nueva escribe también el modelo.',
            'numero_serie.unique' => 'Ya existe un equipo con ese número de serie.',
            'imei_1.unique' => 'Ese IMEI ya está registrado en otro equipo.',
            'imei_2.unique' => 'Ese IMEI ya está registrado en otro equipo.',
            'imei_2.different' => 'El IMEI 2 debe ser distinto del IMEI 1.',
            'numero_linea.unique' => 'Esa línea ya está registrada en otro equipo.',
            'garantia_hasta.after_or_equal' => 'El fin de garantía no puede ser anterior a la fecha de compra.',
        ];
    }
}
