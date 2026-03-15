@echo off
cd /d "f:\G盘\demo\multi_agent_framework\backend"
echo 当前目录:
cd
echo.
echo 启动后端服务...
python main.py > service_output.log 2>&1
if %errorlevel% neq 0 (
    echo [错误] 服务启动失败！查看 service_output.log
    type service_output.log
    pause
)
