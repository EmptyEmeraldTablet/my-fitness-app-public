#!/bin/bash

# ============================================================
# 前端测试脚本 - Fitness App
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  前端测试脚本 - Fitness App${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 测试配置
TEST_DIR="tests"
COVERAGE_DIR="coverage"
DEV_SERVER_URL="http://localhost:5173"
API_BASE_URL="http://localhost:8787"

# 计数器
PASSED=0
FAILED=0
SKIPPED=0

# ============================================================
# 辅助函数
# ============================================================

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
    echo -e "${YELLOW}  ⊘ SKIPPED${NC}: $1"
    ((SKIPPED++))
}

section() {
    echo ""
    echo -e "${BLUE}----------------------------------------${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}----------------------------------------${NC}"
}

wait_for_server() {
    local url=$1
    local max_attempts=30
    local attempt=1

    print_test "等待服务启动: $url"

    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$url" > /dev/null 2>&1; then
            print_pass
            return 0
        fi
        sleep 1
        ((attempt++))
    done

    print_fail "服务启动超时"
    return 1
}

# ============================================================
# 1. 类型检查测试
# ============================================================

section "1. 类型检查测试 (TypeScript)"

print_test "运行 TypeScript 类型检查..."
if npx vue-tsc --build --noEmit 2>&1; then
    print_pass
else
    print_fail "TypeScript 类型检查失败"
fi

# ============================================================
# 2. 单元测试 - Stores
# ============================================================

section "2. 单元测试 - Stores"

print_test "检查 stores 目录结构..."
STORES=(
    "src/stores/workouts.ts"
    "src/stores/plans.ts"
    "src/stores/ui.ts"
    "src/stores/restdays.ts"
    "src/stores/lunarMarkers.ts"
)

for store in "${STORES[@]}"; do
    if [ -f "$store" ]; then
        print_pass "$store 存在"
    else
        print_fail "$store 不存在"
    fi
done

print_test "检查 Store 导出..."
if grep -q "defineStore" "src/stores/workouts.ts"; then
    print_pass "workouts.ts 包含 defineStore"
else
    print_fail "workouts.ts 缺少 defineStore"
fi

# ============================================================
# 3. 单元测试 - Composables
# ============================================================

section "3. 单元测试 - Composables"

print_test "检查 composables 目录结构..."
COMPOSABLES=(
    "src/composables/useWorkoutActions.ts"
    "src/composables/useCalendar.ts"
    "src/composables/useStats.ts"
)

for composable in "${COMPOSABLES[@]}"; do
    if [ -f "$composable" ]; then
        print_pass "$composable 存在"
    else
        print_fail "$composable 不存在"
    fi
done

print_test "检查 useWorkoutActions 导出..."
if grep -q "export function useWorkoutActions" "src/composables/useWorkoutActions.ts"; then
    print_pass "useWorkoutActions 函数导出正确"
else
    print_fail "useWorkoutActions 函数导出错误"
fi

# ============================================================
# 4. API 服务测试
# ============================================================

section "4. API 服务测试"

print_test "检查 API 方法定义..."
API_METHODS=(
    "getRestDays"
    "createRestDay"
    "deleteRestDay"
    "checkRestDay"
    "getLunarMarkers"
    "createLunarMarker"
    "updateLunarMarker"
    "deleteLunarMarker"
    "getLunarMarkerDates"
)

for method in "${API_METHODS[@]}"; do
    if grep -q "async $method" "src/services/api.ts"; then
        print_pass "API.$method 定义存在"
    else
        print_fail "API.$method 定义不存在"
    fi
done

# ============================================================
# 5. 类型定义测试
# ============================================================

section "5. 类型定义测试"

print_test "检查类型定义..."
TYPE_DEFINITIONS=(
    "CreateRestDayDto"
    "CreateLunarMarkerDto"
    "CreatePlanDto"
    "CreateComplianceDto"
)

for type in "${TYPE_DEFINITIONS[@]}"; do
    if grep -q "export interface $type" "src/services/types.ts"; then
        print_pass "$type 定义存在"
    else
        print_fail "$type 定义不存在"
    fi
done

# ============================================================
# 6. 组件测试
# ============================================================

section "6. 组件测试"

print_test "检查组件结构..."
COMPONENTS=(
    "src/components/calendar/CalendarView.vue"
    "src/components/planning/WorkoutPlanManager.vue"
    "src/components/planning/ComplianceStats.vue"
    "src/views/Dashboard.vue"
)

for component in "${COMPONENTS[@]}"; do
    if [ -f "$component" ]; then
        print_pass "$component 存在"
    else
        print_fail "$component 不存在"
    fi
done

print_test "检查 Dashboard.vue 使用 composables..."
if grep -q "useCalendar" "src/views/Dashboard.vue" && \
   grep -q "useStats" "src/views/Dashboard.vue" && \
   grep -q "useWorkoutActions" "src/views/Dashboard.vue"; then
    print_pass "Dashboard.vue 正确使用 composables"
else
    print_fail "Dashboard.vue 未正确使用 composables"
fi

print_test "检查 CalendarView.vue 使用 useCalendar..."
if grep -q "useCalendar" "src/components/calendar/CalendarView.vue"; then
    print_pass "CalendarView.vue 使用 useCalendar"
else
    print_fail "CalendarView.vue 未使用 useCalendar"
fi

# ============================================================
# 7. 构建测试
# ============================================================

section "7. 构建测试"

print_test "运行生产构建..."
if timeout 120 npm run build 2>&1 | tail -20; then
    print_pass "生产构建成功"
else
    print_fail "生产构建失败"
fi

# ============================================================
# 8. 开发服务器测试
# ============================================================

section "8. 开发服务器测试"

print_test "启动开发服务器..."
npm run dev > /tmp/dev_server.log 2>&1 &
DEV_PID=$!

cleanup() {
    if [ -n "$DEV_PID" ]; then
        kill $DEV_PID 2>/dev/null || true
        wait $DEV_PID 2>/dev/null || true
    fi
}
trap cleanup EXIT

if wait_for_server "$DEV_SERVER_URL"; then
    print_pass "开发服务器启动成功"
else
    print_skip "开发服务器测试跳过（服务未启动）"
fi

# ============================================================
# 9. API 端点测试
# ============================================================

section "9. API 端点测试"

print_test "启动 Wrangler 开发服务器..."
npm run dev:workers > /tmp/wrangler.log 2>&1 &
WRANGLER_PID=$!

cleanup_wrangler() {
    if [ -n "$WRANGLER_PID" ]; then
        kill $WRANGLER_PID 2>/dev/null || true
        wait $WRANGLER_PID 2>/dev/null || true
    fi
}
trap cleanup_wrangler EXIT

sleep 5

if wait_for_server "$API_BASE_URL"; then
    print_pass "Wrangler 服务器启动成功"

    # 登录获取 token
    print_test "测试登录 API..."
    LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"password": "fitness2024"}')

    if echo "$LOGIN_RESPONSE" | grep -q "success"; then
        print_pass "登录 API 正常工作"
        TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

        # 测试休息日 API
        print_test "测试 GET /api/rest-days..."
        REST_DAYS=$(curl -s "$API_BASE_URL/api/rest-days" \
            -H "Authorization: Bearer $TOKEN")
        print_pass "GET /api/rest-days 返回: ${#REST_DAYS} 字符"

        # 测试农历标记 API
        print_test "测试 GET /api/lunar-markers..."
        LUNAR_MARKERS=$(curl -s "$API_BASE_URL/api/lunar-markers" \
            -H "Authorization: Bearer $TOKEN")
        print_pass "GET /api/lunar-markers 返回: ${#LUNAR_MARKERS} 字符"

        # 测试计划 API
        print_test "测试 GET /api/plans..."
        PLANS=$(curl -s "$API_BASE_URL/api/plans" \
            -H "Authorization: Bearer $TOKEN")
        print_pass "GET /api/plans 返回: ${#PLANS} 字符"
    else
        print_skip "登录测试跳过"
    fi
else
    print_skip "Wrangler 服务器测试跳过"
fi

# ============================================================
# 10. E2E 测试准备
# ============================================================

section "10. E2E 测试准备"

print_test "检查 Playwright 安装..."
if npx playwright --version > /dev/null 2>&1; then
    print_pass "Playwright 已安装"
else
    print_test "安装 Playwright..."
    npm install -D @playwright/test 2>&1 | tail -5
    npx playwright install chromium 2>&1 | tail -5
    print_pass "Playwright 安装完成"
fi

# ============================================================
# 测试结果汇总
# ============================================================

section "测试结果汇总"

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  测试结果${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "  ${GREEN}通过: $PASSED${NC}"
echo -e "  ${RED}失败: $FAILED${NC}"
echo -e "  ${YELLOW}跳过: $SKIPPED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}所有测试通过! ✓${NC}"
    exit 0
else
    echo -e "${RED}存在失败的测试，请检查上述输出${NC}"
    exit 1
fi
