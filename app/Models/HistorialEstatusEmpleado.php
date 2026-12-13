<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $empleado_id
 * @property int|null $estatus_anterior_id
 * @property int $estatus_nuevo_id
 * @property Carbon $fecha
 * @property int|null $motivo_baja_id
 * @property string|null $notas
 * @property int|null $user_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('empleado_historial_estatus')]
#[Fillable(['empleado_id', 'estatus_anterior_id', 'estatus_nuevo_id', 'fecha', 'motivo_baja_id', 'notas', 'user_id'])]
class HistorialEstatusEmpleado extends Model
{
    protected function casts(): array
    {
        return ['fecha' => 'date'];
    }

    /** @return BelongsTo<Empleado, $this> */
    public function empleado(): BelongsTo
    {
        return $this->belongsTo(Empleado::class);
    }

    /** @return BelongsTo<EstatusEmpleado, $this> */
    public function estatusAnterior(): BelongsTo
    {
        return $this->belongsTo(EstatusEmpleado::class, 'estatus_anterior_id');
    }

    /** @return BelongsTo<EstatusEmpleado, $this> */
    public function estatusNuevo(): BelongsTo
    {
        return $this->belongsTo(EstatusEmpleado::class, 'estatus_nuevo_id');
    }

    /** @return BelongsTo<MotivoBaja, $this> */
    public function motivoBaja(): BelongsTo
    {
        return $this->belongsTo(MotivoBaja::class);
    }

    /** @return BelongsTo<User, $this> */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
