$hba = 'C:\Program Files\PostgreSQL\18\data\pg_hba.conf'
Copy-Item $hba "$hba.bak" -Force
(Get-Content $hba) -replace '127\.0\.0\.1\/32\s+scram-sha-256', '127.0.0.1/32            trust' | Set-Content $hba
Restart-Service postgresql-x64-18
Start-Sleep -Seconds 2

& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -U postgres -d postgres -c "DO `$$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'lib_admin') THEN CREATE ROLE lib_admin WITH LOGIN PASSWORD 'lib_password' SUPERUSER CREATEDB; END IF; END `$$;"
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -U postgres -d postgres -c "ALTER USER lib_admin WITH PASSWORD 'lib_password' SUPERUSER CREATEDB;"
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -U postgres -d postgres -c "CREATE DATABASE ai_library_os OWNER lib_admin;"

Copy-Item "$hba.bak" $hba -Force
Remove-Item "$hba.bak"
Restart-Service postgresql-x64-18
Write-Host "PostgreSQL Setup Complete!"
