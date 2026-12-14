<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $consecutivo
 * @property string $folio
 * @property int $equipo_id
 * @property int $empleado_id
 * @property int $empresa_uso_id
 * @property int $estatus_asignacion_id
 * @property int|null $equipo_vigente_id
 * @property Carbon $fecha_entrega
 * @property bool $fecha_entrega_por_confirmar
 * @property Carbon|null $fecha_firma_responsiva
 * @property Carbon|null $fecha_fin
 * @property string|null $motivo_fin
 * @property string|null $observaciones
 * @property int|null $registrado_por
 * @property int|null $cerrado_por
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('asignaciones')]
#[RouteKey('folio')]
#[Fillable([
    'equipo_id', 'empleado_id', 'empresa_uso_id', 'estatus_asignacion_id',
    'fecha_entrega', 'fecha_entrega_por_confirmar', 'fecha_firma_responsiva',
    'fecha_fin', 'motivo_fin', 'observaciones', 'registrado_por', 'cerrado_por',
])]
class Asignacion extends Model
{
    protected function casts(): array
    {
        return [
            'consecutivo' => 'integer',
            'fecha_entrega' => 'date',
            'fecha_entrega_por_confirmar' => 'boolean',
            'fecha_firma_responsiva' => 'date',
            'fecha_fin' => 'date',
        ];
    }

    /**
     * - Al crear: asigna consecutivo y folio (ASIG-014).
     * - Al guardar: equipo_vigente_id refleja si la asignación está vigente,
     *   para que el índice único impida dos asignaciones vigentes del equipo.
     */
    protected static function booted(): void
    {
        static::creating(function (Asignacion $asignacion): void {
            if (blank($asignacion->consecutivo)) {
                $asignacion->consecutivo = (int) static::max('consecutivo') + 1;
            }

            if (blank($asignacion->folio)) {
                $asignacion->folio = static::formatearFolio($asignacion->consecutivo);
            }
        });

        static::saving(function (Asignacion $asignacion): void {
            $vigente = (bool) EstatusAsignacion::query()
                ->whereKey($asignacion->estatus_asignacion_id)
                ->value('es_vigente');

            $asignacion->equipo_vigente_id = $vigente ? $asignacion->equipo_id : null;
        });
    }

    public static function formatearFolio(int $consecutivo): string
    {
        return 'ASIG-'.str_pad((string) $consecutivo, 3, '0', STR_PAD_LEFT);
    }

    /** Uso cruzado: el equipo es de una empresa distinta a la que lo usa. */
    public function esUsoCruzado(): bool
    {
        return $this->equipo->empresa_id !== $this->empresa_uso_id;
    }

    #[Scope]
    protected function vigentes(Builder $query): void
    {
        $query->whereNotNull('equipo_vigente_id');
    }

    /** @return BelongsTo<Equipo, $this> */
    public function equipo(): BelongsTo
    {
        return $this->belongsTo(Equipo::class)->withTrashed();
    }

    /** @return BelongsTo<Empleado, $this> */
    public function empleado(): BelongsTo
    {
        return $this->belongsTo(Empleado::class)->withTrashed();
    }

    /** @return BelongsTo<Empresa, $this> */
    public function empresaUso(): BelongsTo
    {
        return $this->belongsTo(Empresa::class, 'empresa_uso_id');
    }

    /** @return BelongsTo<EstatusAsignacion, $this> */
    public function estatus(): BelongsTo
    {
        return $this->belongsTo(EstatusAsignacion::class, 'estatus_asignacion_id');
    }

    /** @return BelongsToMany<Accesorio, $this> */
    public function accesorios(): BelongsToMany
    {
        return $this->belongsToMany(Accesorio::class, 'asignacion_accesorio')->withPivot('cantidad');
    }

    /** @return BelongsToMany<Comodato, $this> */
    public function comodatos(): BelongsToMany
    {
        return $this->belongsToMany(Comodato::class, 'asignacion_comodato');
    }

    /** @return BelongsTo<User, $this> */
    public function registradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrado_por');
    }

    /** @return BelongsTo<User, $this> */
    public function cerradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cerrado_por');
    }
}
