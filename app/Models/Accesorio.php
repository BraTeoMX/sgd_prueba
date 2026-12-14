<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $nombre
 * @property int $orden
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('accesorios')]
#[Fillable(['nombre', 'orden', 'activo'])]
class Accesorio extends Model
{
    protected function casts(): array
    {
        return [
            'orden' => 'integer',
            'activo' => 'boolean',
        ];
    }

    /** @return BelongsToMany<Asignacion, $this> */
    public function asignaciones(): BelongsToMany
    {
        return $this->belongsToMany(Asignacion::class, 'asignacion_accesorio')->withPivot('cantidad');
    }
}
