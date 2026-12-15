@echo off
setlocal DisableDelayedExpansion
rem Search PATH only. Do not pick up an executable beside a downloaded script.
set "py3="
for %%F in (py.exe) do set "interpreter=%%~$PATH:F"
if not defined interpreter goto python
"%interpreter%" -3 -I -S -B -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if errorlevel 1 goto python
set "py3=-3"
goto run

:python
for %%F in (python.exe) do set "interpreter=%%~$PATH:F"
if not defined interpreter goto failed

:run
"%interpreter%" %py3% -I -S -B -X utf8 "%~dp0bridge.py"
if not errorlevel 1 exit /b 0

:failed
echo Could not start the bridge. Check the message above and install Python 3.10 or newer if needed.
pause
exit /b 1
