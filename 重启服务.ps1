# 重启后端服务脚本
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "重启后端服务" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 步骤1: 停止占用8000端口的进程
Write-Host "[步骤1] 停止旧服务..." -ForegroundColor Yellow
$processes = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
if ($processes) {
    $pids = $processes.OwningProcess | Select-Object -Unique
    foreach ($pid in $pids) {
        Write-Host "  停止进程 PID: $pid"
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
    Write-Host "  [OK] 已停止 $($pids.Count) 个进程" -ForegroundColor Green
} else {
    Write-Host "  [OK] 没有运行中的服务" -ForegroundColor Green
}

Start-Sleep -Seconds 2

# 步骤2: 启动新服务
Write-Host ""
Write-Host "[步骤2] 启动新服务..." -ForegroundColor Yellow
Set-Location backend
Start-Process python -ArgumentList "main.py" -WindowStyle Minimized
Set-Location ..
Write-Host "  [OK] 后端服务已启动" -ForegroundColor Green

Start-Sleep -Seconds 5

# 步骤3: 测试服务
Write-Host ""
Write-Host "[步骤3] 测试服务..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -TimeoutSec 5 -UseBasicParsing
    $json = $response.Content | ConvertFrom-Json
    Write-Host "  [OK] 健康检查通过" -ForegroundColor Green
    Write-Host "  状态: $($json.status)"
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "服务重启成功！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "访问地址:" -ForegroundColor Cyan
    Write-Host "  - API文档: http://localhost:8000/docs"
    Write-Host "  - 健康检查: http://localhost:8000/api/health"
} catch {
    Write-Host "  [ERROR] 服务启动失败" -ForegroundColor Red
    Write-Host "  错误: $_"
}

Write-Host ""
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
