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
 * @property string $nombre
 * @property string|null $parentesco
 * @property string $telefono
 * @property bool $es_principal
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('empleado_contactos_emergencia')]
#[Fillable(['empleado_id', 'nombre', 'parentesco', 'telefono', 'es_principal'])]
class ContactoEmergencia extends Model
{
    protected function casts(): array
    {
        return ['es_principal' => 'boolean'];
    }

    /** @return BelongsTo<Empleado, $this> */
    public function empleado(): BelongsTo
    {
        return $this->belongsTo(Empleado::class);
    }
}
