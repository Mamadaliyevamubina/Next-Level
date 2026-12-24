import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { isAdmin, isStudent, isTeacher, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/Site.jsx';
import Home from './pages/Home.jsx';
import Revise from './pages/Revise.jsx';
const PastPapers = lazy(() => import('./pages/PastPapers.jsx'));
const Classes = lazy(() => import('./pages/Classes.jsx'));
const ClassPage = lazy(() => import('./pages/ClassPage.jsx'));
import Login from './pages/Login.jsx';
import Pending from './pages/Pending.jsx';
import Notes from './pages/Notes.jsx';
const Note = lazy(() => import('./pages/Note.jsx'));
const OpenNotes = lazy(() => import('./pages/OpenNotes.jsx'));
const Flashcards = lazy(() => import('./pages/Flashcards.jsx'));
import Dashboard from './pages/Dashboard.jsx';
import Paper from './pages/Paper.jsx';
import Question from './pages/Question.jsx';
const Bookmarks = lazy(() => import('./pages/Bookmarks.jsx'));
const Account = lazy(() => import('./pages/Account.jsx'));
import Teacher from './pages/Teacher.jsx';
const StudentDetail = lazy(() => import('./pages/StudentDetail.jsx'));
const MyAssignments = lazy(() => import('./pages/MyAssignments.jsx'));
const AssignmentWork = lazy(() => import('./pages/AssignmentWork.jsx'));
const TeacherAssignments = lazy(() => import('./pages/TeacherAssignments.jsx'));
const TeacherAssignment = lazy(() => import('./pages/TeacherAssignment.jsx'));
const MockMarking = lazy(() => import('./pages/MockMarking.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const TeacherStart = lazy(() => import('./pages/TeacherStart.jsx'));
const SubjectHome = lazy(() => import('./pages/SubjectHome.jsx'));
const PracticeBank = lazy(() => import('./pages/PracticeBank.jsx'));
const OpenPaper = lazy(() => import('./pages/OpenPaper.jsx'));
import { OLD_PAGES } from './open/banks.js';
const Competition = lazy(() => import('./pages/Competition.jsx'));
const Chat = lazy(() => import('./pages/Chat.jsx'));
const AiFeedback = lazy(() => import('./pages/AiFeedback.jsx'));

// Any page that needs an account sends visitors to log in, then back to that page.
function LoginFirst() {
  const { pathname, search } = useLocation();
  const { signedOut } = useAuth();
  if (signedOut) return <Navigate to="/" replace />;
  return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
}

// Links to the old static pages (/igcse.html, /paper2.html …) go to the same paper in the app.
const oldPageRoutes = () => Object.entries(OLD_PAGES).map(([file, to]) => <Route key={file} path={file} element={<Navigate to={to} replace />} />);

// A shared open-practice link (/paper/11/q/<id>) opens the full question page for logged-in users.
function ToQuestion() {
  const { qid } = useParams();
  return <Navigate to={`/question/${qid}`} replace />;
}

// After logging in, /login and /signup forward to the page the visitor wanted (or the dashboard).
function AfterLogin() {
  const next = new URLSearchParams(useLocation().search).get('next');
  return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : '/'} replace />;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;

  if (!user) {
    return (
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          {/* Visitors practise every paper without an account; progress stays in their browser. */}
          <Route path="paper/:paper" element={<OpenPaper />} />
          <Route path="paper/:paper/q/:qid" element={<OpenPaper />} />
          <Route path="revise" element={<Revise />} />
          <Route path="practise" element={<Home courses />} />
          <Route path="past-papers" element={<PastPapers />} />
          <Route path="notes" element={<OpenNotes />} />
          <Route path="notes/:subject" element={<OpenNotes />} />
          <Route path="notes/:subject/:chapter" element={<OpenNotes />} />
        </Route>
        <Route path="login" element={<Login mode="login" />} />
        <Route path="signup" element={<Login mode="register" />} />
        {oldPageRoutes()}
        <Route path="*" element={<LoginFirst />} />
      </Routes>
    );
  }

  // Students who are not approved yet can only see the waiting page and their account settings.
  if (user.status !== 'approved') {
    return (
      <Routes>
        <Route element={<Layout limited />}>
          <Route index element={<Pending />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="login" element={<AfterLogin />} />
      <Route path="signup" element={<AfterLogin />} />
      {oldPageRoutes()}
      <Route path="paper/:paper/q/:qid" element={<ToQuestion />} />
      <Route element={<Layout />}>
        {/* Teachers' main page shows their classes; the question bank has its own section (/practice). */}
        <Route index element={isTeacher(user) ? <TeacherStart /> : <SubjectHome />} />
        {isStudent(user) && <Route path="progress" element={<Dashboard />} />}
        <Route path="revise" element={<Revise />} />
        <Route path="practise" element={<Home courses />} />
        <Route path="past-papers" element={<PastPapers />} />
        <Route path="courses" element={<Navigate to="/practise" replace />} />
        <Route path="paper/:paper" element={<Paper />} />
        <Route path="notes" element={<Notes />} />
        <Route path="notes/:subject/:chapter" element={<Note />} />
        <Route path="flashcards" element={<Flashcards />} />
        <Route path="question/:id" element={<Question />} />
        <Route path="bookmarks" element={<Bookmarks />} />
        <Route path="account" element={<Account />} />
        <Route path="chat" element={<Chat />} />
        <Route path="competition" element={<Competition />} />
        {isTeacher(user) && <Route path="practice" element={<PracticeBank />} />}
        {isTeacher(user) && <Route path="classes" element={<Classes />} />}
        {isTeacher(user) && <Route path="classes/view" element={<ClassPage />} />}
        {isTeacher(user) && <Route path="teacher" element={<Teacher />} />}
        {isTeacher(user) && <Route path="teacher/student/:id" element={<StudentDetail />} />}
        {isTeacher(user) && <Route path="teacher/assignments" element={<TeacherAssignments />} />}
        {isTeacher(user) && <Route path="teacher/feedback" element={<AiFeedback />} />}
        {isTeacher(user) && <Route path="teacher/assignments/:id" element={<TeacherAssignment />} />}
        {isTeacher(user) && <Route path="teacher/assignments/:id/mark/:studentId" element={<MockMarking />} />}
        {isStudent(user) && <Route path="assignments" element={<MyAssignments />} />}
        {isStudent(user) && <Route path="assignments/:id" element={<AssignmentWork />} />}
        {isAdmin(user) && <Route path="admin" element={<Admin />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

// Pages load as they are opened, so the first visit downloads only the code it needs.
export default function App() {
  return (
    <Suspense fallback={<p className="center muted">Loading…</p>}>
      <AppRoutes />
    </Suspense>
  );
}
