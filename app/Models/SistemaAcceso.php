<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Catálogo de accesos (correo, OZmap / OZmob, WispHub, unidades con cámara...).
 *
 * @property int $id
 * @property string $nombre
 * @property string $tipo
 * @property int $orden
 * @property bool $activo
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('sistemas_acceso')]
#[Fillable(['nombre', 'tipo', 'orden', 'activo'])]
class SistemaAcceso extends Model
{
    /** Plataforma con usuario (correo, OZmap, WispHub...). */
    public const SISTEMA = 'sistema';

    /** Unidad (vehículo) con cámara y chip. */
    public const UNIDAD = 'unidad';

    protected function casts(): array
    {
        return [
            'orden' => 'integer',
            'activo' => 'boolean',
        ];
    }

    /** @return HasMany<Acceso, $this> */
    public function accesos(): HasMany
    {
        return $this->hasMany(Acceso::class);
    }
}
