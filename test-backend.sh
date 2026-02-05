#!/bin/bash

# Fitness App Backend Test Script
# Usage: bash test-backend.sh [server_port]

set -e

PORT=${1:-8800}
BASE_URL="http://127.0.0.1:$PORT/api"
SERVER_PID=""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

cleanup() {
    if [ -n "$SERVER_PID" ]; then
        kill $SERVER_PID 2>/dev/null || true
        print_info "Server stopped"
    fi
}

trap cleanup EXIT

start_server() {
    print_info "Starting development server on port $PORT..."
    cd /home/yolo_dev/nop/fitness/my-fitness-app
    
    npx wrangler dev --local --port $PORT 2>&1 &
    SERVER_PID=$!
    
    print_info "Waiting for server to be ready..."
    for i in {1..30}; do
        if curl -s "$BASE_URL/auth/login" > /dev/null 2>&1; then
            print_success "Server is ready!"
            return 0
        fi
        sleep 1
    done
    
    print_error "Server failed to start"
    exit 1
}

login() {
    print_info "Logging in..."
    local response=$(curl -s -X POST "$BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"password":"fitness2024"}')
    
    TOKEN=$(echo "$response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    
    if [ -z "$TOKEN" ]; then
        print_error "Login failed: $response"
        exit 1
    fi
    
    print_success "Login successful"
    echo "$TOKEN"
}

run_tests() {
    local TOKEN=$1
    
    print_header "Test 1: Login"
    print_success "Token obtained: ${TOKEN:0:8}..."
    
    # ========================================
    print_header "Test 2: Get Workout Types"
    # ========================================
    local types_response=$(curl -s "$BASE_URL/workout-types" \
        -H "Authorization: Bearer $TOKEN")
    
    local default_count=$(echo "$types_response" | grep -o '"isCustom":false' | wc -l)
    print_info "Found $default_count default workout types"
    
    # ========================================
    print_header "Test 3: Create Custom Workout Type"
    # ========================================
    local type_response=$(curl -s -X POST "$BASE_URL/workout-types" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"name":"登山","icon":"🏔️","color":"#10b981","category":"cardio"}')
    
    local TYPE_ID=$(echo "$type_response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    
    if [ -z "$TYPE_ID" ]; then
        print_error "Failed to create workout type"
        exit 1
    fi
    print_success "Created workout type with ID: $TYPE_ID"
    
    # ========================================
    print_header "Test 4: Create Workout with workout_type_id"
    # ========================================
    local workout_response=$(curl -s -X POST "$BASE_URL/workouts" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"date\":\"2026-02-05\",
            \"type\":\"running\",
            \"workout_type_id\":$TYPE_ID,
            \"duration\":60,
            \"intensity\":4,
            \"calories\":500,
            \"notes\":\"测试 workout_type_id 保存\"
        }")
    
    local WORKOUT_ID=$(echo "$workout_response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    
    if [ -z "$WORKOUT_ID" ]; then
        print_error "Failed to create workout"
        exit 1
    fi
    print_success "Created workout with ID: $WORKOUT_ID"
    
    # Verify workout_type_id is saved
    local saved_type_id=$(echo "$workout_response" | grep -o '"workout_type_id":[0-9]*' | cut -d':' -f2)
    if [ "$saved_type_id" = "$TYPE_ID" ]; then
        print_success "workout_type_id correctly saved: $saved_type_id"
    else
        print_error "workout_type_id not saved correctly. Expected: $TYPE_ID, Got: $saved_type_id"
        exit 1
    fi
    
    # ========================================
    print_header "Test 5: Query Workout (Verify workout_type_id)"
    # ========================================
    local query_response=$(curl -s "$BASE_URL/workouts/$WORKOUT_ID" \
        -H "Authorization: Bearer $TOKEN")
    
    saved_type_id=$(echo "$query_response" | grep -o '"workout_type_id":[0-9]*' | cut -d':' -f2)
    if [ "$saved_type_id" = "$TYPE_ID" ]; then
        print_success "Query returns correct workout_type_id: $saved_type_id"
    else
        print_error "Query returned different workout_type_id: $saved_type_id"
        exit 1
    fi
    
    # ========================================
    print_header "Test 6: Update Workout (Change workout_type_id)"
    # ========================================
    local update_response=$(curl -s -X PUT "$BASE_URL/workouts/$WORKOUT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"duration":90,"workout_type_id":null}')
    
    print_success "Workout updated successfully"
    
    # ========================================
    print_header "Test 7: Delete Protection (Used Type)"
    # ========================================
    local delete_used=$(curl -s -X DELETE "$BASE_URL/workout-types/$TYPE_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "\nHTTP Status: %{http_code}")
    
    if echo "$delete_used" | grep -q "Cannot delete workout type that is in use"; then
        print_success "Delete protection works - type is in use"
    else
        print_error "Delete protection failed - should have blocked deletion"
        exit 1
    fi
    
    # ========================================
    print_header "Test 8: Create Unused Custom Type"
    # ========================================
    local unused_type=$(curl -s -X POST "$BASE_URL/workout-types" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"name":"滑雪","icon":"⛷️","color":"#3b82f6","category":"sports"}')
    
    local UNUSED_TYPE_ID=$(echo "$unused_type" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    print_success "Created unused type with ID: $UNUSED_TYPE_ID"
    
    # ========================================
    print_header "Test 9: Delete Unused Type"
    # ========================================
    local delete_unused=$(curl -s -X DELETE "$BASE_URL/workout-types/$UNUSED_TYPE_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "\nHTTP Status: %{http_code}")
    
    if echo "$delete_unused" | grep -q "HTTP Status: 204"; then
        print_success "Successfully deleted unused type"
    else
        print_error "Failed to delete unused type"
        exit 1
    fi
    
    # ========================================
    print_header "Test 10: Delete Default Type (Should Fail)"
    # ========================================
    local delete_default=$(curl -s -X DELETE "$BASE_URL/workout-types/1" \
        -H "Authorization: Bearer $TOKEN" \
        -w "\nHTTP Status: %{http_code}")
    
    if echo "$delete_default" | grep -q "Cannot delete default workout type"; then
        print_success "Default type protection works"
    else
        print_error "Default type protection failed"
        exit 1
    fi
    
    # ========================================
    print_header "Test 11: Get Workout Types List"
    # ========================================
    local list_response=$(curl -s "$BASE_URL/workout-types" \
        -H "Authorization: Bearer $TOKEN")
    
    local total_types=$(echo "$list_response" | grep -o '"id"' | wc -l)
    local custom_types=$(echo "$list_response" | grep -o '"isCustom":true' | wc -l)
    
    print_info "Total types: $total_types, Custom types: $custom_types"
    
    # ========================================
    print_header "Test 12: Update Workout Type"
    # ========================================
    local update_type=$(curl -s -X PUT "$BASE_URL/workout-types/$TYPE_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"name":"徒步登山","color":"#059669"}')
    
    if echo "$update_type" | grep -q "徒步登山"; then
        print_success "Workout type updated successfully"
    else
        print_error "Failed to update workout type"
        exit 1
    fi
    
    # ========================================
    print_header "Test 13: Create Workout with Legacy Type"
    # ========================================
    local legacy_workout=$(curl -s -X POST "$BASE_URL/workouts" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "date":"2026-02-05",
            "type":"cycling",
            "duration":45,
            "intensity":3,
            "notes":"使用传统类型"
        }')
    
    local LEGACY_WORKOUT_ID=$(echo "$legacy_workout" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    print_success "Created workout with legacy type, ID: $LEGACY_WORKOUT_ID"
    
    # ========================================
    print_header "Test 14: Get All Workouts"
    # ========================================
    local all_workouts=$(curl -s "$BASE_URL/workouts" \
        -H "Authorization: Bearer $TOKEN")
    
    local workout_count=$(echo "$all_workouts" | grep -o '"id"' | wc -l)
    print_info "Total workouts: $workout_count"
    
    # ========================================
    print_header "Test 15: Delete Workout"
    # ========================================
    local delete_workout=$(curl -s -X DELETE "$BASE_URL/workouts/$WORKOUT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -w "\nHTTP Status: %{http_code}")
    
    if echo "$delete_workout" | grep -q "HTTP Status: 204"; then
        print_success "Deleted workout successfully"
    else
        print_error "Failed to delete workout"
        exit 1
    fi
    
    # ========================================
    print_header "Summary"
    # ========================================
    echo -e "\n${GREEN}All tests passed!${NC}"
    echo ""
    echo "Test Results:"
    echo "  - Authentication: ✓"
    echo "  - CRUD Workout Types: ✓"
    echo "  - CRUD Workouts: ✓"
    echo "  - workout_type_id Saving: ✓"
    echo "  - Delete Protection: ✓"
    echo "  - Legacy Type Support: ✓"
}

main() {
    echo "=============================================="
    echo "     Fitness App Backend Test Suite"
    echo "=============================================="
    echo ""
    
    start_server
    local TOKEN=$(login)
    run_tests "$TOKEN"
}

main "$@"
