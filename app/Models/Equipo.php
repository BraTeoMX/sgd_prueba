<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $tipo_equipo_id
 * @property int $consecutivo
 * @property string $etiqueta
 * @property int $modelo_id
 * @property string|null $numero_serie
 * @property int $empresa_id
 * @property int $estado_equipo_id
 * @property Carbon $fecha_registro
 * @property string|null $observaciones
 * @property string|null $imei_1
 * @property string|null $imei_2
 * @property string|null $numero_linea
 * @property int|null $compania_telefonica_id
 * @property string|null $procesador
 * @property int|null $ram_gb
 * @property int|null $almacenamiento_gb
 * @property string|null $tipo_almacenamiento
 * @property string|null $sistema_operativo
 * @property Carbon|null $fecha_compra
 * @property int|null $proveedor_id
 * @property string|null $numero_factura
 * @property string|null $costo
 * @property Carbon|null $garantia_hasta
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
#[Table('equipos')]
#[RouteKey('etiqueta')]
#[Fillable([
    'tipo_equipo_id', 'modelo_id', 'numero_serie', 'empresa_id', 'estado_equipo_id',
    'fecha_registro', 'observaciones',
    'imei_1', 'imei_2', 'numero_linea', 'compania_telefonica_id',
    'procesador', 'ram_gb', 'almacenamiento_gb', 'tipo_almacenamiento', 'sistema_operativo',
    'fecha_compra', 'proveedor_id', 'numero_factura', 'costo', 'garantia_hasta',
])]
class Equipo extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'consecutivo' => 'integer',
            'fecha_registro' => 'date',
            'fecha_compra' => 'date',
            'garantia_hasta' => 'date',
            'ram_gb' => 'integer',
            'almacenamiento_gb' => 'integer',
            'costo' => 'decimal:2',
        ];
    }

    /**
     * Al dar de alta asigna el siguiente consecutivo del tipo y arma la
     * etiqueta (PC-005). La etiqueta no cambia después del alta.
     */
    protected static function booted(): void
    {
        static::creating(function (Equipo $equipo): void {
            if (blank($equipo->consecutivo)) {
                $equipo->consecutivo = static::siguienteConsecutivo($equipo->tipo_equipo_id);
            }

            if (blank($equipo->etiqueta)) {
                $prefijo = TipoEquipo::query()->whereKey($equipo->tipo_equipo_id)->value('prefijo');
                $equipo->etiqueta = static::formatearEtiqueta($prefijo, $equipo->consecutivo);
            }
        });
    }

    /** Siguiente consecutivo del tipo (incluye eliminados para no reutilizar etiquetas). */
    public static function siguienteConsecutivo(int $tipoEquipoId): int
    {
        return (int) static::withTrashed()->where('tipo_equipo_id', $tipoEquipoId)->max('consecutivo') + 1;
    }

    public static function formatearEtiqueta(string $prefijo, int $consecutivo): string
    {
        return $prefijo.'-'.str_pad((string) $consecutivo, 3, '0', STR_PAD_LEFT);
    }

    /** Equipos que siguen físicamente en el inventario (excluye baja y extraviados). */
    #[Scope]
    protected function enInventario(Builder $query): void
    {
        $query->whereHas('estado', fn (Builder $q) => $q->where('cuenta_en_inventario', true));
    }

    /** @return BelongsTo<TipoEquipo, $this> */
    public function tipo(): BelongsTo
    {
        return $this->belongsTo(TipoEquipo::class, 'tipo_equipo_id');
    }

    /** @return BelongsTo<Modelo, $this> */
    public function modelo(): BelongsTo
    {
        return $this->belongsTo(Modelo::class);
    }

    /** @return BelongsTo<Empresa, $this> */
    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    /** @return BelongsTo<EstadoEquipo, $this> */
    public function estado(): BelongsTo
    {
        return $this->belongsTo(EstadoEquipo::class, 'estado_equipo_id');
    }

    /** @return BelongsTo<CompaniaTelefonica, $this> */
    public function companiaTelefonica(): BelongsTo
    {
        return $this->belongsTo(CompaniaTelefonica::class);
    }

    /** @return BelongsTo<Proveedor, $this> */
    public function proveedor(): BelongsTo
    {
        return $this->belongsTo(Proveedor::class);
    }

    /** @return HasMany<HistorialEstadoEquipo, $this> */
    public function historialEstado(): HasMany
    {
        return $this->hasMany(HistorialEstadoEquipo::class)->latest('fecha')->latest('id');
    }

    /** @return HasMany<Asignacion, $this> */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class);
    }

    /**
     * Asignación vigente (como máximo una, garantizado por la base de datos).
     *
     * @return HasOne<Asignacion, $this>
     */
    public function asignacionVigente(): HasOne
    {
        return $this->hasOne(Asignacion::class, 'equipo_vigente_id');
    }
}
