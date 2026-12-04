# Technula EduFlow — Navigation Regression Testing Report

**Total Checks:** 59 | **Passed:** 59 | **Failed:** 0

| Test ID | Role | Parent Menu | Submenu | Expected | Status | Errors |
|---|---|---|---|---|---|---|
| NAV-ADM-01 | Admin | Overview | Admin Dashboard | Alpha Academy | **PASS** | None |
| NAV-ADM-02 | Admin | Overview | Risk Center | Risk | **PASS** | None |
| NAV-ADM-03 | Admin | Students | Student Directory | Rohan Gupta | **PASS** | None |
| NAV-ADM-04 | Admin | Students | Bulk Student Upload | Upload | **PASS** | None |
| NAV-ADM-05 | Admin | Students | Parent Links & Verification | Parent | **PASS** | None |
| NAV-ADM-06 | Admin | Students | Certificates & TC | Certificate | **PASS** | None |
| NAV-ADM-07 | Admin | Faculty & Staff | Faculty & Assignments | Faculty | **PASS** | None |
| NAV-ADM-08 | Admin | Faculty & Staff | Staff & Permissions | Staff | **PASS** | None |
| NAV-ADM-09 | Admin | Academics | Curriculum, Exams & Marks | Exam | **PASS** | None |
| NAV-ADM-10 | Admin | Academics | Exam Datesheets | Datesheet | **PASS** | None |
| NAV-ADM-11 | Admin | Academics | Class Timetable | Timetable | **PASS** | None |
| NAV-ADM-12 | Admin | Academics | Exam Sheets (OCR) | Sheet | **PASS** | None |
| NAV-ADM-13 | Admin | Academics | School Almanac | Almanac | **PASS** | None |
| NAV-ADM-14 | Admin | Academics | Holiday Calendar | Holiday | **PASS** | None |
| NAV-ADM-15 | Admin | Fees | Fees | Total Expected Fees | **PASS** | None |
| NAV-ADM-16 | Admin | Operations | PTC Meetings | PTC | **PASS** | None |
| NAV-ADM-17 | Admin | Operations | Notices & Circulars | Notice | **PASS** | None |
| NAV-ADM-18 | Admin | Operations | Support Tickets | Ticket | **PASS** | None |
| NAV-ADM-19 | Admin | Operations | Gate Pass Approvals | Gate Pass | **PASS** | None |
| NAV-ADM-20 | Admin | Operations | Gate Scanner | Scanner | **PASS** | None |
| NAV-ADM-21 | Admin | Operations | Campus Visitor Log | Visitor | **PASS** | None |
| NAV-ADM-22 | Admin | Operations | School Calendar | Calendar | **PASS** | None |
| NAV-ADM-23 | Admin | Operations | Campus Activities | Activit | **PASS** | None |
| NAV-ADM-24 | Admin | Operations | Photo Gallery | Gallery | **PASS** | None |
| NAV-ADM-25 | Admin | School Settings | School Profile & Academic Year | Profile | **PASS** | None |
| NAV-ADM-26 | Admin | School Settings | White-Label Branding | White-Label School Identity | **PASS** | None |
| NAV-ADM-27 | Admin | School Settings | SaaS Plan & Billing | Plan | **PASS** | None |
| NAV-EDGE-01 | Admin | Keyboard | Escape closes menu | 0 open items | **PASS** | None |
| NAV-HOVER-ADM | Admin | Hover | Academics -> Exam Datesheets via mouse hover | Datesheet | **PASS** | None |
| NAV-EDGE-OUT | Admin | OutsideClick | Click outside closes menu | Closed | **PASS** | None |
| NAV-EDGE-02 | Admin | Refresh | Hash persistence on reload | Fees loaded | **PASS** | None |
| NAV-EDGE-03 | Admin | History | Browser Back | No crash | **PASS** | None |
| NAV-RESP-01 | Admin | Responsive | 390px no horizontal overflow | No overflow | **PASS** | None |
| NAV-PRI-01 | Principal | Overview | Admin Dashboard | Alpha Academy | **PASS** | None |
| NAV-TCH-00 | ClassTeacher | Layout | No duplicate 2-row grid / bottom bar | Removed | **PASS** | None |
| NAV-TCH-SCOPE | ClassTeacher | Attendance | Dropdown shows only 2 items | 2 items | **PASS** | count=2 |
| NAV-TCH-01 | ClassTeacher | Overview | Today's Schedule | Schedule | **PASS** | hash=#teacher_attendance:schedule  |
| NAV-TCH-02 | ClassTeacher | Overview | Teacher Workspace | Welcome | **PASS** | hash=#teacher_attendance:workspace  |
| NAV-TCH-03 | ClassTeacher | Attendance | Daily Attendance | Attendance | **PASS** | hash=#teacher_attendance:attendance  |
| NAV-TCH-04 | ClassTeacher | Attendance | Leave Requests | Leave | **PASS** | hash=#teacher_attendance:leaves  |
| NAV-TCH-05 | ClassTeacher | Classroom | Class Diary | Diary | **PASS** | hash=#teacher_attendance:diary  |
| NAV-TCH-06 | ClassTeacher | Classroom | Homework Diary | Homework | **PASS** | hash=#teacher_attendance:homework  |
| NAV-TCH-07 | ClassTeacher | Examinations | Datesheet | Datesheet | **PASS** | hash=#teacher_attendance:datesheet  |
| NAV-TCH-08 | ClassTeacher | Examinations | Gradebook & Marks | Enter Marks | **PASS** | hash=#teacher_marks:marks  |
| NAV-TCH-09 | ClassTeacher | Examinations | Exam Results | Result | **PASS** | hash=#teacher_attendance:results  |
| NAV-TCH-10 | ClassTeacher | Examinations | Evaluation Remarks | Remark | **PASS** | hash=#teacher_attendance:feedback  |
| NAV-TCH-11 | ClassTeacher | Examinations | Scan Sheets | Sheet | **PASS** | hash=#exam_sheets  |
| NAV-TCH-12 | ClassTeacher | Analytics | AI Analytics | Average Performance | **PASS** | hash=#teacher_attendance:insights  |
| NAV-TCH-13 | ClassTeacher | Analytics | Risk Cases | Risk | **PASS** | hash=#risk_cases  |
| NAV-TCH-14 | ClassTeacher | Communication | Parent Messages | Message | **PASS** | hash=#teacher_attendance:messages  |
| NAV-TCH-15 | ClassTeacher | Communication | PTC Schedule | PTC | **PASS** | hash=#ptc_admin  |
| NAV-TCH-16 | ClassTeacher | Communication | Notices | Notice | **PASS** | hash=#announcements  |
| NAV-TCH-17 | ClassTeacher | Operations | Activities | Activit | **PASS** | hash=#teacher_attendance:activities  |
| NAV-TCH-18 | ClassTeacher | Operations | School Gallery | Gallery | **PASS** | hash=#teacher_attendance:gallery  |
| NAV-TCH-19 | ClassTeacher | Operations | Class Gate Pass | Gate Pass | **PASS** | hash=#teacher_attendance:gatepass  |
| NAV-HOVER-TCH | ClassTeacher | Hover | Examinations -> Gradebook & Marks via mouse hover | Enter Marks | **PASS** | None |
| NAV-TCH-20 | ClassTeacher | Contextual | View Detailed Marks -> Gradebook | Enter Marks | **PASS** | None |
| NAV-ST-01 | SubjectTeacher | RBAC | Admin-only menus hidden | Hidden | **PASS** | None |
| NAV-ST-02 | SubjectTeacher | Examinations | Gradebook & Marks | Enter Marks | **PASS** | None |