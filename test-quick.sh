#!/bin/bash

# ============================================================
# 前端快速测试脚本
# ============================================================

echo "========================================"
echo "  前端测试 - Fitness App"
echo "========================================"
echo ""

PASSED=0
FAILED=0

test_pass() {
    echo "✓ $1"
    ((PASSED++))
}

test_fail() {
    echo "✗ $1"
    ((FAILED++))
}

# 1. 类型检查
echo "1. TypeScript 类型检查..."
if npx vue-tsc --build --noEmit 2>&1 | grep -q "error"; then
    test_fail "TypeScript 类型检查"
else
    test_pass "TypeScript 类型检查"
fi

# 2. 构建测试
echo ""
echo "2. 生产构建..."
if npm run build 2>&1 | tail -3 | grep -q "built"; then
    test_pass "生产构建"
else
    test_fail "生产构建"
fi

# 3. Store 文件
echo ""
echo "3. Store 文件检查..."
[ -f "src/stores/workouts.ts" ] && test_pass "workouts.ts" || test_fail "workouts.ts"
[ -f "src/stores/plans.ts" ] && test_pass "plans.ts" || test_fail "plans.ts"
[ -f "src/stores/ui.ts" ] && test_pass "ui.ts" || test_fail "ui.ts"
[ -f "src/stores/restdays.ts" ] && test_pass "restdays.ts" || test_fail "restdays.ts"
[ -f "src/stores/lunarMarkers.ts" ] && test_pass "lunarMarkers.ts" || test_fail "lunarMarkers.ts"

# 4. Composables 文件
echo ""
echo "4. Composables 文件检查..."
[ -f "src/composables/useWorkoutActions.ts" ] && test_pass "useWorkoutActions.ts" || test_fail "useWorkoutActions.ts"
[ -f "src/composables/useCalendar.ts" ] && test_pass "useCalendar.ts" || test_fail "useCalendar.ts"
[ -f "src/composables/useStats.ts" ] && test_pass "useStats.ts" || test_fail "useStats.ts"

# 5. API 方法
echo ""
echo "5. API 方法检查..."
grep -q "async getRestDays" src/services/api.ts && test_pass "getRestDays" || test_fail "getRestDays"
grep -q "async createRestDay" src/services/api.ts && test_pass "createRestDay" || test_fail "createRestDay"
grep -q "async getLunarMarkers" src/services/api.ts && test_pass "getLunarMarkers" || test_fail "getLunarMarkers"
grep -q "async createLunarMarker" src/services/api.ts && test_pass "createLunarMarker" || test_fail "createLunarMarker"

# 6. 类型定义
echo ""
echo "6. 类型定义检查..."
grep -q "export interface CreateRestDayDto" src/services/types.ts && test_pass "CreateRestDayDto" || test_fail "CreateRestDayDto"
grep -q "export interface CreateLunarMarkerDto" src/services/types.ts && test_pass "CreateLunarMarkerDto" || test_fail "CreateLunarMarkerDto"

# 结果汇总
echo ""
echo "========================================"
echo "  测试结果"
echo "========================================"
echo "通过: $PASSED"
echo "失败: $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo "✓ 所有测试通过!"
    exit 0
else
    echo "✗ 存在失败的测试"
    exit 1
fi
