#!/bin/bash

set -e

API_BASE="${API_BASE:-http://localhost:8787}"

echo "=== Fitness App Backend Tests ==="
echo ""

PASSWORD="admin123"
TOKEN=""

echo "1. Testing login..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"password\": \"$PASSWORD\"}")
echo "Login response: $LOGIN_RESPONSE"
TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo ""

if [ -z "$TOKEN" ]; then
  echo "Failed to get token. Exiting."
  exit 1
fi

echo "Token: ${TOKEN:0:20}..."
echo ""

echo "=== Workout Types Tests ==="
echo ""

echo "2. Getting workout types..."
curl -s -X GET "$API_BASE/api/workout-types" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool 2>/dev/null || echo "Failed to parse JSON"
echo ""

echo "3. Creating custom workout type..."
curl -s -X POST "$API_BASE/api/workout-types" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "登山", "icon": "⛰️", "color": "#228B22", "category": "cardio", "sortOrder": 9}' | python3 -m json.tool 2>/dev/null || echo "Failed to parse JSON"
echo ""

WORKOUT_TYPE_ID=$(curl -s -X GET "$API_BASE/api/workout-types" \
  -H "Authorization: Bearer $TOKEN" | python3 -c "import sys,json; d=json.load(sys.stdin); t=next((x for x in d if x['name']=='登山'), None); print(t['id'] if t else '')" 2>/dev/null)
echo "Created workout type ID: $WORKOUT_TYPE_ID"
echo ""

if [ -n "$WORKOUT_TYPE_ID" ]; then
  echo "4. Updating workout type..."
  curl -s -X PUT "$API_BASE/api/workout-types/$WORKOUT_TYPE_ID" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"name": "徒步登山", "color": "#32CD32"}' | python3 -m json.tool 2>/dev/null || echo "Failed to parse JSON"
  echo ""
fi

echo "=== Workout Tests ==="
echo ""

echo "5. Getting workouts..."
curl -s -X GET "$API_BASE/api/workouts" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool 2>/dev/null || echo "Empty or failed"
echo ""

echo "=== Migration Test ==="
echo ""

echo "6. Running migration..."
curl -s -X POST "$API_BASE/api/migration/run" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool 2>/dev/null || echo "Migration may already be done"
echo ""

echo "7. Getting workout types after migration..."
curl -s -X GET "$API_BASE/api/workout-types" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool 2>/dev/null || echo "Failed to parse JSON"
echo ""

echo "8. Getting workouts after migration..."
curl -s -X GET "$API_BASE/api/workouts" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool 2>/dev/null || echo "Empty or failed"
echo ""

if [ -n "$WORKOUT_TYPE_ID" ]; then
  echo "9. Deleting custom workout type..."
  curl -s -X DELETE "$API_BASE/api/workout-types/$WORKOUT_TYPE_ID" \
    -H "Authorization: Bearer $TOKEN" -w "%{http_code}" -o /dev/null
  echo " (HTTP status)"
  echo ""
fi

echo "=== Tests Complete ==="
