<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $clave
 * @property string $nombre
 * @property string $color
 * @property bool $cuenta_como_activo
 * @property int $orden
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('estatus_empleado')]
#[Fillable(['clave', 'nombre', 'color', 'cuenta_como_activo', 'orden'])]
class EstatusEmpleado extends Model
{
    public const ACTIVO = 'activo';

    public const BAJA = 'baja';

    protected function casts(): array
    {
        return [
            'cuenta_como_activo' => 'boolean',
            'orden' => 'integer',
        ];
    }

    /** @return HasMany<Empleado, $this> */
    public function empleados(): HasMany
    {
        return $this->hasMany(Empleado::class);
    }
}
