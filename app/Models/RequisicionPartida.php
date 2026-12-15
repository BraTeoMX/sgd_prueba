<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Renglón de una requisición de compra.
 *
 * @property int $id
 * @property int $requisicion_id
 * @property int $orden
 * @property string $cantidad
 * @property string $unidad
 * @property string $descripcion
 * @property int|null $modelo_id
 * @property int|null $equipo_reemplazo_id
 * @property string|null $destino
 * @property int|null $proveedor_id
 * @property string|null $proveedor_texto
 * @property string|null $precio_unitario
 * @property string|null $enlace
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('requisicion_partidas')]
#[Fillable([
    'requisicion_id', 'orden', 'cantidad', 'unidad', 'descripcion', 'modelo_id', 'equipo_reemplazo_id',
    'destino', 'proveedor_id', 'proveedor_texto', 'precio_unitario', 'enlace',
])]
class RequisicionPartida extends Model
{
    protected function casts(): array
    {
        return [
            'orden' => 'integer',
            'cantidad' => 'decimal:2',
            'precio_unitario' => 'decimal:2',
        ];
    }

    /** @return BelongsTo<Requisicion, $this> */
    public function requisicion(): BelongsTo
    {
        return $this->belongsTo(Requisicion::class);
    }

    /** @return BelongsTo<Modelo, $this> */
    public function modelo(): BelongsTo
    {
        return $this->belongsTo(Modelo::class);
    }

    /** @return BelongsTo<Equipo, $this> */
    public function equipoReemplazo(): BelongsTo
    {
        return $this->belongsTo(Equipo::class, 'equipo_reemplazo_id')->withTrashed();
    }

    /** @return BelongsTo<Proveedor, $this> */
    public function proveedor(): BelongsTo
    {
        return $this->belongsTo(Proveedor::class);
    }
}
