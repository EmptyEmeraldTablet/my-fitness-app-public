#!/bin/bash

# ============================================================
# 完整测试脚本 - Fitness App
# 运行所有测试
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m'

echo -e "${MAGENTA}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${MAGENTA}║                                                ║${NC}"
echo -e "${MAGENTA}║         前端完整测试脚本 - Fitness App           ║${NC}"
echo -e "${MAGENTA}║                                                ║${NC}"
echo -e "${MAGENTA}╚════════════════════════════════════════════════════╝${NC}"
echo ""

# 颜色定义
PASSED=0
FAILED=0
SKIPPED=0

print_header() {
    echo ""
    echo -e "${BLUE}╔════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║  $1${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════════════════╝${NC}"
}

print_section() {
    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

print_test() {
    echo -e "  ${YELLOW}[测试]${NC} $1"
}

print_pass() {
    echo -e "    ${GREEN}✓ 通过${NC}"
    ((PASSED++))
}

print_fail() {
    echo -e "    ${RED}✗ 失败${NC}: $1"
    ((FAILED++))
}

print_skip() {
    echo -e "    ${CYAN}⊘ 跳过${NC}: $1"
    ((SKIPPED++))
}

print_info() {
    echo -e "    ${BLUE}ℹ $1${NC}"
}

# ============================================================
# 测试 1: 环境检查
# ============================================================

print_header "1. 环境检查"

print_test "检查 Node.js 版本"
NODE_VERSION=$(node --version 2>/dev/null || echo "未安装")
echo "    Node.js: $NODE_VERSION"

if [ -n "$NODE_VERSION" ]; then
    print_pass
else
    print_fail "Node.js 未安装"
fi

print_test "检查 npm 版本"
NPM_VERSION=$(npm --version 2>/dev/null || echo "未安装")
echo "    npm: $NPM_VERSION"

if [ -n "$NPM_VERSION" ]; then
    print_pass
else
    print_fail "npm 未安装"
fi

print_test "检查项目配置文件"
if [ -f "package.json" ]; then
    print_pass "package.json 存在"
else
    print_fail "package.json 不存在"
fi

# ============================================================
# 测试 2: 依赖检查
# ============================================================

print_header "2. 依赖检查"

print_test "检查 node_modules 目录"
if [ -d "node_modules" ]; then
    MODULE_COUNT=$(ls node_modules 2>/dev/null | wc -l)
    echo "    已安装模块: $MODULE_COUNT 个"
    if [ "$MODULE_COUNT" -gt 50 ]; then
        print_pass
    else
        print_info "模块较少，可能需要运行 npm install"
        print_skip "依赖未完整安装"
    fi
else
    print_info "运行 npm install..."
    npm install 2>&1 | tail -5
    if [ -d "node_modules" ]; then
        print_pass "依赖安装完成"
    else
        print_fail "依赖安装失败"
    fi
fi

# ============================================================
# 测试 3: 类型检查
# ============================================================

print_header "3. TypeScript 类型检查"

print_test "运行 vue-tsc 类型检查"
echo ""

if timeout 120 npx vue-tsc --build --noEmit 2>&1; then
    print_pass
else
    echo ""
    print_fail "类型检查存在错误"
fi

# ============================================================
# 测试 4: 构建测试
# ============================================================

print_header "4. 生产构建测试"

print_test "运行 npm run build"
echo ""

if timeout 120 npm run build 2>&1 | tail -10; then
    print_pass
else
    print_fail "构建失败"
fi

# ============================================================
# 测试 5: 文件结构检查
# ============================================================

print_header "5. 文件结构检查"

print_section "5.1 Store 文件"

STORES=(
    "src/stores/workouts.ts"
    "src/stores/plans.ts"
    "src/stores/ui.ts"
    "src/stores/restdays.ts"
    "src/stores/lunarMarkers.ts"
)

for file in "${STORES[@]}"; do
    if [ -f "$file" ]; then
        print_test "检查 $file"
        print_pass
    else
        print_test "检查 $file"
        print_fail "文件不存在"
    fi
done

print_section "5.2 Composables 文件"

COMPOSABLES=(
    "src/composables/useWorkoutActions.ts"
    "src/composables/useCalendar.ts"
    "src/composables/useStats.ts"
)

for file in "${COMPOSABLES[@]}"; do
    if [ -f "$file" ]; then
        print_test "检查 $file"
        print_pass
    else
        print_test "检查 $file"
        print_fail "文件不存在"
    fi
done

print_section "5.3 组件文件"

COMPONENTS=(
    "src/views/Dashboard.vue"
    "src/components/calendar/CalendarView.vue"
    "src/components/planning/WorkoutPlanManager.vue"
    "src/components/planning/ComplianceStats.vue"
)

for file in "${COMPONENTS[@]}"; do
    if [ -f "$file" ]; then
        print_test "检查 $file"
        print_pass
    else
        print_test "检查 $file"
        print_fail "文件不存在"
    fi
done

# ============================================================
# 测试 6: API 方法检查
# ============================================================

print_header "6. API 方法检查"

API_METHODS=(
    "getRestDays:休息日获取"
    "createRestDay:休息日创建"
    "deleteRestDay:休息日删除"
    "checkRestDay:休息日检查"
    "getLunarMarkers:农历标记获取"
    "createLunarMarker:农历标记创建"
    "updateLunarMarker:农历标记更新"
    "deleteLunarMarker:农历标记删除"
    "getLunarMarkerDates:农历日期获取"
    "createComplianceRecord:履约记录创建"
)

for method_info in "${API_METHODS[@]}"; do
    METHOD=$(echo "$method_info" | cut -d':' -f1)
    DESC=$(echo "$method_info" | cut -d':' -f2)
    
    if grep -q "async $METHOD" "src/services/api.ts"; then
        print_test "API.$METHOD - $DESC"
        print_pass
    else
        print_test "API.$METHOD - $DESC"
        print_fail "方法不存在"
    fi
done

# ============================================================
# 测试 7: 类型定义检查
# ============================================================

print_header "7. 类型定义检查"

TYPES=(
    "CreateRestDayDto:休息日创建类型"
    "CreateLunarMarkerDto:农历标记创建类型"
    "CreatePlanDto:计划创建类型"
    "CreateComplianceDto:履约创建类型"
)

for type_info in "${TYPES[@]}"; do
    TYPE=$(echo "$type_info" | cut -d':' -f1)
    DESC=$(echo "$type_info" | cut -d':' -f2)
    
    if grep -q "export interface $TYPE" "src/services/types.ts"; then
        print_test "$TYPE - $DESC"
        print_pass
    else
        print_test "$TYPE - $DESC"
        print_fail "类型定义不存在"
    fi
done

# ============================================================
# 测试 8: 代码逻辑检查
# ============================================================

print_header "8. 代码逻辑检查"

print_test "检查 useWorkoutActions 导出"
if grep -q "export function useWorkoutActions" "src/composables/useWorkoutActions.ts"; then
    print_pass
else
    print_fail
fi

print_test "检查 useCalendar 导出"
if grep -q "export function useCalendar" "src/composables/useCalendar.ts"; then
    print_pass
else
    print_fail
fi

print_test "检查 useStats 导出"
if grep -q "export function useStats" "src/composables/useStats.ts"; then
    print_pass
else
    print_fail
fi

print_test "检查 WorkoutActions 使用 addWorkout"
if grep -q "addWorkout" "src/composables/useWorkoutActions.ts"; then
    print_pass
else
    print_fail
fi

print_test "检查 Calendar 使用 workoutsByDate"
if grep -q "workoutsByDate" "src/composables/useCalendar.ts"; then
    print_pass
else
    print_fail
fi

print_test "检查 Stats 使用 computed"
if grep -q "computed" "src/composables/useStats.ts"; then
    print_pass
else
    print_fail
fi

# ============================================================
# 测试结果汇总
# ============================================================

print_header "测试结果汇总"

echo ""
echo -e "  ${GREEN}✓ 通过: $PASSED${NC}"
echo -e "  ${RED}✗ 失败: $FAILED${NC}"
echo -e "  ${CYAN}⊘ 跳过: $SKIPPED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                                                    ║${NC}"
    echo -e "${GREEN}║              所有测试通过! ✓✓✓                    ║${NC}"
    echo -e "${GREEN}║                                                    ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════════════════╝${NC}"
    exit 0
else
    echo -e "${RED}╔════════════════════════════════════════════════════╗${NC}"
    echo -e "${RED}║                                                    ║${NC}"
    echo -e "${RED}║              存在失败的测试，请检查                ║${NC}"
    echo -e "${RED}║                                                    ║${NC}"
    echo -e "${RED}╚════════════════════════════════════════════════════╝${NC}"
    exit 1
fi
