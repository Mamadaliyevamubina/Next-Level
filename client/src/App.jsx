import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { isAdmin, isStudent, isTeacher, isYoung, useAuth } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/Site.jsx';
import Home from './pages/study/Home.jsx';
import Revise from './pages/study/Revise.jsx';
const PastPapers = lazy(() => import('./pages/study/PastPapers.jsx'));
const Classes = lazy(() => import('./pages/teacher/Classes.jsx'));
const ClassPage = lazy(() => import('./pages/teacher/ClassPage.jsx'));
import Login from './pages/visitor/Login.jsx';
import Pending from './pages/student/Pending.jsx';
import Notes from './pages/study/Notes.jsx';
const Note = lazy(() => import('./pages/study/Note.jsx'));
const MyNotes = lazy(() => import('./pages/study/MyNotes.jsx'));
const NotesReview = lazy(() => import('./pages/study/MyNotes.jsx').then((m) => ({ default: m.NotesReview })));
const OpenNotes = lazy(() => import('./pages/visitor/OpenNotes.jsx'));
const Tools = lazy(() => import('./pages/tools/Tools.jsx'));
const TestRun = lazy(() => import('./pages/tools/TestRun.jsx'));
const Flashcards = lazy(() => import('./pages/study/Flashcards.jsx'));
import Dashboard from './pages/student/Dashboard.jsx';
import Paper from './pages/study/Paper.jsx';
import Question from './pages/study/Question.jsx';
const Bookmarks = lazy(() => import('./pages/study/Bookmarks.jsx'));
const Account = lazy(() => import('./pages/account/Account.jsx'));
import Teacher from './pages/teacher/Teacher.jsx';
const StudentDetail = lazy(() => import('./pages/teacher/StudentDetail.jsx'));
const MyAssignments = lazy(() => import('./pages/student/MyAssignments.jsx'));
const AssignmentWork = lazy(() => import('./pages/student/AssignmentWork.jsx'));
const TeacherAssignments = lazy(() => import('./pages/teacher/TeacherAssignments.jsx'));
const UploadPage = lazy(() => import('./pages/teacher/UploadPage.jsx'));
const HomeworkCheck = lazy(() => import('./pages/teacher/HomeworkCheck.jsx'));
const TeacherAssignment = lazy(() => import('./pages/teacher/TeacherAssignment.jsx'));
const MockMarking = lazy(() => import('./pages/teacher/MockMarking.jsx'));
const AiSettings = lazy(() => import('./pages/admin/AiSettings.jsx'));
const Requests = lazy(() => import('./pages/admin/Requests.jsx'));
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
const CompetitionStudent = lazy(() => import('./pages/teacher/CompetitionStudent.jsx'));
const FirstLogin = lazy(() => import('./pages/visitor/FirstLogin.jsx'));
const TeacherStart = lazy(() => import('./pages/teacher/TeacherStart.jsx'));
const Quizzes = lazy(() => import('./pages/teacher/Quizzes.jsx'));
const QuizEdit = lazy(() => import('./pages/teacher/QuizEdit.jsx'));
const QuizHost = lazy(() => import('./pages/teacher/QuizHost.jsx'));
const QuizPlay = lazy(() => import('./pages/student/QuizPlay.jsx'));
const ClassTest = lazy(() => import('./pages/student/ClassTest.jsx'));
const ClassTests = lazy(() => import('./pages/student/ClassTests.jsx'));
const TestHost = lazy(() => import('./pages/teacher/ClassTest.jsx'));
const TestList = lazy(() => import('./pages/teacher/ClassTests.jsx'));
const YoungHome = lazy(() => import('./pages/student/YoungHome.jsx'));
const SubjectHome = lazy(() => import('./pages/student/SubjectHome.jsx'));
const StudentHome = lazy(() => import('./pages/student/StudentHome.jsx'));
const PracticeBank = lazy(() => import('./pages/teacher/PracticeBank.jsx'));
const OpenPaper = lazy(() => import('./pages/visitor/OpenPaper.jsx'));
// Practice tools are the same with and without an account.
const toolRoutes = () => [
  <Route key="tools" path="tools/:code?/:tool?/:id?" element={<Tools />} />,
  <Route key="test" path="test/:id" element={<TestRun />} />,
];
import { OLD_PAGES } from './lib/banks.js';
const Profile = lazy(() => import('./pages/account/Profile.jsx'));
const Online = lazy(() => import('./pages/account/Online.jsx'));
const Competition = lazy(() => import('./pages/account/League.jsx'));
const Chat = lazy(() => import('./pages/account/Chat.jsx'));
const AiFeedback = lazy(() => import('./pages/teacher/AiFeedback.jsx'));
const PhysicsGroup = lazy(() => import('./pages/teacher/PhysicsGroup.jsx'));
const Statistics = lazy(() => import('./pages/teacher/Statistics.jsx'));
const AssignmentSquares = lazy(() => import('./pages/teacher/Statistics.jsx').then((m) => ({ default: m.AssignmentSquares })));
const ClassStatistics = lazy(() => import('./pages/teacher/ClassStatistics.jsx').then((m) => ({ default: m.ClassStatistics })));
const StudentStatistics = lazy(() => import('./pages/teacher/ClassStatistics.jsx').then((m) => ({ default: m.StudentStatistics })));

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

// After logging in, /login and /signup forward to the page the visitor wanted (or the dashboard). Only pages of this
// site: "//other.site" and "/\\other.site" would leave it.
function AfterLogin() {
  const next = new URLSearchParams(useLocation().search).get('next');
  return <Navigate to={next && /^\/(?![\\/])/.test(next) ? next : '/'} replace />;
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
          {toolRoutes()}
          <Route path="notes" element={<OpenNotes />} />
          <Route path="notes/:subject" element={<OpenNotes />} />
          <Route path="notes/:subject/:chapter" element={<OpenNotes />} />
        </Route>
        <Route path="login" element={<Login mode="login" />} />
        <Route path="signup" element={<Login mode="register" />} />
        <Route path="first" element={<FirstLogin />} />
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

  if (isYoung(user)) {
    return (
      <Routes>
        <Route path="login" element={<AfterLogin />} />
        <Route element={<Layout />}>
          <Route index element={<YoungHome />} />
          <Route path="quiz/:id" element={<QuizPlay />} />
          <Route path="class-tests" element={<ClassTests />} />
          <Route path="class-test/:id" element={<ClassTest />} />
          <Route path="assignments" element={<MyAssignments />} />
          <Route path="assignments/:id" element={<AssignmentWork />} />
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
      <Route path="first" element={<FirstLogin />} />
      {oldPageRoutes()}
      <Route path="paper/:paper/q/:qid" element={<ToQuestion />} />
      <Route element={<Layout />}>
        {/* The start page: what to do today, and every page as a tile. The question bank of teachers is /practice. */}
        <Route index element={isTeacher(user) ? <TeacherStart /> : <StudentHome />} />
        {isStudent(user) && <Route path="progress" element={<Dashboard />} />}
        {isTeacher(user) && <Route path="physics-group/:tab?" element={<PhysicsGroup />} />}
        <Route path="revise" element={<Revise />} />
        <Route path="practise" element={isStudent(user) ? <SubjectHome /> : <Home courses />} />
        <Route path="past-papers" element={<PastPapers />} />
        <Route path="courses" element={<Navigate to="/practise" replace />} />
        <Route path="paper/:paper" element={<Paper />} />
        {toolRoutes()}
        <Route path="notes" element={<Notes />} />
        <Route path="notes/:subject/:chapter" element={<Note />} />
        <Route path="my-notes" element={<MyNotes />} />
        <Route path="my-notes/:id" element={<NotesReview />} />
        <Route path="flashcards" element={<Flashcards />} />
        <Route path="question/:id" element={<Question />} />
        <Route path="bookmarks" element={<Bookmarks />} />
        <Route path="account" element={<Account />} />
        {isStudent(user) && <Route path="profile" element={<Profile />} />}
        <Route path="profile/:id" element={<Profile />} />
        <Route path="online" element={<Online />} />
        <Route path="chat" element={<Chat />} />
        <Route path="competition" element={<Competition />} />
        {isTeacher(user) && <Route path="practice" element={<PracticeBank />} />}
        {isStudent(user) && <Route path="quiz/:id" element={<QuizPlay />} />}
        {isStudent(user) && <Route path="class-tests" element={<ClassTests />} />}
        {isStudent(user) && <Route path="class-test/:id" element={<ClassTest />} />}
        {isTeacher(user) && <Route path="tests" element={<TestList />} />}
        {isTeacher(user) && <Route path="tests/:id" element={<TestHost />} />}
        {isTeacher(user) && <Route path="quiz" element={<Quizzes />} />}
        {isTeacher(user) && <Route path="quiz/edit/:id" element={<QuizEdit />} />}
        {isTeacher(user) && <Route path="quiz/play/:id" element={<QuizHost />} />}
        {isTeacher(user) && <Route path="classes" element={<Classes />} />}
        {isTeacher(user) && <Route path="classes/view" element={<ClassPage />} />}
        {isTeacher(user) && <Route path="teacher" element={<Teacher />} />}
        {isTeacher(user) && <Route path="teacher/student/:id" element={<StudentDetail />} />}
        {isTeacher(user) && <Route path="teacher/assignments" element={<TeacherAssignments />} />}
        {isTeacher(user) && <Route path="teacher/feedback" element={<AiFeedback />} />}
        {isTeacher(user) && <Route path="teacher/statistics" element={<Statistics />} />}
        {isTeacher(user) && <Route path="teacher/statistics/class" element={<ClassStatistics />} />}
        {isTeacher(user) && <Route path="teacher/statistics/student/:id" element={<StudentStatistics />} />}
        {isTeacher(user) && <Route path="teacher/statistics/student/:id/:kind/:assignment" element={<AssignmentSquares />} />}
        {isTeacher(user) && <Route path="teacher/uploads/:id" element={<UploadPage />} />}
        {isTeacher(user) && <Route path="teacher/assignments/:id" element={<TeacherAssignment />} />}
        {isTeacher(user) && <Route path="competition/student/:id" element={<CompetitionStudent />} />}
        {isTeacher(user) && <Route path="teacher/assignments/:id/mark/:studentId" element={<MockMarking />} />}
        {isTeacher(user) && <Route path="teacher/assignments/:id/check/:studentId" element={<HomeworkCheck />} />}
        {isStudent(user) && <Route path="assignments" element={<MyAssignments />} />}
        {isStudent(user) && <Route path="assignments/:id" element={<AssignmentWork />} />}
        {isAdmin(user) && <Route path="admin" element={<Admin />} />}
        {user.role === 'super_admin' && <Route path="admin/ai" element={<AiSettings />} />}
        {user.role === 'super_admin' && <Route path="admin/requests" element={<Requests />} />}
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
