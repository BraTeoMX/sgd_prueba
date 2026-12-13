<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $nombre
 * @property string|null $razon_social
 * @property string|null $rfc
 * @property string $prefijo
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('empresas')]
#[Fillable(['nombre', 'razon_social', 'rfc', 'prefijo', 'activo'])]
class Empresa extends Model
{
    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    /** @return HasMany<Empleado, $this> */
    public function empleados(): HasMany
    {
        return $this->hasMany(Empleado::class);
    }

    /**
     * Equipos de los que la empresa es propietaria.
     *
     * @return HasMany<Equipo, $this>
     */
    public function equipos(): HasMany
    {
        return $this->hasMany(Equipo::class);
    }
}
