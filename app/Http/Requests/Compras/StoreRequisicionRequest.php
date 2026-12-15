<?php

namespace App\Http\Requests\Compras;

use App\Models\Requisicion;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRequisicionRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'plantilla' => ['required', Rule::in(Requisicion::PLANTILLAS)],
            'empresa_id' => ['nullable', 'integer', 'exists:empresas,id'],
            'razon_social' => ['required', 'string', 'max:160'],
            'rfc' => ['nullable', 'string', 'max:20'],
            'codigo_formato' => ['required', 'string', 'max:20'],
            'revision_formato' => ['required', 'string', 'max:5'],
            'fecha_emision' => ['required', 'string', 'max:12'],
            'fecha_revision' => ['required', 'string', 'max:12'],
            'nombre_documento' => ['required', 'string', 'max:120'],

            'elabora_empleado_id' => ['required', 'integer', 'exists:empleados,id'],
            'solicitante_empleado_id' => ['required', 'integer', 'exists:empleados,id'],
            'area_solicitante' => ['nullable', 'string', 'max:100'],

            'fecha' => ['required', 'date'],
            'fecha_requerida' => ['nullable', 'date', 'after_or_equal:fecha'],
            'prioridad' => ['required', Rule::in(Requisicion::PRIORIDADES)],
            'justificacion' => ['required', 'string', 'max:1000'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
            'mostrar_precios' => ['boolean'],

            'firmas' => ['required', 'array', 'min:1', 'max:6'],
            'firmas.*.rol' => ['required', 'string', 'max:40'],
            'firmas.*.nombre' => ['nullable', 'string', 'max:120'],
            'firmas.*.puesto' => ['nullable', 'string', 'max:120'],

            'partidas' => ['required', 'array', 'min:1', 'max:60'],
            'partidas.*.cantidad' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'partidas.*.unidad' => ['required', 'string', 'max:20'],
            'partidas.*.descripcion' => ['required', 'string', 'max:500'],
            'partidas.*.modelo_id' => ['nullable', 'integer', 'exists:modelos,id'],
            'partidas.*.equipo_reemplazo_id' => ['nullable', 'integer', 'exists:equipos,id'],
            'partidas.*.destino' => ['nullable', 'string', 'max:150'],
            'partidas.*.proveedor_id' => ['nullable', 'integer', 'exists:proveedores,id'],
            'partidas.*.proveedor_texto' => ['nullable', 'string', 'max:120'],
            'partidas.*.precio_unitario' => ['nullable', 'numeric', 'min:0', 'max:9999999999'],
            'partidas.*.enlace' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'partidas.required' => 'Agrega al menos una partida.',
            'partidas.*.descripcion.required' => 'Cada partida necesita una descripción.',
            'partidas.*.cantidad.gt' => 'La cantidad debe ser mayor a cero.',
            'justificacion.required' => 'Escribe la justificación de la compra.',
            'firmas.required' => 'Agrega al menos una firma.',
            'fecha_requerida.after_or_equal' => 'La fecha requerida no puede ser anterior a la fecha de la requisición.',
        ];
    }
}
