<?php

namespace App\Http\Requests\ActivosTi;

use App\Models\Equipo;

/**
 * Edición de equipo. El tipo no se puede cambiar porque determina la
 * etiqueta (PC-001), que suele estar pegada físicamente en el equipo.
 */
class UpdateEquipoRequest extends EquipoRequest
{
    protected function equipoId(): ?int
    {
        return $this->equipo()->id;
    }

    protected function tipoEquipoId(): ?int
    {
        return $this->equipo()->tipo_equipo_id;
    }

    private function equipo(): Equipo
    {
        /** @var Equipo $equipo */
        $equipo = $this->route('equipo');

        return $equipo;
    }
}
