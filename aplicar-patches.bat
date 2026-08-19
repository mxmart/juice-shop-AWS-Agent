@echo off
setlocal EnableDelayedExpansion

echo ==========================================
echo       VERIFICACION Y APLICACION
echo              DE PATCHES
echo ==========================================
echo.

set "PATCH_DIR=%~dp0patches"

if not exist "%PATCH_DIR%" (
    echo ERROR: No existe la carpeta:
    echo %PATCH_DIR%
    pause
    exit /b 1
)

REM ==========================================
REM Variables de conteo
REM ==========================================

set /a TOTAL=0
set /a VALIDOS=0
set /a FALLIDOS=0
set /a APLICADOS=0

REM Archivos temporales para guardar resultados
set "VALIDOS_FILE=%TEMP%\patches_validos_%RANDOM%.txt"
set "FALLIDOS_FILE=%TEMP%\patches_fallidos_%RANDOM%.txt"

if exist "%VALIDOS_FILE%" del "%VALIDOS_FILE%"
if exist "%FALLIDOS_FILE%" del "%FALLIDOS_FILE%"

REM ==========================================
REM 1. VERIFICAR TODOS LOS PATCHES
REM ==========================================

echo ==========================================
echo        PASO 1 - VERIFICACION
echo ==========================================
echo.

for %%F in ("%PATCH_DIR%\*.diff") do (

    set /a TOTAL+=1

    echo ------------------------------------------
    echo Verificando: %%~nxF
    echo ------------------------------------------

    git apply --check "%%F" >nul 2>&1

    if errorlevel 1 (
        echo [ERROR] No se puede aplicar.
        echo %%~nxF>>"%FALLIDOS_FILE%"
        set /a FALLIDOS+=1
    ) else (
        echo [OK] Patch valido.
        echo %%F>>"%VALIDOS_FILE%"
        set /a VALIDOS+=1
    )

    echo.
)

REM ==========================================
REM 2. APLICAR LOS PATCHES VALIDOS
REM ==========================================

echo ==========================================
echo        PASO 2 - APLICACION
echo ==========================================
echo.

if %VALIDOS% EQU 0 (
    echo No hay patches validos para aplicar.
    goto RESUMEN
)

for /f "usebackq delims=" %%F in ("%VALIDOS_FILE%") do (

    echo ------------------------------------------
    echo Aplicando:
    echo %%~nxF
    echo ------------------------------------------

    git apply "%%F"

    if errorlevel 1 (
        echo [ERROR] Fallo durante la aplicacion.
        echo %%~nxF>>"%FALLIDOS_FILE%"
        set /a FALLIDOS+=1
    ) else (
        echo [OK] Aplicado correctamente.
        set /a APLICADOS+=1
    )

    echo.
)

REM ==========================================
REM 3. RESUMEN
REM ==========================================

:RESUMEN

echo.
echo ==========================================
echo              RESUMEN
echo ==========================================
echo.

echo Total de patches encontrados: %TOTAL%
echo Patches validos:               %VALIDOS%
echo Patches aplicados:             %APLICADOS%
echo Patches con errores:           %FALLIDOS%

echo.

if %FALLIDOS% GTR 0 (
    echo ==========================================
    echo         PATCHES CON ERRORES
    echo ==========================================
    echo.

    for /f "usebackq delims=" %%F in ("%FALLIDOS_FILE%") do (
        echo [ERROR] %%F
    )

    echo.
)

if %APLICADOS% GTR 0 (
    echo ==========================================
    echo        CAMBIOS APLICADOS
    echo ==========================================
    echo.

    git status --short

    echo.
    echo Puedes revisar los cambios con:
    echo.
    echo     git diff
    echo.
)

REM ==========================================
REM Limpieza
REM ==========================================

if exist "%VALIDOS_FILE%" del "%VALIDOS_FILE%"
if exist "%FALLIDOS_FILE%" del "%FALLIDOS_FILE%"

echo.
echo ==========================================
echo              PROCESO TERMINADO
echo ==========================================
echo.

pause