<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $empresa_id
 * @property string $numero_empleado
 * @property string $clave
 * @property string $nombres
 * @property string|null $apellido_paterno
 * @property string|null $apellido_materno
 * @property-read string $nombre_completo
 * @property int $puesto_id
 * @property int $estatus_empleado_id
 * @property int|null $jefe_inmediato_id
 * @property Carbon|null $fecha_ingreso
 * @property Carbon|null $fecha_baja
 * @property int|null $motivo_baja_id
 * @property bool $requiere_celular
 * @property string|null $correo_corporativo
 * @property string|null $correo_personal
 * @property string|null $telefono
 * @property string|null $rfc
 * @property string|null $curp
 * @property string|null $nss
 * @property string|null $notas
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
#[Table('empleados')]
#[RouteKey('clave')]
#[Fillable([
    'empresa_id', 'numero_empleado', 'nombres', 'apellido_paterno', 'apellido_materno',
    'puesto_id', 'estatus_empleado_id', 'jefe_inmediato_id',
    'fecha_ingreso', 'fecha_baja', 'motivo_baja_id', 'requiere_celular',
    'correo_corporativo', 'correo_personal', 'telefono',
    'rfc', 'curp', 'nss', 'notas',
])]
#[Hidden(['rfc', 'curp', 'nss'])]
class Empleado extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'fecha_ingreso' => 'date',
            'fecha_baja' => 'date',
            'requiere_celular' => 'boolean',
        ];
    }

    /**
     * Mantiene sincronizados numero_empleado (3 dígitos) y clave (7M-001)
     * cada vez que se crea el empleado o cambia su empresa o número.
     */
    protected static function booted(): void
    {
        static::saving(function (Empleado $empleado): void {
            $empleado->numero_empleado = str_pad(
                trim((string) $empleado->numero_empleado),
                3,
                '0',
                STR_PAD_LEFT,
            );

            if ($empleado->isDirty(['empresa_id', 'numero_empleado']) || blank($empleado->clave)) {
                $prefijo = Empresa::query()->whereKey($empleado->empresa_id)->value('prefijo');
                $empleado->clave = "{$prefijo}-{$empleado->numero_empleado}";
            }
        });
    }

    /** Nombre completo: "Nombres Apellido Paterno Apellido Materno". */
    protected function nombreCompleto(): Attribute
    {
        return Attribute::get(fn (): string => collect([
            $this->nombres,
            $this->apellido_paterno,
            $this->apellido_materno,
        ])->filter()->implode(' '));
    }

    /** Empleados cuyo estatus forma parte de la plantilla activa. */
    #[Scope]
    protected function activos(Builder $query): void
    {
        $query->whereHas('estatus', fn (Builder $q) => $q->where('cuenta_como_activo', true));
    }

    /** @return BelongsTo<Empresa, $this> */
    public function empresa(): BelongsTo
    {
        return $this->belongsTo(Empresa::class);
    }

    /** @return BelongsTo<Puesto, $this> */
    public function puesto(): BelongsTo
    {
        return $this->belongsTo(Puesto::class);
    }

    /** @return BelongsTo<EstatusEmpleado, $this> */
    public function estatus(): BelongsTo
    {
        return $this->belongsTo(EstatusEmpleado::class, 'estatus_empleado_id');
    }

    /** @return BelongsTo<MotivoBaja, $this> */
    public function motivoBaja(): BelongsTo
    {
        return $this->belongsTo(MotivoBaja::class);
    }

    /** @return BelongsTo<Empleado, $this> */
    public function jefeInmediato(): BelongsTo
    {
        return $this->belongsTo(Empleado::class, 'jefe_inmediato_id');
    }

    /** @return HasMany<Empleado, $this> */
    public function subordinados(): HasMany
    {
        return $this->hasMany(Empleado::class, 'jefe_inmediato_id');
    }

    /** @return HasMany<ContactoEmergencia, $this> */
    public function contactosEmergencia(): HasMany
    {
        return $this->hasMany(ContactoEmergencia::class);
    }

    /** Contacto de emergencia principal (el que se captura en el formulario). */
    public function contactoPrincipal(): ?ContactoEmergencia
    {
        return $this->contactosEmergencia()->orderByDesc('es_principal')->orderBy('id')->first();
    }

    /** @return HasMany<HistorialEstatusEmpleado, $this> */
    public function historialEstatus(): HasMany
    {
        return $this->hasMany(HistorialEstatusEmpleado::class)->latest('fecha')->latest('id');
    }

    /** @return HasMany<Asignacion, $this> */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class);
    }
}
