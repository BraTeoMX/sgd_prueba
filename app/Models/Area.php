<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $nombre
 * @property string|null $descripcion
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('areas')]
#[Fillable(['nombre', 'descripcion', 'activo'])]
class Area extends Model
{
    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    /** @return HasMany<Puesto, $this> */
    public function puestos(): HasMany
    {
        return $this->hasMany(Puesto::class);
    }

    /** @return HasManyThrough<Empleado, Puesto, $this> */
    public function empleados(): HasManyThrough
    {
        return $this->hasManyThrough(Empleado::class, Puesto::class);
    }
}
