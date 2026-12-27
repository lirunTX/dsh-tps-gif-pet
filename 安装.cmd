@echo off
chcp 65001 >nul >nul
echo.
echo 大肥鱼 TPS 变速桌宠 - 安装（请先完全退出 DeepSeek Harness）
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
echo.
pause
