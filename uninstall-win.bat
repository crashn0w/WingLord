@echo off
setlocal
set "EXT_DIR=%APPDATA%\Adobe\CEP\extensions"
echo Removing WingLord CEP extension...
if exist "%EXT_DIR%\com.kresnadetea.winglord" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord"
if exist "%EXT_DIR%\com.kresnadetea.winglord.ae" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord.ae"
if exist "%EXT_DIR%\com.kresnadetea.winglord.ai" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord.ai"
if exist "%LOCALAPPDATA%\Temp\cep_cache" rmdir /S /Q "%LOCALAPPDATA%\Temp\cep_cache" >nul 2>&1
echo WingLord has been uninstalled. Please restart After Effects and Illustrator.
pause
