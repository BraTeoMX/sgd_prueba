<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Acceso de un colaborador a un sistema o a una unidad con cámara.
 * No guarda contraseñas: solo el usuario, la forma de acceso y dónde quedó
 * la contraseña (resguardo).
 *
 * @property int $id
 * @property int $empleado_id
 * @property int $sistema_acceso_id
 * @property string $forma_acceso
 * @property string|null $usuario
 * @property string|null $rol
 * @property string|null $resguardo_contrasena
 * @property int|null $equipo_id
 * @property string|null $referencia
 * @property string $estatus
 * @property Carbon $fecha_alta
 * @property Carbon|null $fecha_revocacion
 * @property string|null $motivo_revocacion
 * @property string|null $notas
 * @property int|null $otorgado_por
 * @property int|null $revocado_por
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('accesos')]
#[Fillable([
    'empleado_id', 'sistema_acceso_id', 'forma_acceso', 'usuario', 'rol', 'resguardo_contrasena',
    'equipo_id', 'referencia', 'estatus', 'fecha_alta', 'fecha_revocacion', 'motivo_revocacion',
    'notas', 'otorgado_por', 'revocado_por',
])]
class Acceso extends Model
{
    public const ACTIVO = 'activo';

    public const REVOCADO = 'revocado';

    public const FORMAS = ['usuario_contrasena', 'google', 'microsoft', 'app_movil', 'llave', 'otro'];

    public const RESGUARDOS = ['entregada_usuario', 'gestor', 'cambio_primer_inicio', 'no_aplica'];

    protected function casts(): array
    {
        return [
            'fecha_alta' => 'date',
            'fecha_revocacion' => 'date',
        ];
    }

    #[Scope]
    protected function activos(Builder $query): void
    {
        $query->where('estatus', self::ACTIVO);
    }

    /** @return BelongsTo<Empleado, $this> */
    public function empleado(): BelongsTo
    {
        return $this->belongsTo(Empleado::class)->withTrashed();
    }

    /** @return BelongsTo<SistemaAcceso, $this> */
    public function sistema(): BelongsTo
    {
        return $this->belongsTo(SistemaAcceso::class, 'sistema_acceso_id');
    }

    /** @return BelongsTo<Equipo, $this> */
    public function equipo(): BelongsTo
    {
        return $this->belongsTo(Equipo::class)->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function otorgadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'otorgado_por');
    }

    /** @return BelongsTo<User, $this> */
    public function revocadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revocado_por');
    }
}
