<?php

use App\Http\Controllers\ActivosTi\AsignacionController;
use App\Http\Controllers\ActivosTi\ComodatoController;
use App\Http\Controllers\ActivosTi\RecursoController;
use App\Http\Controllers\ActivosTi\EquipoController;
use App\Http\Controllers\Compras\RequisicionController;
use App\Http\Controllers\CapitalHumano\EmpleadoController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    /*
    |--------------------------------------------------------------------------
    | SGD · Vistas maquetadas (datos de demostración)
    |--------------------------------------------------------------------------
    | Cuando se definan las tablas, cada Route::inertia se reemplazará por un
    | controlador que envíe los datos reales como props.
    */

    // Capital humano
    Route::prefix('capital-humano')->name('capital-humano.')->group(function () {
        Route::get('empleados', [EmpleadoController::class, 'index'])->name('empleados.index');
        Route::post('empleados', [EmpleadoController::class, 'store'])->name('empleados.store');
        Route::get('empleados/{empleado}', [EmpleadoController::class, 'show'])->name('empleados.show');
        Route::put('empleados/{empleado}', [EmpleadoController::class, 'update'])->name('empleados.update');
        Route::patch('empleados/{empleado}/estatus', [EmpleadoController::class, 'cambiarEstatus'])->name('empleados.estatus');
    });

    // Activos de TI
    Route::prefix('activos-ti')->name('activos-ti.')->group(function () {
        Route::get('equipos', [EquipoController::class, 'index'])->name('equipos.index');
        Route::post('equipos', [EquipoController::class, 'store'])->name('equipos.store');
        Route::get('equipos/{equipo}', [EquipoController::class, 'show'])->name('equipos.show');
        Route::put('equipos/{equipo}', [EquipoController::class, 'update'])->name('equipos.update');
        Route::patch('equipos/{equipo}/estado', [EquipoController::class, 'cambiarEstado'])->name('equipos.estado');
        Route::get('asignaciones', [AsignacionController::class, 'index'])->name('asignaciones.index');
        Route::post('asignaciones', [AsignacionController::class, 'store'])->name('asignaciones.store');
        Route::get('asignaciones/{asignacion}', [AsignacionController::class, 'show'])->name('asignaciones.show');
        Route::put('asignaciones/{asignacion}', [AsignacionController::class, 'update'])->name('asignaciones.update');
        Route::patch('asignaciones/{asignacion}/cerrar', [AsignacionController::class, 'cerrar'])->name('asignaciones.cerrar');
        Route::get('comodatos', [ComodatoController::class, 'index'])->name('comodatos.index');
        Route::post('comodatos', [ComodatoController::class, 'store'])->name('comodatos.store');
        Route::post('comodatos/{comodato}/firmado', [ComodatoController::class, 'firmado'])->name('comodatos.firmado');
        Route::get('comodatos/{comodato}/archivo', [ComodatoController::class, 'archivo'])->name('comodatos.archivo');
        Route::patch('comodatos/{comodato}/cancelar', [ComodatoController::class, 'cancelar'])->name('comodatos.cancelar');

        Route::get('recursos', [RecursoController::class, 'index'])->name('recursos.index');
        Route::post('accesos', [RecursoController::class, 'store'])->name('accesos.store');
        Route::put('accesos/{acceso}', [RecursoController::class, 'update'])->name('accesos.update');
        Route::patch('accesos/{acceso}/revocar', [RecursoController::class, 'revocar'])->name('accesos.revocar');
    });

    // Compras
    Route::prefix('compras')->name('compras.')->group(function () {
        Route::get('requisiciones', [RequisicionController::class, 'index'])->name('requisiciones');
        Route::post('requisiciones', [RequisicionController::class, 'store'])->name('requisiciones.store');
        Route::post('requisiciones/{requisicion}/firmado', [RequisicionController::class, 'firmado'])->name('requisiciones.firmado');
        Route::get('requisiciones/{requisicion}/archivo', [RequisicionController::class, 'archivo'])->name('requisiciones.archivo');
        Route::patch('requisiciones/{requisicion}/estatus', [RequisicionController::class, 'estatus'])->name('requisiciones.estatus');
    });
});

require __DIR__.'/settings.php';
