<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Requisición de compra (formato 7M-FOAL-01 / Go-FOAL-01).
 *
 * @property int $id
 * @property string $plantilla
 * @property int $anio
 * @property int $consecutivo
 * @property string $folio
 * @property int|null $empresa_id
 * @property string $codigo_formato
 * @property string $revision_formato
 * @property int $elabora_empleado_id
 * @property int $solicitante_empleado_id
 * @property string|null $area_solicitante
 * @property Carbon $fecha
 * @property Carbon|null $fecha_requerida
 * @property string $prioridad
 * @property string $justificacion
 * @property string|null $observaciones
 * @property bool $mostrar_precios
 * @property array<string, mixed> $datos
 * @property string $estatus
 * @property string|null $archivo_firmado
 * @property Carbon|null $fecha_autorizacion
 * @property Carbon|null $fecha_surtida
 * @property string|null $motivo
 * @property int|null $generado_por
 * @property int|null $actualizado_por
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('requisiciones')]
#[RouteKey('folio')]
#[Fillable([
    'plantilla', 'empresa_id', 'codigo_formato', 'revision_formato', 'elabora_empleado_id',
    'solicitante_empleado_id', 'area_solicitante', 'fecha', 'fecha_requerida', 'prioridad',
    'justificacion', 'observaciones', 'mostrar_precios', 'datos', 'estatus', 'archivo_firmado',
    'fecha_autorizacion', 'fecha_surtida', 'motivo', 'generado_por', 'actualizado_por',
])]
class Requisicion extends Model
{
    public const EN_AUTORIZACION = 'en_autorizacion';

    public const AUTORIZADA = 'autorizada';

    public const SURTIDA = 'surtida';

    public const RECHAZADA = 'rechazada';

    public const CANCELADA = 'cancelada';

    public const PLANTILLAS = ['7M', 'GO'];

    public const PRIORIDADES = ['baja', 'normal', 'alta', 'urgente'];

    protected function casts(): array
    {
        return [
            'anio' => 'integer',
            'consecutivo' => 'integer',
            'fecha' => 'date',
            'fecha_requerida' => 'date',
            'fecha_autorizacion' => 'date',
            'fecha_surtida' => 'date',
            'mostrar_precios' => 'boolean',
            'datos' => 'array',
        ];
    }

    /**
     * Folio REQ-7M-2026-0001: consecutivo por empresa y año. Debe crearse
     * dentro de una transacción para que el bloqueo evite duplicados.
     */
    protected static function booted(): void
    {
        static::creating(function (Requisicion $r): void {
            $r->anio = (int) $r->fecha->format('Y');
            $r->consecutivo = (int) static::query()
                ->where('plantilla', $r->plantilla)
                ->where('anio', $r->anio)
                ->lockForUpdate()
                ->max('consecutivo') + 1;
            $r->folio = "REQ-{$r->plantilla}-{$r->anio}-".str_pad((string) $r->consecutivo, 4, '0', STR_PAD_LEFT);
        });
    }

    /** ¿Sigue abierta (se puede autorizar, rechazar, surtir o cancelar)? */
    public function abierta(): bool
    {
        return in_array($this->estatus, [self::EN_AUTORIZACION, self::AUTORIZADA], true);
    }

    /** @return HasMany<RequisicionPartida, $this> */
    public function partidas(): HasMany
    {
        return $this->hasMany(RequisicionPartida::class)->orderBy('orden');
    }

    /** @return BelongsTo<Empleado, $this> */
    public function elabora(): BelongsTo
    {
        return $this->belongsTo(Empleado::class, 'elabora_empleado_id')->withTrashed();
    }

    /** @return BelongsTo<Empleado, $this> */
    public function solicitante(): BelongsTo
    {
        return $this->belongsTo(Empleado::class, 'solicitante_empleado_id')->withTrashed();
    }

    /** @return BelongsTo<Empresa, $this> */
    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    /** @return BelongsTo<User, $this> */
    public function generadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'generado_por');
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizado_por');
    }
}
