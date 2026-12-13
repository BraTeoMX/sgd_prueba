<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $equipo_id
 * @property int|null $estado_anterior_id
 * @property int $estado_nuevo_id
 * @property Carbon $fecha
 * @property string|null $notas
 * @property int|null $user_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('equipo_historial_estado')]
#[Fillable(['equipo_id', 'estado_anterior_id', 'estado_nuevo_id', 'fecha', 'notas', 'user_id'])]
class HistorialEstadoEquipo extends Model
{
    protected function casts(): array
    {
        return ['fecha' => 'date'];
    }

    /** @return BelongsTo<Equipo, $this> */
    public function equipo(): BelongsTo
    {
        return $this->belongsTo(Equipo::class);
    }

    /** @return BelongsTo<EstadoEquipo, $this> */
    public function estadoAnterior(): BelongsTo
    {
        return $this->belongsTo(EstadoEquipo::class, 'estado_anterior_id');
    }

    /** @return BelongsTo<EstadoEquipo, $this> */
    public function estadoNuevo(): BelongsTo
    {
        return $this->belongsTo(EstadoEquipo::class, 'estado_nuevo_id');
    }

    /** @return BelongsTo<User, $this> */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
