@echo off
rem ============================================================
rem start.bat - install deps and launch (deploy helper)
rem usage: start.bat        -> dev server (first run auto-creates db + seed)
rem        start.bat prod   -> build + next start
rem        start.bat seed   -> run database seed (src/db/seed.ts) only
rem note: needs local PostgreSQL running (postgres/postgres on 5432)
rem ============================================================
setlocal
cd /d "%~dp0"
set PGBIN=C:\Program Files\PostgreSQL\16\bin
set PGDATABASE=gamecharts_p1
set PGPASSWORD=postgres

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm not found in PATH. Install Node.js first.
  pause
  exit /b 1
)

if not exist node_modules (
  echo [INFO] Installing dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if /i "%~1"=="seed" (
  echo [INFO] Running database seed...
  call npx tsx src/db/seed.ts
  goto :eof
)

if not exist ".env" (
  echo [INFO] Creating .env from template...
  copy /y ".env.example" ".env" >nul
)

"%PGBIN%\psql.exe" -U postgres -h 127.0.0.1 -d %PGDATABASE% -c "select 1" >nul 2>nul
if errorlevel 1 (
  echo [INFO] First run: creating database %PGDATABASE% and seeding...
  "%PGBIN%\createdb.exe" -U postgres -h 127.0.0.1 %PGDATABASE%
  if errorlevel 1 (
    echo [ERROR] createdb failed. Is PostgreSQL running on 5432?
    pause
    exit /b 1
  )
  call npx drizzle-kit push
  if errorlevel 1 (
    echo [ERROR] drizzle-kit push failed.
    pause
    exit /b 1
  )
  call npx tsx src/db/seed.ts
  if errorlevel 1 (
    echo [ERROR] seed failed.
    pause
    exit /b 1
  )
)

if /i "%~1"=="prod" (
  echo [INFO] Building production bundle...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] build failed.
    pause
    exit /b 1
  )
  echo [INFO] Starting production server...
  call npm run start
) else (
  echo [INFO] Starting dev server...
  call npm run dev
)
