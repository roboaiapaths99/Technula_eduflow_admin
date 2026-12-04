# Technula EduFlow — Old-to-New Navigation Mapping

## 1. Admin & Principal Navigation
Previously split across `Navbar.jsx` (8 top-level buttons) AND a second category+pill bar inside `AdminDashboard.jsx` (7 categories + 20 sub-tabs). Now unified into **7 logical horizontal topbar menus** in `Navbar.jsx`:

| New Topbar Group | New Submenu Item | Old Location (`App.jsx` / `AdminDashboard.jsx`) | Destination (`activeTab` : `adminSubTab`) |
|---|---|---|---|
| **Overview** | Admin Dashboard | Navbar `Admin Dashboard` -> `home` | `admin_overview` : `home` |
| **Overview** | Risk Center | Navbar `Risk Center` | `risk_cases` |
| **Students** | Student Directory | Admin `Students` -> `students` | `admin_overview` : `students` |
| **Students** | Bulk Student Upload | Admin `Students` -> `bulk_upload` | `admin_overview` : `bulk_upload` |
| **Students** | Parent Links & Verification | Admin `Students` -> `profile_reviews` | `admin_overview` : `profile_reviews` |
| **Students** | Certificates & TC | Navbar `Certificates & TC` | `certificates` |
| **Faculty & Staff** | Faculty Directory & Assignments | Admin `Faculty & Staff` -> `faculty` | `admin_overview` : `faculty` |
| **Faculty & Staff** | Staff & Feature Permissions | Admin `Faculty & Staff` -> `staff` | `admin_overview` : `staff` |
| **Academics** | Curriculum, Exams & Marks | Admin `Academics` -> `academics` | `admin_overview` : `academics` |
| **Academics** | Exam Datesheets | Admin `Academics` -> `datesheets` | `admin_overview` : `datesheets` |
| **Academics** | Class Timetable | Admin `Academics` -> `timetable` | `admin_overview` : `timetable` |
| **Academics** | Exam Sheets (OCR) | Navbar `Exam Sheets` | `exam_sheets` |
| **Academics** | School Almanac & Handbooks | Admin `Academics` -> `almanac` | `admin_overview` : `almanac` |
| **Academics** | Holiday Calendar | Admin `Academics` -> `holidays` | `admin_overview` : `holidays` |
| **Fees** | Fee Management & Cashier POS | Admin `Fee Counter` -> `fees` | `admin_overview` : `fees` |
| **Operations** | PTC Meetings | Navbar `PTC Meetings` | `ptc_admin` |
| **Operations** | Notices & Circulars | Navbar `Notices` | `announcements` |
| **Operations** | Support Tickets | Navbar `Support Tickets` | `tickets` |
| **Operations** | Gate Pass Approvals | Admin `Operations` -> `gate_passes` | `admin_overview` : `gate_passes` |
| **Operations** | Gate Security Scanner | Navbar `Gate Scanner` | `gate_scanner` |
| **Operations** | Campus Visitor Log | Admin `Operations` -> `visitors` | `admin_overview` : `visitors` |
| **Operations** | School Calendar | Admin `Operations` -> `calendar` | `admin_overview` : `calendar` |
| **Operations** | Campus Activities | Admin `Operations` -> `activities` | `admin_overview` : `activities` |
| **Operations** | Photo Gallery | Admin `Operations` -> `gallery` | `admin_overview` : `gallery` |
| **School Settings** | School Profile & Academic Year | Admin `School Settings` -> `settings` | `admin_overview` : `settings` |
| **School Settings** | White-Label Branding | Admin `School Settings` -> `branding` | `admin_overview` : `branding` |
| **School Settings** | SaaS Plan & Billing | Admin `School Settings` -> `subscription` | `admin_overview` : `subscription` |

## 2. Teacher Navigation
Previously split across `Navbar.jsx` (6 top-level buttons) AND a two-row 14-button workspace grid + oversized dark-blue banner inside `TeacherPWA.jsx`. Now unified into **7 logical horizontal topbar menus** in `Navbar.jsx` (with the oversized dark-blue banner replaced by a compact light-mode contextual header):

| New Topbar Group | New Submenu Item | Old Location (`Navbar.jsx` / `TeacherPWA.jsx`) | Destination (`activeTab` : `teacherSubTab`) |
|---|---|---|---|
| **Overview** | Today's Schedule | TeacherPWA `Today's Schedule` | `teacher_attendance` : `schedule` |
| **Overview** | Teacher Workspace | TeacherPWA Workspace Banner | `teacher_attendance` : `workspace` |
| **Attendance** | Daily Attendance | Navbar `Daily Attendance` / TeacherPWA `Daily Attendance` | `teacher_attendance` : `attendance` |
| **Attendance** | Leave Requests | TeacherPWA `Leave Requests` | `teacher_attendance` : `leaves` |
| **Classroom** | Class Diary | TeacherPWA `Class Diary` | `teacher_attendance` : `diary` |
| **Classroom** | Homework Diary | TeacherPWA `Homework Diary` | `teacher_attendance` : `homework` |
| **Examinations** | Datesheet | TeacherPWA `Datesheet` | `teacher_attendance` : `datesheet` |
| **Examinations** | Gradebook & Marks | Navbar `Marks & Feedback` / TeacherPWA `Gradebook & Marks` | `teacher_marks` : `marks` |
| **Examinations** | Exam Results | TeacherPWA `Exam Results` | `teacher_attendance` : `results` |
| **Examinations** | Evaluation Remarks | TeacherPWA `Evaluation Remarks` | `teacher_attendance` : `feedback` |
| **Examinations** | Scan Sheets | Navbar `Scan Sheets` | `exam_sheets` |
| **Analytics** | AI Analytics | TeacherPWA `AI Analytics` (Class-wise / Subject-wise toggle inside view) | `teacher_attendance` : `insights` |
| **Analytics** | Risk Cases | Navbar `Risk Cases` | `risk_cases` |
| **Communication** | Parent Messages | TeacherPWA `Parent Messages` | `teacher_attendance` : `messages` |
| **Communication** | PTC Schedule | Navbar `PTC Schedule` | `ptc_admin` |
| **Communication** | Notices | Navbar `Notices` | `announcements` |
| **Operations** | Activities | TeacherPWA `Activities` | `teacher_attendance` : `activities` |
| **Operations** | School Gallery | TeacherPWA `School Gallery` | `teacher_attendance` : `gallery` |
| **Operations** | Class Gate Pass | TeacherPWA `Class Gate Pass` | `teacher_attendance` : `gatepass` |
