<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $clave
 * @property string $nombre
 * @property string $color
 * @property bool $es_vigente
 * @property int|null $estado_equipo_resultante_id
 * @property int $orden
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('estatus_asignacion')]
#[Fillable(['clave', 'nombre', 'color', 'es_vigente', 'estado_equipo_resultante_id', 'orden'])]
class EstatusAsignacion extends Model
{
    public const ACTIVA = 'activa';

    public const REEMPLAZADA = 'reemplazada';

    public const DEVUELTA = 'devuelta';

    public const DANADA = 'danada';

    public const EXTRAVIADA = 'extraviada';

    protected function casts(): array
    {
        return [
            'es_vigente' => 'boolean',
            'orden' => 'integer',
        ];
    }

    /** @return BelongsTo<EstadoEquipo, $this> */
    public function estadoEquipoResultante(): BelongsTo
    {
        return $this->belongsTo(EstadoEquipo::class, 'estado_equipo_resultante_id');
    }

    /** @return HasMany<Asignacion, $this> */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class);
    }
}
