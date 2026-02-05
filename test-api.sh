#!/bin/bash

# ============================================================
# API 测试脚本 - Fitness App Backend
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  API 测试脚本 - Fitness App${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

API_BASE_URL="${API_BASE_URL:-http://localhost:8787}"
PASSED=0
FAILED=0
SKIPPED=0

print_test() {
    echo -e "${YELLOW}[TEST]${NC} $1"
}

print_pass() {
    echo -e "${GREEN}  ✓ PASSED${NC}"
    ((PASSED++))
}

print_fail() {
    echo -e "${RED}  ✗ FAILED${NC}: $1"
    ((FAILED++))
}

print_skip() {
    echo -e "${CYAN}  ⊘ SKIPPED${NC}: $1"
    ((SKIPPED++))
}

print_result() {
    local description=$1
    local expected=$2
    local actual=$3
    echo -e "    期望: ${expected}"
    echo -e "    结果: ${actual}"
}

wait_for_server() {
    local url=$1
    local max_attempts=30
    local attempt=1

    echo -e "    等待服务启动: $url"

    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$url" > /dev/null 2>&1; then
            echo -e "    ${GREEN}服务已启动${NC}"
            return 0
        fi
        sleep 1
        ((attempt++))
    done

    echo -e "    ${RED}服务启动超时${NC}"
    return 1
}

section() {
    echo ""
    echo -e "${BLUE}----------------------------------------${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}----------------------------------------${NC}"
}

# ============================================================
# 认证测试
# ============================================================

section "认证 API 测试"

print_test "测试 POST /api/auth/login (正确密码)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"password": "fitness2024"}')

if echo "$RESPONSE" | grep -q '"success":true'; then
    print_pass
    TOKEN=$(echo "$RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    echo "    Token: ${TOKEN:0:20}..."
else
    print_fail "登录失败"
    print_result "返回 success: true" "$RESPONSE"
fi

print_test "测试 POST /api/auth/login (错误密码)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"password": "wrongpassword"}')

if echo "$RESPONSE" | grep -q '"success":false'; then
    print_pass
else
    print_fail "应该返回失败"
fi

print_test "测试 GET /api/auth/check (未认证)"
RESPONSE=$(curl -s "$API_BASE_URL/api/auth/check")
if echo "$RESPONSE" | grep -q '"authenticated":false'; then
    print_pass
else
    print_fail
fi

print_test "测试 GET /api/auth/check (已认证)"
RESPONSE=$(curl -s "$API_BASE_URL/api/auth/check" \
    -H "Authorization: Bearer $TOKEN")
if echo "$RESPONSE" | grep -q '"authenticated":true'; then
    print_pass
else
    print_fail
fi

# ============================================================
# 计划 API 测试
# ============================================================

section "计划 API 测试"

print_test "GET /api/plans (获取计划列表)"
RESPONSE=$(curl -s "$API_BASE_URL/api/plans" \
    -H "Authorization: Bearer $TOKEN")
echo "    计划数量: $(echo "$RESPONSE" | grep -o '"id"' | wc -l)"

print_test "POST /api/plans (创建计划)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/plans" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"workoutType": "running", "intervalDays": 3, "isActive": true}')

if echo "$RESPONSE" | grep -q '"id"'; then
    print_pass
    PLAN_ID=$(echo "$RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo "    计划 ID: $PLAN_ID"
else
    print_fail
fi

print_test "GET /api/plans/predicted (获取预测日期)"
RESPONSE=$(curl -s "$API_BASE_URL/api/plans/predicted?start=2026-02-01&end=2026-02-28" \
    -H "Authorization: Bearer $TOKEN")
PREDICTED_COUNT=$(echo "$RESPONSE" | grep -o '"date"' | wc -l)
echo "    预测日期数量: $PREDICTED_COUNT"
if [ "$PREDICTED_COUNT" -gt 0 ]; then
    print_pass
else
    print_fail
fi

print_test "PUT /api/plans/:id (更新计划)"
if [ -n "$PLAN_ID" ]; then
    RESPONSE=$(curl -s -X PUT "$API_BASE_URL/api/plans/$PLAN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"intervalDays": 5}')
    if echo "$RESPONSE" | grep -q '"intervalDays":5'; then
        print_pass
    else
        print_fail
    fi
else
    print_skip "无计划 ID"
fi

# ============================================================
# 履约记录 API 测试
# ============================================================

section "履约记录 API 测试"

print_test "GET /api/compliance (获取履约记录)"
RESPONSE=$(curl -s "$API_BASE_URL/api/compliance" \
    -H "Authorization: Bearer $TOKEN")
echo "    履约记录数量: $(echo "$RESPONSE" | grep -o '"id"' | wc -l)"

print_test "POST /api/compliance (创建履约记录)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/compliance" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"planId": 2, "plannedDate": "2026-02-20", "actualDate": "2026-02-20", "daysDiff": 0, "complianceType": "ontime"}')

if echo "$RESPONSE" | grep -q '"id"'; then
    print_pass
    COMPLIANCE_ID=$(echo "$RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo "    履约记录 ID: $COMPLIANCE_ID"
else
    print_fail
fi

# ============================================================
# 休息日 API 测试
# ============================================================

section "休息日 API 测试"

print_test "POST /api/rest-days (创建休息日)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/rest-days" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"date": "2026-02-14", "reason": "情人节", "category": "personal"}')

if echo "$RESPONSE" | grep -q '"id"'; then
    print_pass
    REST_DAY_ID=$(echo "$RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo "    休息日 ID: $REST_DAY_ID"
else
    print_fail
fi

print_test "GET /api/rest-days (获取休息日列表)"
RESPONSE=$(curl -s "$API_BASE_URL/api/rest-days" \
    -H "Authorization: Bearer $TOKEN")
echo "    休息日数量: $(echo "$RESPONSE" | grep -o '"id"' | wc -l)"

print_test "GET /api/rest-days/check/2026-02-14 (检查休息日)"
RESPONSE=$(curl -s "$API_BASE_URL/api/rest-days/check/2026-02-14" \
    -H "Authorization: Bearer $TOKEN")
if echo "$RESPONSE" | grep -q '"isRestDay":true'; then
    print_pass
else
    print_fail
fi

if [ -n "$REST_DAY_ID" ]; then
    print_test "DELETE /api/rest-days/:id (删除休息日)"
    RESPONSE=$(curl -s -X DELETE "$API_BASE_URL/api/rest-days/$REST_DAY_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "%{http_code}")
    if [ "$RESPONSE" = "204" ]; then
        print_pass
    else
        print_fail "HTTP Status: $RESPONSE"
    fi
fi

# ============================================================
# 农历标记 API 测试
# ============================================================

section "农历标记 API 测试"

print_test "POST /api/lunar-markers (创建农历标记)"
RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/lunar-markers" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"type": "monthly", "lunarDay": 1, "label": "初一", "color": "#FFD700"}')

if echo "$RESPONSE" | grep -q '"id"'; then
    print_pass
    LUNAR_MARKER_ID=$(echo "$RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo "    农历标记 ID: $LUNAR_MARKER_ID"
else
    print_fail
fi

print_test "GET /api/lunar-markers (获取农历标记列表)"
RESPONSE=$(curl -s "$API_BASE_URL/api/lunar-markers" \
    -H "Authorization: Bearer $TOKEN")
echo "    农历标记数量: $(echo "$RESPONSE" | grep -o '"id"' | wc -l)"

print_test "GET /api/lunar-markers/dates (获取农历标记日期)"
RESPONSE=$(curl -s "$API_BASE_URL/api/lunar-markers/dates?start=2026-02-01&end=2026-02-28" \
    -H "Authorization: Bearer $TOKEN")
DATES_COUNT=$(echo "$RESPONSE" | grep -o '"date"' | wc -l)
echo "    农历标记日期数量: $DATES_COUNT"

if [ -n "$LUNAR_MARKER_ID" ]; then
    print_test "PUT /api/lunar-markers/:id (更新农历标记)"
    RESPONSE=$(curl -s -X PUT "$API_BASE_URL/api/lunar-markers/$LUNAR_MARKER_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"label": "月初一"}')
    if echo "$RESPONSE" | grep -q '"label":"月初一"'; then
        print_pass
    else
        print_fail
    fi

    print_test "DELETE /api/lunar-markers/:id (删除农历标记)"
    RESPONSE=$(curl -s -X DELETE "$API_BASE_URL/api/lunar-markers/$LUNAR_MARKER_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "%{http_code}")
    if [ "$RESPONSE" = "204" ]; then
        print_pass
    else
        print_fail "HTTP Status: $RESPONSE"
    fi
fi

# ============================================================
# 清理测试数据
# ============================================================

section "清理测试数据"

if [ -n "$PLAN_ID" ]; then
    print_test "删除测试计划: $PLAN_ID"
    RESPONSE=$(curl -s -X DELETE "$API_BASE_URL/api/plans/$PLAN_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "%{http_code}")
    if [ "$RESPONSE" = "204" ]; then
        print_pass
    else
        print_fail
    fi
fi

# ============================================================
# 测试结果汇总
# ============================================================

section "测试结果汇总"

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  API 测试结果${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "  ${GREEN}通过: $PASSED${NC}"
echo -e "  ${RED}失败: $FAILED${NC}"
echo -e "  ${CYAN}跳过: $SKIPPED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}所有 API 测试通过! ✓${NC}"
    exit 0
else
    echo -e "${RED}存在失败的 API 测试${NC}"
    exit 1
fi
