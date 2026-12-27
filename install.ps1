param(
  [string]$ProfileDir = '',
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$name = 'dsh-tps-gif-pet'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ''
Write-Host '=============================================='
Write-Host '  大肥鱼 TPS 变速桌宠 · DSH 插件安装'
Write-Host '=============================================='
Write-Host ''

if (-not $Force -and -not $ProfileDir) {
  $running = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'DeepSeek Harness*' }
  if ($running) {
    Write-Host '[×] 请先完全退出 DeepSeek Harness（含托盘图标），再重新运行本安装脚本。'
    Write-Host '    桌面端的 profile 配置在运行中会被占用。'
    exit 1
  }
}

# 1. 把插件复制到稳定目录，避免以后清理下载目录把插件删掉
$dest = Join-Path $env:USERPROFILE ".dsh\plugins\$name"
if ([IO.Path]::GetFullPath($here) -ne [IO.Path]::GetFullPath($dest)) {
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Get-ChildItem -LiteralPath $here -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force
  }
  Write-Host "[1/3] 插件已复制到 $dest"
} else {
  Write-Host "[1/3] 插件已在 $dest"
}

# 2. 找到要装的 profile
$targets = @()
if ($ProfileDir) {
  $targets = @(Get-Item -LiteralPath $ProfileDir)
} else {
  $root = Join-Path $env:USERPROFILE '.dsh\profiles'
  if (Test-Path $root) {
    Get-ChildItem -LiteralPath $root -Directory | Sort-Object Name | ForEach-Object {
      if (Test-Path (Join-Path $_.FullName 'package.json')) { $targets += $_ }
    }
  }
}
if ($targets.Count -eq 0) {
  Write-Host '[×] 没有找到已初始化的 DSH profile。'
  Write-Host '    请先打开一次 DeepSeek Harness 或运行一次 dsh，然后完全退出再重试。'
  exit 1
}

function Ensure-Prop($obj, $propName, $value) {
  if ($obj.PSObject.Properties[$propName]) { return $obj.$propName }
  Add-Member -InputObject $obj -NotePropertyName $propName -NotePropertyValue $value
  return $value
}

$link = 'link:' + ($dest -replace '\\', '/')
foreach ($p in $targets) {
  $pkgPath = Join-Path $p.FullName 'package.json'
  try {
    $pkg = Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
  } catch {
    Write-Host "[×] $($p.Name): package.json 无法解析，已跳过：$($_.Exception.Message)"
    continue
  }

  $deps = Ensure-Prop $pkg 'dependencies' (New-Object psobject)
  if ($deps.PSObject.Properties[$name]) { $deps.$name = $link }
  else { Add-Member -InputObject $deps -NotePropertyName $name -NotePropertyValue $link }

  $dsh = Ensure-Prop $pkg 'dsh' (New-Object psobject)
  $prof = Ensure-Prop $dsh 'profile' (New-Object psobject)
  $bundles = Ensure-Prop $prof 'bundles' @()
  if ($bundles -notcontains $name) { $prof.bundles = @($bundles) + $name }

  $json = $pkg | ConvertTo-Json -Depth 100
  [IO.File]::WriteAllText($pkgPath, $json, (New-Object System.Text.UTF8Encoding($false)))

  $nm = Join-Path $p.FullName 'node_modules'
  New-Item -ItemType Directory -Force -Path $nm | Out-Null
  $target = Join-Path $nm $name
  if (Test-Path -LiteralPath $target) {
    $item = Get-Item -LiteralPath $target -Force
    $isLink = [bool]($item.Attributes -band [IO.FileAttributes]::ReparsePoint)
    if ($isLink) { Remove-Item -LiteralPath $target -Force }
    else { Remove-Item -LiteralPath $target -Recurse -Force }
  }
  New-Item -ItemType Junction -Path $target -Target $dest | Out-Null
  Write-Host "[2/3] 已安装到 profile: $($p.Name)"
}

Write-Host ''
Write-Host '[3/3] 安装完成！'
Write-Host '现在重新打开 DeepSeek Harness：输入框旁会出现蓝色小鱼。'
Write-Host '  左键：点鱼/白气泡 -> 转圈 + 鲸鲸梗'
Write-Host '  右键：控制室（形态/放大/白气泡/光效）'
Write-Host '  拖动：换边吸附（跨中线镜像）'
Write-Host '  悬停 + Ctrl+滚轮：快速缩放'
Write-Host ''
Write-Host '卸载：删除插件目录、节点链接，并从 profile package.json 的 dependencies / dsh.profile.bundles 移除 dsh-tps-gif-pet。'
