# Admin Dashboard - Mock Data

## Current Status

The Admin Dashboard is **fully functional** and displays **mock data** for demonstration purposes.

### Mock Data Location

**Files with mock data:**
1. `hooks/useOrgSummary.ts` - Organizational summary mock data
2. `hooks/useDepartmentSummary.ts` - Department-wise summary mock data

### Mock Data Values

**Organizational Summary:**
- Total Employees: 150
- Total Departments: 8
- Present Today: 132 (88%)
- Absent Today: 18 (12%)
- Late Arrivals: 12
- Early Departures: 5
- Violations Today: 8
- Avg Worked Hours: 7.8h

**Department Breakdown:**
8 departments with varying metrics:
- Engineering (45 employees, 93% attendance)
- Sales (28 employees, 89% attendance)
- Marketing (18 employees, 89% attendance)
- Human Resources (12 employees, 92% attendance)
- Finance (15 employees, 93% attendance)
- Operations (22 employees, 82% attendance)
- Customer Support (20 employees, 95% attendance)
- Product (16 employees, 94% attendance)

### Backend Integration Required

**Edge Functions Needed:**
1. `POST /functions/v1/org-summary` - Returns OrganizationSummary
2. `POST /functions/v1/department-summary` - Returns DepartmentSummary[]

**Request Format:**
```json
{
  "date": "2025-11-28"  // YYYY-MM-DD format
}
```

### Removing Mock Data

Once backend is ready, remove the `MOCK_DATA` constants and `try-catch` fallback logic from:
1. `hooks/useOrgSummary.ts` (lines 16-26, 38-60)
2. `hooks/useDepartmentSummary.ts` (lines 16-102, 114-136)

The hooks will then throw errors properly when APIs fail, allowing TanStack Query's error handling to work as expected.

### Testing

Navigate to `/admin` (as Admin role) to see the fully populated dashboard with:
- 8 summary metric cards
- Department breakdown table with all departments
- Color-coded badges and visual indicators

---

**Note:** Console will show: `"Using mock data for org-summary (backend not ready)"` or `"Using mock data for department-summary (backend not ready)"` until backend Edge Functions are implemented.
