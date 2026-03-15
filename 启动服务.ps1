# PowerShell 启动脚本
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "多智能体工作流平台 - 后端服务启动" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 切换到项目目录
Set-Location "f:\G盘\demo\multi_agent_framework"

Write-Host "[INFO] 检查后端依赖..." -ForegroundColor Yellow
python -c "import fastapi, uvicorn, pydantic" 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] 后端依赖已安装" -ForegroundColor Green
} else {
    Write-Host "[FAIL] 缺少依赖，正在安装..." -ForegroundColor Red
    python -m pip install fastapi uvicorn pydantic openai tiktoken requests -q
}

Write-Host ""
Write-Host "[INFO] 启动后端服务..." -ForegroundColor Yellow
Write-Host "[INFO] API 文档: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "[INFO] 健康检查: http://localhost:8000/api/health" -ForegroundColor Cyan
Write-Host ""

# 启动后端
python backend/main.py
