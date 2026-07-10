param([string]$app)
$gradle = "android\app\build.gradle"
(Get-Content $gradle) -replace 'applicationId\s+".*?"', ('applicationId "com.mazajik.' + $app + '"') | Set-Content $gradle
Write-Host "applicationId -> com.mazajik.$app"
