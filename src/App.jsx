import React, { useState, useEffect, Suspense, lazy } from 'react';
import { api, getUser, getToken, setToken, setUser as saveStoredUser, logout } from './api';
import { connectRealtime, disconnectRealtime } from './realtime';
import { applySchoolTheme, resetSchoolTheme } from './utils/schoolTheme';
import Navbar from './components/shared/Navbar';
import LoginModal from './components/shared/LoginModal';
import ForceResetPasswordScreen from './components/shared/ForceResetPasswordScreen';
import ReportCardModal from './components/shared/ReportCardModal';
import { MessageSquare, Smartphone, ArrowLeft, AlertTriangle } from 'lucide-react';

const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const SuperAdminDashboard = lazy(() => import('./components/superadmin/SuperAdminDashboard'));
const TeacherPWA = lazy(() => import('./components/teacher/TeacherPWA'));
const RiskCenter = lazy(() => import('./components/shared/RiskCenter'));
const TicketsCenter = lazy(() => import('./components/communication/TicketsCenter'));
const AnnouncementsCenter = lazy(() => import('./components/communication/AnnouncementsCenter'));
const ParentPortal = lazy(() => import('./components/parent/ParentPortal'));
const StudentPortal = lazy(() => import('./components/student/StudentPortal'));
const ExamSheetManager = lazy(() => import('./components/admin/ExamSheetManager'));
const CertificatesManager = lazy(() => import('./components/admin/CertificatesManager'));
const PTCManager = lazy(() => import('./components/admin/PTCManager'));
const GateSecurityScanner = lazy(() => import('./components/security/GateSecurityScanner'));
const PublicPrivacyPolicy = lazy(() => import('./components/public/PublicPrivacyPolicy'));

export default function App() {
  const [user, setUser] = useState(getUser());

  const getDefaultTabForRole = (role) => {
    const r = (role || '').toLowerCase();
    if (r === 'superadmin') return 'superadmin_overview';
    if (r.includes('teacher')) return 'teacher_attendance';
    if (r === 'admin' || r === 'principal' || r === 'vice_principal' || r === 'staff' || r === 'accountant') return 'admin_overview';
    if (r === 'parent') return 'parent_portal';
    if (r === 'student') return 'student_portal';
    if (['security', 'gatestaff'].includes(r)) return 'gate_scanner';
    return 'announcements';
  };

  const getValidTabsForRole = (role) => {
    const r = (role || '').toLowerCase();
    if (r === 'superadmin') return ['superadmin_overview'];
    if (r.includes('teacher')) return ['teacher_attendance', 'teacher_marks', 'exam_sheets', 'ptc_admin', 'risk_cases', 'announcements'];
    if (r === 'admin' || r === 'principal' || r === 'vice_principal' || r === 'staff' || r === 'accountant') {
      return ['admin_overview', 'risk_cases', 'exam_sheets', 'certificates', 'ptc_admin', 'tickets', 'announcements', 'gate_scanner'];
    }
    if (r === 'parent') return ['parent_portal', 'announcements', 'tickets'];
    if (r === 'student') return ['student_portal', 'announcements'];
    if (['security', 'gatestaff'].includes(r)) return ['gate_scanner'];
    return ['announcements'];
  };

  const [activeTab, setActiveTabRaw] = useState(() => {
    const hash = (window.location.hash || '').replace('#', '').trim().split(':')[0];
    const saved = localStorage.getItem('eduflow_active_tab');
    return hash || saved || 'default';
  });

  const [adminSubTab, setAdminSubTabRaw] = useState(() => {
    const parts = (window.location.hash || '').replace('#', '').trim().split(':');
    if (parts[0] === 'admin_overview' && parts[1]) return parts[1];
    return localStorage.getItem('eduflow_admin_tab') || 'home';
  });

  const [teacherSubTab, setTeacherSubTabRaw] = useState(() => {
    const parts = (window.location.hash || '').replace('#', '').trim().split(':');
    if ((parts[0] === 'teacher_attendance' || parts[0] === 'teacher_marks') && parts[1]) return parts[1];
    return localStorage.getItem('eduflow_teacher_tab') || 'attendance';
  });

  const [teacherInsightsMode, setTeacherInsightsMode] = useState('classwise');

  const syncHash = (tab, sub = '') => {
    try {
      const nextHash = sub ? `#${tab}:${sub}` : `#${tab}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState({ tab, sub }, '', nextHash);
      }
    } catch (e) {}
  };

  const setActiveTab = (tab, subOverride = null) => {
    setActiveTabRaw(tab);
    try {
      localStorage.setItem('eduflow_active_tab', tab);
      const sub = subOverride !== null
        ? subOverride
        : (tab === 'admin_overview' ? adminSubTab : ((tab === 'teacher_attendance' || tab === 'teacher_marks') ? teacherSubTab : ''));
      syncHash(tab, sub);
    } catch (e) {}
  };

  const setAdminSubTab = (sub) => {
    setAdminSubTabRaw(sub);
    try {
      localStorage.setItem('eduflow_admin_tab', sub);
      syncHash('admin_overview', sub);
    } catch (e) {}
  };

  const setTeacherSubTab = (sub) => {
    setTeacherSubTabRaw(sub);
    try {
      localStorage.setItem('eduflow_teacher_tab', sub);
      const tab = sub === 'marks' ? 'teacher_marks' : 'teacher_attendance';
      syncHash(tab, sub);
    } catch (e) {}
  };

  useEffect(() => {
    const onPopState = () => {
      const parts = (window.location.hash || '').replace('#', '').trim().split(':');
      const role = (user?.role || '').toLowerCase();
      const validTabs = getValidTabsForRole(role);
      const nextTab = parts[0];
      if (nextTab && (!user || validTabs.includes(nextTab))) {
        setActiveTabRaw(nextTab);
        if (nextTab === 'admin_overview' && parts[1]) setAdminSubTabRaw(parts[1]);
        if ((nextTab === 'teacher_attendance' || nextTab === 'teacher_marks') && parts[1]) setTeacherSubTabRaw(parts[1]);
      } else if (user) {
        setActiveTabRaw(getDefaultTabForRole(role));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [user?.role]);

  const [selectedReportCard, setSelectedReportCard] = useState(null);
  const [originalSuperAdmin, setOriginalSuperAdmin] = useState(null);
  const [originalSuperAdminToken, setOriginalSuperAdminToken] = useState(null);

  // Public Privacy & Data Deletion Route (Google Play Store verification compliance)
  const [viewingPrivacy, setViewingPrivacy] = useState(() => {
    const p = (window.location.pathname || '').toLowerCase();
    const s = (window.location.search || '').toLowerCase();
    const h = (window.location.hash || '').toLowerCase();
    return p.includes('privacy') || p.includes('data-deletion') || s.includes('privacy') || h.includes('privacy');
  });

  // Restore and validate active tab based on role and stored session
  useEffect(() => {
    if (!user) return;
    const role = (user.role || '').toLowerCase();
    const defaultTab = getDefaultTabForRole(role);
    const validTabs = getValidTabsForRole(role);

    const rawHash = (window.location.hash || '').replace('#', '').trim();
    const hashParts = rawHash ? rawHash.split(':') : [];
    const hashTab = hashParts[0] || '';
    const hashSub = hashParts[1] || '';
    const saved = localStorage.getItem('eduflow_active_tab');
    const candidate = hashTab || saved || activeTab;

    if (candidate && validTabs.includes(candidate)) {
      setActiveTabRaw(candidate);
      let restoredSub = '';
      if (candidate === 'admin_overview') {
        restoredSub = hashSub || adminSubTab;
        if (hashSub) setAdminSubTabRaw(hashSub);
      } else if (candidate === 'teacher_attendance' || candidate === 'teacher_marks') {
        restoredSub = hashSub || teacherSubTab;
        if (hashSub) setTeacherSubTabRaw(hashSub);
      }
      try {
        localStorage.setItem('eduflow_active_tab', candidate);
        window.history.replaceState(null, '', restoredSub ? `#${candidate}:${restoredSub}` : `#${candidate}`);
      } catch (e) {}
    } else {
      setActiveTab(defaultTab);
    }

    // Apply school-specific branding color (never apply to SuperAdmin)
    if (role === 'superadmin' || !user.school_id) {
      resetSchoolTheme();
    } else {
      api.getSchoolBranding()
        .then((brand) => {
          applySchoolTheme(brand?.brand_color);
        })
        .catch(() => resetSchoolTheme());
    }
  }, [user]);

  const handleLogout = () => {
    disconnectRealtime();
    resetSchoolTheme();
    logout();
    try {
      localStorage.removeItem('eduflow_active_tab');
      localStorage.removeItem('eduflow_admin_tab');
      localStorage.removeItem('eduflow_teacher_tab');
      localStorage.removeItem('eduflow_fees_subtab');
      window.history.replaceState(null, '', window.location.pathname);
    } catch (e) {}
    setUser(null);
    setOriginalSuperAdmin(null);
    setOriginalSuperAdminToken(null);
  };

  const handleOpenReportCard = (studentId, studentName, examId) => {
    setSelectedReportCard({ studentId, studentName, examId });
  };

  const handleImpersonateSuccess = (impersonatedUser, previousToken = null) => {
    setOriginalSuperAdmin(user);
    setOriginalSuperAdminToken(previousToken);
    setUser(impersonatedUser);
  };

  const handleExitImpersonation = () => {
    if (originalSuperAdmin) {
      if (originalSuperAdminToken) {
        setToken(originalSuperAdminToken);
      }
      saveStoredUser(originalSuperAdmin);
      setUser(originalSuperAdmin);
      setOriginalSuperAdmin(null);
      setOriginalSuperAdminToken(null);
      setActiveTab('superadmin_overview');
    } else {
      window.location.reload();
    }
  };

  useEffect(() => {
    if (user && getToken()) {
      connectRealtime();
    } else {
      disconnectRealtime();
    }
    return () => {};
  }, [user?.id]);

  if (viewingPrivacy) {
    return (
      <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
        <PublicPrivacyPolicy
          onBack={() => {
            setViewingPrivacy(false);
            window.history.pushState({}, '', '/');
          }}
        />
      </Suspense>
    );
  }

  if (!user || !getToken()) {
    return <LoginModal onLoginSuccess={(u) => setUser(u)} onOpenPrivacy={() => setViewingPrivacy(true)} />;
  }

  if (user && user.must_reset_password) {
    return (
      <ForceResetPasswordScreen
        user={user}
        onPasswordChanged={(updatedUser) => setUser(updatedUser)}
        onLogout={handleLogout}
      />
    );
  }

  const isSuperAdmin = (user.role || '').toLowerCase() === 'superadmin';
  const isTeacher = (user.role || '').toLowerCase().includes('teacher');
  const isAdmin = ['admin', 'principal', 'vice_principal', 'staff', 'accountant'].includes((user.role || '').toLowerCase());
  const isParent = (user.role || '').toLowerCase() === 'parent';
  const isStudent = (user.role || '').toLowerCase() === 'student';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', display: 'flex', flexDirection: 'column' }}>
      {/* Impersonation Alert Banner */}
      {originalSuperAdmin && (
        <div style={{
          background: '#f59e0b', color: '#78350f', padding: '10px 24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontWeight: '700', fontSize: '13px', zIndex: 1000
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} />
            <span>Active Impersonation: You are currently viewing <strong>{user.school_name || 'School'}</strong> as Administrator ({user.full_name}).</span>
          </div>
          <button
            onClick={handleExitImpersonation}
            style={{
              padding: '6px 14px', background: '#78350f', color: '#fff',
              border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '700',
              display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px'
            }}
          >
            <ArrowLeft size={14} /> Exit Impersonation & Return to SaaS Platform
          </button>
        </div>
      )}

      <Navbar
        user={user}
        onLogout={handleLogout}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        adminSubTab={adminSubTab}
        setAdminSubTab={setAdminSubTab}
        teacherSubTab={teacherSubTab}
        setTeacherSubTab={setTeacherSubTab}
        teacherInsightsMode={teacherInsightsMode}
        setTeacherInsightsMode={setTeacherInsightsMode}
      />

      <main style={{ flex: 1 }}>
        <Suspense fallback={<div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600 }}>Loading workspace...</div>}>

        {/* SuperAdmin Master SaaS View */}
        {isSuperAdmin && activeTab === 'superadmin_overview' && (
          <SuperAdminDashboard
            user={user}
            onImpersonateSuccess={handleImpersonateSuccess}
          />
        )}

        {/* Tab Views */}
        {activeTab === 'admin_overview' && isAdmin && (
          <AdminDashboard
            user={user}
            onOpenReportCard={handleOpenReportCard}
            onNavigate={setActiveTab}
            externalTab={adminSubTab}
            onTabChange={setAdminSubTab}
          />
        )}

        {activeTab === 'teacher_attendance' && (isTeacher || isAdmin || isSuperAdmin) && (
          <TeacherPWA
            user={user}
            onOpenReportCard={handleOpenReportCard}
            initialSubTab={teacherSubTab}
            externalSubTab={teacherSubTab}
            onSubTabChange={setTeacherSubTab}
            externalInsightsMode={teacherInsightsMode}
            onInsightsModeChange={setTeacherInsightsMode}
          />
        )}

        {activeTab === 'teacher_marks' && (isTeacher || isAdmin || isSuperAdmin) && (
          <TeacherPWA
            user={user}
            onOpenReportCard={handleOpenReportCard}
            initialSubTab="marks"
            externalSubTab={teacherSubTab}
            onSubTabChange={setTeacherSubTab}
            externalInsightsMode={teacherInsightsMode}
            onInsightsModeChange={setTeacherInsightsMode}
          />
        )}

        {activeTab === 'parent_portal' && (isParent || isAdmin || isSuperAdmin) && (
          <ParentPortal user={user} onOpenReportCard={handleOpenReportCard} />
        )}

        {activeTab === 'student_portal' && (isStudent || isAdmin || isSuperAdmin) && (
          <StudentPortal user={user} onOpenReportCard={handleOpenReportCard} />
        )}

        {activeTab === 'risk_cases' && (isTeacher || isAdmin || isSuperAdmin) && (
          <RiskCenter user={user} />
        )}

        {activeTab === 'exam_sheets' && (isTeacher || isAdmin || isSuperAdmin) && (
          <ExamSheetManager user={user} />
        )}

        {activeTab === 'certificates' && (isAdmin || isSuperAdmin) && (
          <CertificatesManager user={user} />
        )}

        {activeTab === 'ptc_admin' && (isTeacher || isAdmin || isSuperAdmin) && (
          <PTCManager user={user} />
        )}

        {activeTab === 'tickets' && (
          <TicketsCenter user={user} />
        )}

        {activeTab === 'announcements' && (
          <AnnouncementsCenter user={user} />
        )}

        {activeTab === 'gate_scanner' && (['security', 'gatestaff'].includes((user.role || '').toLowerCase()) || isAdmin || isSuperAdmin) && (
          <GateSecurityScanner user={user} onLogout={handleLogout} />
        )}
        </Suspense>
      </main>

      {/* Report Card Viewer Modal */}
      {selectedReportCard && (
        <ReportCardModal
          studentId={selectedReportCard.studentId}
          studentName={selectedReportCard.studentName}
          examId={selectedReportCard.examId}
          onClose={() => setSelectedReportCard(null)}
        />
      )}
    </div>
  );
}
