<?php

namespace App\Http\Requests\CapitalHumano;

/**
 * Alta de empleado. Las reglas están en EmpleadoRequest.
 */
class StoreEmpleadoRequest extends EmpleadoRequest
{
    protected function empleadoId(): ?int
    {
        return null;
    }
}
