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
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('marcas')]
#[Fillable(['nombre', 'activo'])]
class Marca extends Model
{
    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    /** @return HasMany<Modelo, $this> */
    public function modelos(): HasMany
    {
        return $this->hasMany(Modelo::class);
    }
}
