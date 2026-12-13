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
 * @property bool $permite_asignar
 * @property bool $cuenta_en_inventario
 * @property int $orden
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('estados_equipo')]
#[Fillable(['clave', 'nombre', 'color', 'permite_asignar', 'cuenta_en_inventario', 'orden'])]
class EstadoEquipo extends Model
{
    public const DISPONIBLE = 'disponible';

    public const EN_USO = 'en_uso';

    public const EN_REPARACION = 'en_reparacion';

    public const DANADO = 'danado';

    public const EXTRAVIADO = 'extraviado';

    public const BAJA = 'baja';

    protected function casts(): array
    {
        return [
            'permite_asignar' => 'boolean',
            'cuenta_en_inventario' => 'boolean',
            'orden' => 'integer',
        ];
    }

    /** @return HasMany<Equipo, $this> */
    public function equipos(): HasMany
    {
        return $this->hasMany(Equipo::class);
    }
}
