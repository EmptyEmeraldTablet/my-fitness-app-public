# Cloudflare Workers 性能测试脚本 (PowerShell)
# 用于 Windows 环境

param(
    [string]$ApiUrl = "http://localhost:8787",
    [string]$Token = ""
)

# 颜色输出函数
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    Write-Host $Message -ForegroundColor $Color
}

# 标题
Write-ColorOutput "========================================" "Blue"
Write-ColorOutput "  Cloudflare Workers 性能测试" "Blue"
Write-ColorOutput "========================================" "Blue"
Write-Host ""
Write-ColorOutput "测试 URL: $ApiUrl" "Yellow"
Write-Host ""

# 测试 API 响应时间
function Test-ApiResponseTime {
    param(
        [string]$Endpoint,
        [string]$Method = "GET",
        [string]$Name
    )
    
    Write-Host "测试 $Name ... " -NoNewline
    
    $headers = @{
        "Content-Type" = "application/json"
    }
    
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }
    
    $start = Get-Date
    
    try {
        $response = Invoke-WebRequest -Uri "$ApiUrl$Endpoint" `
            -Method $Method `
            -Headers $headers `
            -ErrorAction Stop
        
        $end = Get-Date
        $duration = ($end - $start).TotalMilliseconds
        
        Write-ColorOutput "✓ $([math]::Round($duration))ms (HTTP $($response.StatusCode))" "Green"
        return $duration
    }
    catch {
        Write-ColorOutput "✗ 失败: $($_.Exception.Message)" "Red"
        return 999999
    }
}

# 测试缓存效果
function Test-CachePerformance {
    param(
        [string]$Endpoint,
        [string]$Name
    )
    
    Write-Host ""
    Write-ColorOutput "缓存测试: $Name" "Blue"
    Write-ColorOutput "─────────────────────────────────" "Blue"
    
    $headers = @{
        "Content-Type" = "application/json"
    }
    
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }
    
    # 第一次请求(冷缓存)
    Write-Host "冷启动: " -NoNewline
    $coldStart = Get-Date
    try {
        Invoke-WebRequest -Uri "$ApiUrl$Endpoint" -Headers $headers -ErrorAction Stop | Out-Null
        $coldEnd = Get-Date
        $coldDuration = ($coldEnd - $coldStart).TotalMilliseconds
        Write-ColorOutput "$([math]::Round($coldDuration))ms" "Yellow"
    }
    catch {
        Write-ColorOutput "失败" "Red"
        return
    }
    
    # 等待缓存生效
    Start-Sleep -Milliseconds 500
    
    # 第二次请求(热缓存)
    Write-Host "热缓存: " -NoNewline
    $hotStart = Get-Date
    try {
        $response = Invoke-WebRequest -Uri "$ApiUrl$Endpoint" -Headers $headers -ErrorAction Stop
        $hotEnd = Get-Date
        $hotDuration = ($hotEnd - $hotStart).TotalMilliseconds
        Write-ColorOutput "$([math]::Round($hotDuration))ms" "Green"
        
        # 检查缓存命中
        if ($response.Headers["X-Cache"] -eq "HIT") {
            Write-ColorOutput "✓ 缓存命中" "Green"
        }
        else {
            Write-ColorOutput "- 缓存未命中" "Yellow"
        }
        
        # 计算改善
        $improvement = $coldDuration - $hotDuration
        $percent = ($improvement / $coldDuration) * 100
        Write-ColorOutput "改善: $([math]::Round($improvement))ms ($([math]::Round($percent))%)" "Green"
    }
    catch {
        Write-ColorOutput "失败" "Red"
    }
}

# 并发测试
function Test-ConcurrentRequests {
    param(
        [string]$Endpoint,
        [int]$Concurrent = 5,
        [string]$Name
    )
    
    Write-Host ""
    Write-ColorOutput "并发测试: $Name ($Concurrent 个并发请求)" "Blue"
    Write-ColorOutput "─────────────────────────────────" "Blue"
    
    $headers = @{
        "Content-Type" = "application/json"
    }
    
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }
    
    $start = Get-Date
    $jobs = @()
    
    for ($i = 1; $i -le $Concurrent; $i++) {
        $jobs += Start-Job -ScriptBlock {
            param($url, $headers)
            Invoke-WebRequest -Uri $url -Headers $headers -ErrorAction SilentlyContinue
        } -ArgumentList "$ApiUrl$Endpoint", $headers
    }
    
    $jobs | Wait-Job | Out-Null
    $jobs | Remove-Job
    
    $end = Get-Date
    $duration = ($end - $start).TotalMilliseconds
    $avg = $duration / $Concurrent
    
    Write-ColorOutput "总时间: $([math]::Round($duration))ms" "Yellow"
    Write-ColorOutput "平均时间: $([math]::Round($avg))ms" "Green"
}

# 主测试流程
Write-ColorOutput "1. API 响应时间测试" "Blue"
Write-ColorOutput "─────────────────────────────────" "Blue"

if (-not $Token) {
    Write-ColorOutput "警告: 未提供 TOKEN,某些测试可能失败" "Yellow"
    Write-Host ""
}

# 基础 API 测试
Test-ApiResponseTime "/api/auth/check" "GET" "认证检查"
Test-ApiResponseTime "/api/workout-types" "GET" "锻炼类型"
Test-ApiResponseTime "/api/workouts" "GET" "锻炼列表"
Test-ApiResponseTime "/api/plans" "GET" "计划列表"
Test-ApiResponseTime "/api/rest-days" "GET" "休息日"

# 缓存性能测试(需要 token)
if ($Token) {
    Test-CachePerformance "/api/workout-types" "锻炼类型缓存"
    Test-CachePerformance "/api/workouts" "锻炼列表缓存"
    
    # 并发测试
    Test-ConcurrentRequests "/api/workouts" 10 "锻炼列表"
    Test-ConcurrentRequests "/api/workout-types" 10 "锻炼类型"
}

# 总结
Write-Host ""
Write-ColorOutput "========================================" "Blue"
Write-ColorOutput "  测试完成" "Blue"
Write-ColorOutput "========================================" "Blue"
Write-Host ""
Write-ColorOutput "建议:" "Green"
Write-Host "  1. 冷启动时间应 < 500ms"
Write-Host "  2. 热缓存时间应 < 100ms"
Write-Host "  3. 缓存改善应 > 50%"
Write-Host "  4. 并发平均时间应 < 200ms"
Write-Host ""
Write-ColorOutput "提示: 使用方法" "Yellow"
Write-Host '  .\test-performance.ps1 -ApiUrl "https://your-app.pages.dev" -Token "abc123"'
