@echo off
echo ========================================
echo   Multi-Agent Framework 启动脚本
echo ========================================
echo.

echo [1/2] 启动后端服务...
start "Backend" cmd /k "cd /d %~dp0backend && python main.py"
timeout /t 3 /nobreak > nul

echo [2/2] 启动前端服务...
start "Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================
echo   服务启动完成！
echo ========================================
echo.
echo 后端地址: http://localhost:8000
echo 前端地址: http://localhost:5173
echo API文档:  http://localhost:8000/docs
echo.
echo 按任意键退出此窗口（服务将在新窗口中继续运行）
pause > nul
