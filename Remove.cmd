@echo off
setlocal DisableDelayedExpansion
set "NoDefaultCurrentDirectoryInExePath=1"
node.exe --no-warnings "%~dp0manage.cjs" remove
if errorlevel 1 (
 echo Command failed. Check prerequisites and registration.
 pause
 exit /b 1
)
exit /b 0
