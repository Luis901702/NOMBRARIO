@echo off
chcp 65001 >nul
title Nombrario - Grabar video tutorial
cd /d "%~dp0"
echo.
echo   NOMBRARIO - Grabar el video tutorial (una sola toma en vivo)
echo   -----------------------------------------------------------
echo   Se abre el navegador y el juego se juega solo. NO lo minimices ni lo uses
echo   mientras graba (unos 4 minutos). Al final se arma el audio y se abre la carpeta.
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo   [X] Necesitas Node.js: https://nodejs.org  ^(version LTS^)
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo   [X] No encuentro dist\index.html. Compila el juego con: npm run build
  pause
  exit /b 1
)
if not exist "herramientas\video\node_modules\playwright-core" (
  echo   Instalando herramientas de grabacion ^(solo la primera vez^)...
  pushd "herramientas\video"
  call npm install --no-audit --no-fund
  popd
  if not exist "herramientas\video\node_modules\playwright-core" (
    echo   [X] No se pudo instalar. Revisa tu conexion a internet.
    pause
    exit /b 1
  )
)
node "herramientas\video\grabar.mjs" %*
if errorlevel 1 (
  echo.
  echo   [X] Algo fallo. Si se creo video_tutorial\error.png, mandamela.
  pause
  exit /b 1
)
start "" "%~dp0video_tutorial"
echo.
echo   Listo: video_tutorial\Nombrario_tutorial.mp4
pause
