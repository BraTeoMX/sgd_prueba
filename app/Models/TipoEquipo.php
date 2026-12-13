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
 * @property string $prefijo
 * @property string $icono
 * @property bool $usa_imei
 * @property bool $usa_especificaciones
 * @property bool $usa_linea
 * @property int $orden
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('tipos_equipo')]
#[Fillable(['nombre', 'prefijo', 'icono', 'usa_imei', 'usa_especificaciones', 'usa_linea', 'orden', 'activo'])]
class TipoEquipo extends Model
{
    protected function casts(): array
    {
        return [
            'usa_imei' => 'boolean',
            'usa_especificaciones' => 'boolean',
            'usa_linea' => 'boolean',
            'orden' => 'integer',
            'activo' => 'boolean',
        ];
    }

    /** @return HasMany<Equipo, $this> */
    public function equipos(): HasMany
    {
        return $this->hasMany(Equipo::class);
    }
}
