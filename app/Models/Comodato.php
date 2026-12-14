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
 * @property string $plantilla
 * @property int $anio
 * @property int $consecutivo
 * @property string $folio
 * @property int|null $empresa_id
 * @property int $empleado_id
 * @property string $codigo_formato
 * @property string $revision_formato
 * @property Carbon $fecha
 * @property string $lugar
 * @property array<string, mixed> $datos
 * @property string $estatus
 * @property string|null $archivo_firmado
 * @property Carbon|null $fecha_firma
 * @property int|null $firmado_registrado_por
 * @property string|null $motivo_cancelacion
 * @property Carbon|null $cancelado_at
 * @property int|null $cancelado_por
 * @property int|null $generado_por
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('comodatos')]
#[RouteKey('folio')]
#[Fillable([
    'plantilla', 'empresa_id', 'empleado_id', 'codigo_formato', 'revision_formato',
    'fecha', 'lugar', 'datos', 'estatus', 'archivo_firmado', 'fecha_firma',
    'firmado_registrado_por', 'motivo_cancelacion', 'cancelado_at', 'cancelado_por', 'generado_por',
])]
class Comodato extends Model
{
    public const GENERADO = 'generado';

    public const FIRMADO = 'firmado';

    public const CANCELADO = 'cancelado';

    /** Plantillas válidas (ver resources/js/lib/plantillas-comodato.ts). */
    public const PLANTILLAS = ['7M', 'GO'];

    protected function casts(): array
    {
        return [
            'anio' => 'integer',
            'consecutivo' => 'integer',
            'fecha' => 'date',
            'fecha_firma' => 'date',
            'cancelado_at' => 'datetime',
            'datos' => 'array',
        ];
    }

    /**
     * Al crear asigna el consecutivo de la plantilla en el año de la fecha
     * y arma el folio CMD-7M-2026-0001. Debe llamarse dentro de una
     * transacción para que el bloqueo evite folios duplicados.
     */
    protected static function booted(): void
    {
        static::creating(function (Comodato $comodato): void {
            $comodato->anio = (int) $comodato->fecha->format('Y');

            if (blank($comodato->consecutivo)) {
                $comodato->consecutivo = (int) static::query()
                    ->where('plantilla', $comodato->plantilla)
                    ->where('anio', $comodato->anio)
                    ->lockForUpdate()
                    ->max('consecutivo') + 1;
            }

            $comodato->folio = static::formatearFolio($comodato->plantilla, $comodato->anio, $comodato->consecutivo);
        });
    }

    public static function formatearFolio(string $plantilla, int $anio, int $consecutivo): string
    {
        return "CMD-{$plantilla}-{$anio}-".str_pad((string) $consecutivo, 4, '0', STR_PAD_LEFT);
    }

    /** Comodatos que siguen vigentes (no cancelados). */
    #[Scope]
    protected function vigentes(Builder $query): void
    {
        $query->where('estatus', '!=', self::CANCELADO);
    }

    /** @return BelongsToMany<Asignacion, $this> */
    public function asignaciones(): BelongsToMany
    {
        return $this->belongsToMany(Asignacion::class, 'asignacion_comodato');
    }

    /** @return BelongsTo<Empleado, $this> */
    public function empleado(): BelongsTo
    {
        return $this->belongsTo(Empleado::class)->withTrashed();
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
    public function canceladoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelado_por');
    }
}
