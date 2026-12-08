@echo off
chcp 65001 >nul
title Nombrario - servidor local
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js. Abre dist-unico\Nombrario.html directamente en el navegador.
  pause
  exit /b 1
)
node herramientas\servir.mjs 47001
pause
