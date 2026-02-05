# Fitness App Backend Test Suite

## Quick Start

```bash
# Run all tests on default port 8800
bash test-backend.sh

# Run tests on custom port
bash test-backend.sh 8080
```

## Test Coverage

### 1. Authentication
- Login with valid password
- Token validation

### 2. Workout Types CRUD
| Test | Description | Expected Result |
|------|-------------|-----------------|
| Get Types | Retrieve all workout types | Returns 8 default + custom types |
| Create Type | Add new custom type | Returns created type with ID |
| Update Type | Modify type name/color | Returns updated type |
| Delete Unused | Remove custom type with no workouts | HTTP 204 Success |
| Delete Used | Remove custom type with workouts | HTTP 400 + error message |
| Delete Default | Remove system default type | HTTP 400 + error message |

### 3. Workouts CRUD
| Test | Description | Expected Result |
|------|-------------|-----------------|
| Create with type_id | Save workout with custom type | `workout_type_id` saved correctly |
| Query workout | Fetch workout details | Returns `workout_type_id` |
| Update workout | Modify workout and type_id | Changes applied |
| Create legacy | Save workout with string type | Works (backward compatible) |
| Delete workout | Remove workout record | HTTP 204 Success |

### 4. Integration Tests
- Verify `workout_type_id` is persisted in database
- Verify referential integrity (cannot delete used type)
- Verify fallback to legacy types when type_id not set

## Test Flow

```
1. Login → Get Token
2. Get Types → Verify defaults exist
3. Create Custom Type → Get Type ID
4. Create Workout with type_id → Verify persistence
5. Query Workout → Verify type_id returned
6. Update Workout → Test type_id update
7. Try Delete Used Type → Verify protection
8. Create Unused Type → Get new Type ID
9. Delete Unused Type → Verify success
10. Try Delete Default Type → Verify protection
11. Update Type → Test modification
12. Create Legacy Workout → Test backward compatibility
13. Get All Workouts → Verify data
14. Delete Workout → Cleanup
```

## Environment Requirements

- Node.js 18+
- Cloudflare Wrangler CLI
- Local D1 Database (initialized)

## Port Configuration

Default port: `8800`
Can be changed: `bash test-backend.sh [port]`

## Expected Test Output

```
==============================================
     Fitness App Backend Test Suite
==============================================

========================================
Test 1: Login
========================================

✓ Login successful
Token obtained: xxxxxxxx...

========================================
Test 2: Get Workout Types
========================================

✓ Found 8 default workout types
...
========================================
Summary
========================================

All tests passed!

Test Results:
  - Authentication: ✓
  - CRUD Workout Types: ✓
  - CRUD Workouts: ✓
  - workout_type_id Saving: ✓
  - Delete Protection: ✓
  - Legacy Type Support: ✓
```

## Troubleshooting

### Server won't start
```bash
# Kill existing processes
pkill -9 -f "wrangler"

# Clear cache
rm -rf .wrangler/state/v3/d1/miniflare-*

# Retry
bash test-backend.sh
```

### Database errors
```bash
# Reset local database
rm -rf .wrangler/state/v3/d1/miniflare-*
```

### Port in use
```bash
# Use different port
bash test-backend.sh 8801
```
