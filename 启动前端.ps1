# PowerShell 启动脚本 - 更可靠
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "多智能体工作流平台 - 前端启动" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 切换到项目目录
$projectDir = "f:\G盘\demo\multi_agent_framework\frontend"
Set-Location $projectDir

Write-Host "[INFO] 当前目录: $PWD" -ForegroundColor Yellow
Write-Host ""

# 检查 Node.js
Write-Host "[1/3] 检查 Node.js 环境..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "[OK] Node.js 版本: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Node.js 未安装" -ForegroundColor Red
    Write-Host "请安装 Node.js: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "按回车键退出"
    exit 1
}
Write-Host ""

# 检查项目文件
Write-Host "[2/3] 检查项目文件..." -ForegroundColor Yellow
if (-Not (Test-Path "package.json")) {
    Write-Host "[ERROR] package.json 不存在" -ForegroundColor Red
    Read-Host "按回车键退出"
    exit 1
}
Write-Host "[OK] package.json 存在" -ForegroundColor Green

if (-Not (Test-Path "node_modules")) {
    Write-Host "[WARNING] node_modules 不存在，正在安装依赖..." -ForegroundColor Yellow
    npm install --registry=https://registry.npmmirror.com
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] 依赖安装失败" -ForegroundColor Red
        Read-Host "按回车键退出"
        exit 1
    }
    Write-Host "[OK] 依赖安装完成" -ForegroundColor Green
} else {
    Write-Host "[OK] node_modules 存在" -ForegroundColor Green
}
Write-Host ""

# 启动前端
Write-Host "[3/3] 启动前端开发服务器..." -ForegroundColor Yellow
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "访问地址:" -ForegroundColor Cyan
Write-Host "  前端界面: http://localhost:5173" -ForegroundColor White
Write-Host "  后端 API: http://localhost:8000/docs" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "提示: 按 Ctrl+C 可停止服务" -ForegroundColor Yellow
Write-Host ""

npm run dev

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "[ERROR] 前端启动失败" -ForegroundColor Red
    Write-Host "可能的解决方案:" -ForegroundColor Yellow
    Write-Host "  1. 删除 node_modules 重新安装" -ForegroundColor White
    Write-Host "  2. 运行: npm cache clean --force" -ForegroundColor White
    Write-Host "  3. 检查端口 5173 是否被占用" -ForegroundColor White
    Write-Host ""
    Read-Host "按回车键退出"
    exit 1
}

Write-Host ""
Write-Host "服务已停止" -ForegroundColor Yellow
Read-Host "按回车键退出"
