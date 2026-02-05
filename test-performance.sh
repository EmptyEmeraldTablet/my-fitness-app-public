#!/bin/bash
# Cloudflare Workers 性能测试脚本

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置
API_URL="${1:-http://localhost:8787}"
TOKEN="${2}"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Cloudflare Workers 性能测试${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${YELLOW}测试 URL: $API_URL${NC}"
echo ""

# 检查依赖
if ! command -v curl &> /dev/null; then
    echo -e "${RED}错误: 未安装 curl${NC}"
    exit 1
fi

# 函数: 测试 API 响应时间
test_api_response_time() {
    local endpoint=$1
    local method=${2:-GET}
    local name=$3
    
    echo -n "测试 $name ... "
    
    local headers="Content-Type: application/json"
    if [ -n "$TOKEN" ]; then
        headers="$headers\nAuthorization: Bearer $TOKEN"
    fi
    
    local start=$(date +%s%3N)
    local response=$(curl -s -w "\n%{http_code}" -X $method \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        "$API_URL$endpoint")
    local end=$(date +%s%3N)
    
    local http_code=$(echo "$response" | tail -n1)
    local duration=$((end - start))
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        echo -e "${GREEN}✓${NC} ${duration}ms (HTTP $http_code)"
        return $duration
    else
        echo -e "${RED}✗${NC} HTTP $http_code"
        return 999999
    fi
}

# 函数: 测试缓存效果
test_cache_performance() {
    local endpoint=$1
    local name=$2
    
    echo ""
    echo -e "${BLUE}缓存测试: $name${NC}"
    echo "─────────────────────────────────"
    
    # 第一次请求(冷缓存)
    echo -n "冷启动: "
    local cold_start=$(date +%s%3N)
    curl -s -H "Authorization: Bearer $TOKEN" "$API_URL$endpoint" > /dev/null
    local cold_end=$(date +%s%3N)
    local cold_duration=$((cold_end - cold_start))
    echo -e "${YELLOW}${cold_duration}ms${NC}"
    
    # 等待缓存生效
    sleep 0.5
    
    # 第二次请求(热缓存)
    echo -n "热缓存: "
    local hot_start=$(date +%s%3N)
    local response=$(curl -s -i -H "Authorization: Bearer $TOKEN" "$API_URL$endpoint")
    local hot_end=$(date +%s%3N)
    local hot_duration=$((hot_end - hot_start))
    echo -e "${GREEN}${hot_duration}ms${NC}"
    
    # 检查缓存命中
    if echo "$response" | grep -q "X-Cache: HIT"; then
        echo -e "${GREEN}✓ 缓存命中${NC}"
    else
        echo -e "${YELLOW}- 缓存未命中${NC}"
    fi
    
    # 计算改善
    local improvement=$((cold_duration - hot_duration))
    local percent=$((improvement * 100 / cold_duration))
    echo -e "改善: ${GREEN}${improvement}ms (${percent}%)${NC}"
}

# 函数: 并发测试
test_concurrent_requests() {
    local endpoint=$1
    local concurrent=${2:-5}
    local name=$3
    
    echo ""
    echo -e "${BLUE}并发测试: $name (${concurrent} 个并发请求)${NC}"
    echo "─────────────────────────────────"
    
    local start=$(date +%s%3N)
    
    for i in $(seq 1 $concurrent); do
        curl -s -H "Authorization: Bearer $TOKEN" "$API_URL$endpoint" > /dev/null &
    done
    
    wait
    
    local end=$(date +%s%3N)
    local duration=$((end - start))
    local avg=$((duration / concurrent))
    
    echo -e "总时间: ${YELLOW}${duration}ms${NC}"
    echo -e "平均时间: ${GREEN}${avg}ms${NC}"
}

# 主测试流程
echo -e "${BLUE}1. API 响应时间测试${NC}"
echo "─────────────────────────────────"

if [ -z "$TOKEN" ]; then
    echo -e "${YELLOW}警告: 未提供 TOKEN,某些测试可能失败${NC}"
    echo ""
fi

# 基础 API 测试
test_api_response_time "/api/auth/check" "GET" "认证检查"
test_api_response_time "/api/workout-types" "GET" "锻炼类型"
test_api_response_time "/api/workouts" "GET" "锻炼列表"
test_api_response_time "/api/plans" "GET" "计划列表"
test_api_response_time "/api/rest-days" "GET" "休息日"

# 缓存性能测试
if [ -n "$TOKEN" ]; then
    test_cache_performance "/api/workout-types" "锻炼类型缓存"
    test_cache_performance "/api/workouts" "锻炼列表缓存"
    
    # 并发测试
    test_concurrent_requests "/api/workouts" 10 "锻炼列表"
    test_concurrent_requests "/api/workout-types" 10 "锻炼类型"
fi

# 总结
echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  测试完成${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${GREEN}建议:${NC}"
echo "  1. 冷启动时间应 < 500ms"
echo "  2. 热缓存时间应 < 100ms"
echo "  3. 缓存改善应 > 50%"
echo "  4. 并发平均时间应 < 200ms"
echo ""
echo -e "${YELLOW}提示: 使用方法${NC}"
echo "  ./test-performance.sh <API_URL> <TOKEN>"
echo "  示例: ./test-performance.sh https://your-app.pages.dev abc123"
