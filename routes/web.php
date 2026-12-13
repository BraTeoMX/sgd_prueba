<?php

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
        Route::inertia('equipos', 'activos-ti/equipos')->name('equipos');
        Route::inertia('asignaciones', 'activos-ti/asignaciones')->name('asignaciones');
    });

    // Compras
    Route::prefix('compras')->name('compras.')->group(function () {
        Route::inertia('requisiciones', 'compras/requisiciones')->name('requisiciones');
    });
});

require __DIR__.'/settings.php';
