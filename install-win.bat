@echo off
setlocal
echo ==========================================
echo  Installing WingLord v1.1.1 (Windows)
echo ==========================================
set "EXT_DIR=%APPDATA%\Adobe\CEP\extensions"
if not exist "%EXT_DIR%" mkdir "%EXT_DIR%"
if exist "%EXT_DIR%\com.kresnadetea.winglord.ae" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord.ae"
if exist "%EXT_DIR%\com.kresnadetea.winglord.ai" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord.ai"
if exist "%EXT_DIR%\com.kresnadetea.winglord" rmdir /S /Q "%EXT_DIR%\com.kresnadetea.winglord"
xcopy /E /I /Y "%~dp0com.kresnadetea.winglord" "%EXT_DIR%\com.kresnadetea.winglord" >nul
for %%V in (9 10 11 12 13 14 15 16) do (
  reg add "HKCU\Software\Adobe\CSXS.%%V" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>&1
)
if exist "%LOCALAPPDATA%\Temp\cep_cache" rmdir /S /Q "%LOCALAPPDATA%\Temp\cep_cache" >nul 2>&1
echo.
echo WingLord v1.1.1 installed successfully!
echo Legacy separate bundles (if any) were cleaned up automatically.
echo Please restart Adobe After Effects and Adobe Illustrator.
echo Open via: Window ^> Extensions ^> WingLord
echo.
pause
