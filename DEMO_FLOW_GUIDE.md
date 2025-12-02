# ARY Tech HRMS - Complete Demo Flow Guide

## 📋 Overview

Complete demo environment with pre-seeded data for all 3 roles. Open 3 browser tabs simultaneously.

---

## 🔐 Demo Accounts (All Ready to Use)

| Role | Email | Password | Tab |
|------|-------|----------|-----|
| **Admin** | `final@arytech.com` | `Test@1234` | Tab 1 |
| **Approver** | `approver@arytech.com` | `Test@1234` | Tab 2 |
| **Employee** | `employee@arytech.com` | `Test@1234` | Tab 3 |

---

## 📊 Pre-Seeded Demo Data Summary

### Employees (8 total)
| ID | Name | Email | Team | Role |
|----|------|-------|------|------|
| 5 | Usman Tariq | final@arytech.com | Engineering | Admin, Employee |
| 9 | Approver User | approver@arytech.com | Engineering | Approver, Employee |
| 14 | Test Employee | employee@arytech.com | Engineering | Employee |

### Reporting Structure
- **Test Employee (14)** → Reports to → **Approver User (9)**

### Attendance Events (37 total)
**Test Employee History (Nov 18 - Nov 28):**
| Date | Check-In | Check-Out | Status |
|------|----------|-----------|--------|
| Nov 18 (Mon) | 9:05 AM | 6:15 PM | ✅ OK |
| Nov 19 (Tue) | 8:55 AM | 6:30 PM | ✅ OK |
| Nov 20 (Wed) | 9:10 AM | 6:00 PM | ✅ OK |
| Nov 21 (Thu) | 9:00 AM | 6:45 PM | ✅ OK |
| Nov 22 (Fri) | 9:15 AM | 5:30 PM | ✅ OK |
| Nov 25 (Mon) | 10:30 AM | 7:00 PM | ⚠️ Late Check-in |
| Nov 26 (Tue) | 9:00 AM | 3:00 PM | ⚠️ Early Checkout (6hrs) |
| Nov 27 (Wed) | 9:05 AM | 6:10 PM | ✅ OK |
| Nov 28 (Thu) | 9:00 AM | ❌ Missing | 🔴 PENDING Request |
| Nov 29 (Fri) | - | - | 🔴 NO_ATTENDANCE |

### Missing Entry Requests (3 total)
| ID | Employee | Date | Type | Time | Status | Action |
|----|----------|------|------|------|--------|--------|
| 30 | Test Employee | Nov 28 | CHECK_OUT | 6:30 PM | **🟡 PENDING** | Approver can approve |
| 31 | Test Employee | Nov 15 | CHECK_IN | 9:00 AM | ✅ APPROVED | Historical |
| 32 | Test Employee | Nov 10 | CHECK_IN | 8:00 AM | ❌ REJECTED | Historical |

### Exception Days (7 total)
| Date | Type | Description |
|------|------|-------------|
| Nov 9 | HOLIDAY | Iqbal Day |
| Dec 6 | WEEKEND | Saturday |
| Dec 7 | WEEKEND | Sunday |
| Dec 25 | HOLIDAY | Christmas Day |
| Dec 31 | HALF_DAY | New Year Eve |
| Jan 1 | HOLIDAY | New Year Day |
| Mar 23 | HOLIDAY | Pakistan Day |

### Attendance Policies (3 total)
| Policy | Required Hours | Core Hours | Default |
|--------|---------------|------------|---------|
| Engineering Flexible | 8.5 hrs | 12:00-17:00 | ✅ Yes |
| Standard 9hr Policy | 9 hrs | 11:00-17:00 | No |
| Part-Time 4hr Policy | 4 hrs | 11:00-14:00 | No |

---

## 🎬 DEMO FLOW - Tab by Tab

### 🟢 TAB 1: ADMIN (`final@arytech.com`)

#### 1.1 Login & Dashboard
```
URL: http://localhost:3000/login
→ Redirects to: /admin
```

**What you'll see:**
- Organization summary dashboard
- Total employees: 8
- Department breakdown (Engineering, HR)
- Attendance statistics for the organization

#### 1.2 Employee Management
**Navigate to: Employees**

**Show:**
- List of all 8 employees
- Filter by team (Engineering / HR)
- Search by name/email
- View employee details

**Demo Action - Create New Employee:**
1. Click "Add Employee"
2. Fill: Name=`New Hire`, Email=`newhire@arytech.com`, Team=`Engineering`, Job=`Software Engineer`
3. Save → Shows in list

**Demo Action - Manage Roles:**
1. Click on any employee
2. Show role assignment (Employee, Approver, Admin checkboxes)

#### 1.3 Reporting Structure
**Navigate to: Reporting Structure**

**Show:**
- Who reports to whom
- Test Employee → Approver User
- Can reassign approvers here

#### 1.4 Exception Days Management
**Navigate to: Exception Days**

**Show existing:**
- Christmas Day (Dec 25) - HOLIDAY
- New Year Eve (Dec 31) - HALF_DAY
- Pakistan Day (Mar 23) - HOLIDAY

**Demo Action - Add Holiday:**
1. Click "Add Exception Day"
2. Date: Dec 24, Type: HOLIDAY, Desc: "Christmas Eve"
3. Save

#### 1.5 Attendance Policies
**Navigate to: Policies**

**Show:**
- 3 policies configured
- Engineering Flexible (default) - 8.5 hrs, core 12:00-17:00
- Standard 9hr - 9 hrs, core 11:00-17:00
- Part-Time - 4 hrs

**Demo Action - Edit Policy:**
1. Click "Edit" on Engineering Flexible
2. Show configurable fields
3. Cancel (or save changes)

#### 1.6 Team Management
**Navigate to: Teams**

**Show:**
- Engineering team
- Human Resources team
- Each team has default policy assigned

---

### 🟡 TAB 2: APPROVER (`approver@arytech.com`)

#### 2.1 Login & Dashboard
```
URL: http://localhost:3000/login
→ Redirects to: /approver
```

**What you'll see:**
- Pending requests count: **1**
- Team members list (Test Employee reports to this approver)
- Quick stats

#### 2.2 Pending Requests (MAIN DEMO)
**Already visible on dashboard!**

**Show PENDING Request:**
```
Employee: Test Employee
Date: Nov 28, 2025
Type: CHECK_OUT
Requested Time: 6:30 PM
Reason: "Forgot to check out - was rushing to catch the bus"
Status: 🟡 PENDING
```

**Demo Action - APPROVE:**
1. Click "Approve" button
2. Confirmation appears
3. Request moves to Approved
4. AttendanceEvent is created for Nov 28 6:30 PM checkout

#### 2.3 Request History
**Show tabs/filters:**
- All Requests
- Approved (shows request #31)
- Rejected (shows request #32)

**Rejected Request Example:**
```
Request #32: Nov 10 CHECK_IN at 8:00 AM
Reason given: "Claimed early arrival but no badge swipe"
Status: ❌ REJECTED
```

#### 2.4 Team Overview
**Show:**
- List of direct reports
- Their recent attendance status
- Quick view of who's checked in today

---

### 🔵 TAB 3: EMPLOYEE (`employee@arytech.com`)

#### 3.1 Login & Dashboard
```
URL: http://localhost:3000/login
→ Redirects to: /employee
```

**What you'll see (Today - Dec 2):**
- Status: `NO_ATTENDANCE` (clean slate for demo)
- Check-In button visible
- Duration: 0h 0m

#### 3.2 Live Check-In Demo
**Demo Action:**
1. Click "Check In" button
2. ✅ Status changes to "Checked In"
3. Duration timer starts counting
4. Last Activity shows current time

#### 3.3 Attendance History
**Navigate to: History/Summary**

**Show calendar/table with:**
| Date | Status | Duration |
|------|--------|----------|
| Nov 28 | Missing Checkout | 9h (pending) |
| Nov 27 | ✅ OK | 9h 5m |
| Nov 26 | ⚠️ Short Day | 6h 0m |
| Nov 25 | ⚠️ Late | 8h 30m |
| Nov 22 | ✅ OK | 8h 15m |
| ... | ... | ... |

#### 3.4 Missing Entry Request
**Demo Action - Submit New Request:**
1. Click "Request Missing Entry"
2. Fill:
   - Type: CHECK_OUT
   - Date: Nov 29
   - Time: 18:00
   - Reason: "Left early for doctor appointment, forgot to checkout"
3. Submit
4. Shows in "My Requests" as PENDING

#### 3.5 My Requests Tab
**Show:**
- Pending: New request just created
- Approved: Nov 15 CHECK_IN (historical)
- Rejected: Nov 10 CHECK_IN (with reason shown)

#### 3.6 Check-Out Demo
**After Check-In earlier:**
1. Click "Check Out" button
2. Duration shows total time worked
3. Status: ✅ Complete

---

## 🔄 LIVE INTERACTION DEMO

### Scenario: Real-time Approval Flow

**Setup:** Have all 3 tabs open side by side

1. **TAB 3 (Employee):** Submit missing entry request
2. **TAB 2 (Approver):** Refresh → New pending request appears
3. **TAB 2 (Approver):** Click Approve
4. **TAB 3 (Employee):** Refresh → Request status = APPROVED, Attendance updated

### Scenario: Rejection Flow

1. **TAB 3 (Employee):** Submit another request
2. **TAB 2 (Approver):** Click Reject, enter reason
3. **TAB 3 (Employee):** See rejected request with reason

---

## 🛠 Quick Reset Commands

```sql
-- Reset only Test Employee (14) data for fresh demo
DELETE FROM "AttendanceEvents" WHERE employee_id = 14;
DELETE FROM "MissingEntryRequests" WHERE employee_id = 14;

-- Re-run the seeding script to restore demo data
```

---

## ✅ Pre-Demo Checklist

- [x] Database seeded with demo data
- [x] 3 user accounts ready (admin, approver, employee)
- [x] Test Employee has pending request for approver
- [x] Historical approved/rejected requests exist
- [x] 2 weeks of attendance history seeded
- [x] Exception days configured
- [x] Policies configured
- [ ] Frontend running (`npm run dev`)
- [ ] 3 browser tabs ready
- [ ] Today/Yesterday/Tomorrow are CLEAN for live demo

---

## 📝 Key Demo Points

1. **Admin:** Full control over employees, policies, teams, exception days
2. **Approver:** Approve/reject requests from direct reports
3. **Employee:** Check in/out, view history, request missing entries
4. **Real-time:** Approval immediately creates attendance event
5. **Timezone:** All times in PKT (Pakistan Standard Time)
6. **Weekends:** Sat/Sun automatically show as WEEKEND status
7. **Exception Days:** Holidays override normal attendance requirements
