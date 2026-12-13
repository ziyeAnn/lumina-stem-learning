import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import TeacherDashboard from '../../frontend/src/pages/teacher/TeacherDashboard';
import StudentAnalytics from '../../frontend/src/pages/teacher/StudentAnalytics';
import ClassAnalytics from '../../frontend/src/pages/teacher/ClassAnalytics';
import QuestionBank from '../../frontend/src/pages/teacher/QuestionBank';
import CreateQuestion from '../../frontend/src/pages/teacher/CreateQuestion';
import { useI18n } from '../../frontend/src/i18n/index.jsx';
import { api, accountApi, saveSession, clearSession } from './api';
import './styles.css';
import Classrooms from './pages/Classrooms';
import AccountSettings from './pages/AccountSettings';

const CodeEditor = lazy(() => import('./CodeEditor'));

const ICONS = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  book: 'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zM13 7a3 3 0 0 1 3-3h5v15h-5a4 4 0 0 0-3 1',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  plus: 'M12 5v14M5 12h14',
  play: 'M8 5l11 7-11 7z',
  send: 'M22 2 15 22l-4-9-9-4zM22 2 11 13',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 18l-6-6 6-6',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 6v6l4 2',
  check: 'M20 6 9 17l-5-5',
  code: 'M8 6 2 12l6 6M16 6l6 6-6 6M14 4l-4 16',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  chevron: 'M9 18l6-6-6-6',
  close: 'M18 6 6 18M6 6l12 12',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0',
  menu: 'M3 6h18M3 12h18M3 18h18',
  layers: 'M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
};

function Icon({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name] || ICONS.grid} />
  </svg>;
}

const TYPE = {
  coding_task: { zh: '编程实践', en: 'Coding Task', icon: 'code', color: 'indigo' },
  debugging: { zh: '代码调试', en: 'Debugging', icon: 'alert', color: 'amber' },
  conceptual: { zh: '概念理解', en: 'Conceptual', icon: 'book', color: 'blue' },
  api_usage: { zh: 'API 应用', en: 'API Usage', icon: 'layers', color: 'violet' },
  code_review: { zh: '代码审查', en: 'Code Review', icon: 'target', color: 'green' },
};

function Spinner({ small = false }) {
  return <span className={`spinner${small ? ' small' : ''}`} aria-hidden="true" />;
}

function Brand() {
  return <div className="brand"><span className="brand-mark"><Icon name="spark" size={22} /></span>
    <span><strong>Lumina</strong><small>STEM LEARNING</small></span></div>;
}

function AuthScreen({ onAuthenticated, tr, language, setLanguage }) {
  const [role, setRole] = useState('student');
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', invite_code: '', confirm_password: '' });
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaBusy, setCaptchaBusy] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const refreshCaptcha = useCallback(async () => {
    setCaptchaBusy(true); setChallenge(null); setAnswer(''); setCaptchaError(false);
    try { setChallenge(await api.captcha()); }
    catch { setCaptchaError(true); }
    finally { setCaptchaBusy(false); }
  }, []);
  useEffect(() => { refreshCaptcha(); }, [refreshCaptcha]);
  const errors = {
    'Invalid or expired verification code. Please try again.': tr('验证码错误或已过期，请重试。', 'Invalid or expired verification code. Please try again.'),
    'Too many requests. Please try again later.': tr('操作过于频繁，请稍后再试。', 'Too many requests. Please try again later.'),
    'Incorrect email or password.': tr('邮箱或密码错误。', 'Incorrect email or password.'),
    'Passwords do not match.': tr('两次输入的密码不一致。', 'Passwords do not match.'),
    'Invalid teacher invite code.': tr('教师邀请码无效。', 'Invalid teacher invite code.'),
    'This email is already associated with a student record. Please contact an administrator.': tr('该邮箱已有学生档案，请联系管理员。', 'This email is already associated with a student record. Please contact an administrator.'),
  };
  const submit = async event => {
    event.preventDefault();
    if (busy || !challenge) return;
    if (register && form.password !== form.confirm_password) { setError('Passwords do not match.'); return; }
    setBusy(true); setError('');
    try {
      const data = register
        ? { name: form.name.trim(), email: form.email.trim(), password: form.password, confirm_password: form.confirm_password, ...(role === 'teacher' ? { invite_code: form.invite_code.trim() } : {}) }
        : { email: form.email.trim(), password: form.password };
      const result = await api[register ? 'register' : 'login'](role, { ...data, challenge_id: challenge.challenge_id, captcha_answer: answer });
      saveSession(result); onAuthenticated(result.user);
    } catch (err) { setError(err.message); await refreshCaptcha(); } finally { setBusy(false); }
  };
  return <main className="auth-page">
    <section className="auth-story">
      <Brand />
      <div className="auth-copy"><span className="eyebrow light">AI-POWERED LEARNING</span>
        <h1>{tr('让每一次思考，都被看见。', 'Make every step of learning visible.')}</h1>
        <p>{tr('不只是给出答案，而是理解你卡在哪里，用恰到好处的引导，陪你找到下一步。', 'More than answers. Understand where you are stuck and find the next step with the right guidance.')}</p>
      </div>
      <div className="auth-features">
        {[['target', tr('个性化学习路径', 'Personalized guidance')], ['chart', tr('可解释的学习反馈', 'Explainable feedback')], ['code', tr('即时代码实践', 'Learn by building')]].map(([icon, text]) =>
          <div key={icon}><Icon name={icon} /><span>{text}</span></div>)}
      </div>
    </section>
    <section className="auth-panel">
      <form className="auth-form" onSubmit={submit} data-no-translate="true">
        <div className="language-switch" data-no-translate="true"><button type="button" className={language === 'zh' ? 'active' : ''} onClick={() => setLanguage('zh')}>中</button><button type="button" className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>EN</button></div>
        <span className="eyebrow">{tr('欢迎回来', 'WELCOME BACK')}</span>
        <h2>{register ? tr('创建你的账号', 'Create your account') : tr('登录学习空间', 'Sign in to your workspace')}</h2>
        <p className="muted">{tr('继续你的学习旅程', 'Continue your learning journey')}</p>
        <div className="segmented">
          {['student', 'teacher'].map(item => <button type="button" key={item} className={role === item ? 'active' : ''}
            disabled={busy} onClick={() => { setRole(item); setError(''); }}>{item === 'student' ? tr('学生', 'Student') : tr('教师', 'Teacher')}</button>)}
        </div>
        {register && <label>{tr('姓名', 'Name')}<input required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={tr('你的姓名', 'Your name')} /></label>}
        <label>{tr('邮箱', 'Email')}<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></label>
        <label>{tr('密码', 'Password')}<input required type={showPassword ? "text" : "password"} minLength={register ? 12 : role === 'teacher' ? 8 : 6} maxLength={128} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={tr('请输入密码', 'Enter your password')} autoComplete={register ? 'new-password' : 'current-password'} /></label>
        <button type="button" className="auth-password-toggle" onClick={() => setShowPassword(v => !v)}>{showPassword ? tr('隐藏密码', 'Hide password') : tr('显示密码', 'Show password')}</button>
        {register && <><small className="auth-hint">{tr('至少 12 个字符，建议使用独特的长密码。', 'At least 12 characters. Use a unique, long password.')}</small><label>{tr('确认密码', 'Confirm password')}<input required type={showPassword ? 'text' : 'password'} minLength={12} maxLength={128} autoComplete="new-password" value={form.confirm_password} onChange={e => setForm({ ...form, confirm_password: e.target.value })} /></label></>}
        {register && role === 'teacher' && <label>{tr('教师邀请码', 'Teacher invite code')}<input required value={form.invite_code} onChange={e => setForm({ ...form, invite_code: e.target.value })} /></label>}
        <label htmlFor="auth-captcha">{tr('图形验证码', 'Verification code')}</label>
        <div className="auth-captcha-row">
          <input id="auth-captcha" required maxLength={5} autoComplete="off" autoCapitalize="characters" value={answer} onChange={e => setAnswer(e.target.value.toUpperCase())} placeholder={tr('输入验证码', 'Enter code')} />
          <button type="button" className="auth-captcha-image" onClick={refreshCaptcha} disabled={busy || captchaBusy} aria-label={tr('刷新验证码', 'Refresh verification code')} title={tr('点击换一张', 'Click to refresh')}>
            {challenge ? <img src={challenge.image} alt={tr('图形验证码，点击刷新', 'Verification image, click to refresh')} /> : <span>{captchaBusy ? tr('加载中…', 'Loading…') : tr('重试', 'Retry')}</span>}
          </button>
        </div>
        <small className="auth-hint">{captchaError ? tr('验证码加载失败，请点击重试。', 'Could not load verification code. Click to retry.') : tr('不区分大小写，有效期 3 分钟。', 'Case insensitive; expires in 3 minutes.')}</small>
        {error && <div className="notice error" role="alert"><Icon name="alert" />{errors[error] || error}</div>}
        <button className="button primary wide" disabled={busy || !challenge || captchaBusy}>{busy ? <Spinner small /> : null}{busy ? tr('请稍候…', 'Please wait…') : register ? tr('创建账号', 'Create account') : tr('登录', 'Sign in')}<Icon name="arrow" /></button>
        <button type="button" className="link-button" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>{register ? tr('已有账号？返回登录', 'Already have an account? Sign in') : tr('还没有账号？立即注册', "Don't have an account? Register")}</button>
      </form>
      <small className="auth-foot">Lumina STEM · Adaptive Learning Prototype</small>
    </section>
  </main>;
}

function Shell({ user, route, navigate, onLogout, children, tr, language, setLanguage }) {
  const [mobileNav, setMobileNav] = useState(false);
  const teacher = user.role === 'teacher';
  const nav = teacher
    ? [{ id: 'teacher', icon: 'grid', label: tr('教学主页', 'Dashboard') }, { id: 'question-bank', icon: 'book', label: tr('题库管理', 'Question bank') }, { id: 'students', icon: 'users', label: tr('学生分析', 'Learners') }]
    : [{ id: 'home', icon: 'grid', label: tr('学习主页', 'Overview') }];
  nav.push({id:'classrooms',icon:'users',label:teacher?tr('班级中心','Class Center'):tr('我的班级','My classrooms')},{id:'account',icon:'grid',label:tr('账户设置','Account settings')});
  const active = route.startsWith('class/') || route === 'class' ? 'classrooms' : route.startsWith('assignment') ? 'home' : teacher && route === 'home' ? 'teacher' : route;
  return <div className="app-shell">
    <aside className={`sidebar${mobileNav ? ' open' : ''}`}>
      <Brand />
      <div className="nav-section">{tr('工作空间', 'WORKSPACE')}</div>
      <nav>{nav.map(item => <button key={item.id} className={active === item.id ? 'active' : ''}
        onClick={() => { navigate(item.id); setMobileNav(false); }}><Icon name={item.icon} /><span>{item.label}</span></button>)}</nav>
      <div className="sidebar-card"><span className="sidebar-card-icon"><Icon name="spark" /></span><strong>{tr('每一步都算数', 'Every step matters')}</strong><p>{tr('与 AI 导师一起，把困难变成进步。', 'Turn challenges into progress with your AI tutor.')}</p></div>
      <div className="sidebar-user"><span className="avatar">{user.display_name?.charAt(0)?.toUpperCase() || 'U'}</span><span><strong>{user.display_name}</strong><small>{teacher ? tr('教师账号', 'Instructor') : tr('学生账号', 'Student')}</small></span></div>
    </aside>
    {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <div className="app-main">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-only" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Icon name="menu" /></button><span className="breadcrumb">Lumina <Icon name="chevron" size={13} /> {teacher ? tr('教师工作空间', 'Instructor workspace') : tr('学习空间', 'Learning workspace')}</span></div>
        <div className="topbar-actions"><span className="connection"><i />{tr('系统在线', 'System online')}</span><div className="language-switch"><button className={language === 'zh' ? 'active' : ''} onClick={() => setLanguage('zh')}>中</button><button className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>EN</button></div><button className="icon-button" title={tr('退出登录', 'Sign out')} onClick={onLogout}><Icon name="logout" /></button></div>
      </header>
      <div className="page-content">{children}</div>
    </div>
  </div>;
}

function StudentHome({ user, completed, submissions, onOpen, tr, language }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.courses().then(data => { if (active) { setCourses(data); setCourseId(data[0]?.id ? String(data[0].id) : ''); } })
      .catch(err => active && setError(err.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!courseId) { setAssignments([]); return; }
    let active = true;
    setAssignments([]); setLoading(true); setError('');
    api.assignments(courseId).then(data => active && setAssignments(data)).catch(err => active && setError(err.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [courseId]);
  const visible = assignments.filter(item => !filter || item.question_type === filter);
  const courseIds = new Set(assignments.map(item => item.id));
  const courseSubmissions = submissions.filter(item => courseIds.has(item.assignment_id));
  const courseCompleted = assignments.filter(item => completed.includes(item.id)).length;
  const graded = courseSubmissions.filter(item => item.status === 'graded');
  const average = graded.length ? (graded.reduce((sum, item) => sum + Number(item.score || 0), 0) / graded.length).toFixed(1) : '—';
  return <div className="dashboard">
    <div className="page-heading"><div><span className="eyebrow">{tr('学习概览', 'LEARNING OVERVIEW')}</span><h1>{tr('你好', 'Hello')}，{user.display_name} <span className="wave">✦</span></h1><p>{tr('选择一个任务开始今天的学习，AI 导师会陪你一步步完成。', 'Choose a task to begin. Your AI tutor will guide you every step of the way.')}</p></div><div className="date-chip"><Icon name="target" /><span>{tr('持续学习', 'Keep learning')}<strong>{assignments.length ? Math.round(courseCompleted / assignments.length * 100) : 0}%</strong></span></div></div>
    <div className="stat-grid">
      {[[tr('课程任务', 'Assignments'), assignments.length, 'book', 'indigo'], [tr('已完成', 'Completed'), courseCompleted, 'check', 'green'], [tr('平均成绩', 'Average score'), average, 'chart', 'amber'], [tr('学习记录', 'Submissions'), courseSubmissions.length, 'clock', 'blue']].map(([label, value, icon, color]) =>
        <div className="stat-card" key={label}><span className={`stat-icon ${color}`}><Icon name={icon} size={21} /></span><div><span>{label}</span><strong>{value}</strong></div></div>)}
    </div>
    <div className="section-heading"><div><h2>{tr('我的课程', 'My courses')}</h2><p>{tr('按课程查看任务与学习进度', 'Browse tasks and track your progress')}</p></div><select value={courseId} onChange={e => setCourseId(e.target.value)} aria-label={tr('选择课程', 'Select course')}><option value="">{tr('选择课程', 'Select course')}</option>{courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}</select></div>
    {error && <div className="notice error"><Icon name="alert" />{error}</div>}
    <div className="filter-row">{['', ...Object.keys(TYPE)].map(type => <button key={type || 'all'} className={filter === type ? 'active' : ''} onClick={() => setFilter(type)}>{type ? TYPE[type][language === 'zh' ? 'zh' : 'en'] : tr('全部任务', 'All tasks')}</button>)}</div>
    {loading ? <div className="empty-state"><Spinner /><p>{tr('正在加载课程内容…', 'Loading course content…')}</p></div> : visible.length === 0 ? <div className="empty-state"><Icon name="book" size={34} /><h3>{tr('暂无学习任务', 'No tasks yet')}</h3><p>{tr('当前课程还没有发布任务，请切换课程或联系教师。', 'No tasks have been published in this course. Try another course or contact your instructor.')}</p></div> :
      <div className="assignment-grid">{visible.map((item, index) => {
        const meta = TYPE[item.question_type] || TYPE.coding_task;
        const done = completed.includes(item.id);
        const submission = submissions.filter(row => row.assignment_id === item.id).sort((a, b) => b.id - a.id)[0];
        return <article className="assignment-card" key={item.id}>
          <div className="assignment-top"><span className={`type-badge ${meta.color}`}><Icon name={meta.icon} size={14} />{meta[language === 'zh' ? 'zh' : 'en']}</span><span className="task-number">TASK {String(index + 1).padStart(2, '0')}</span></div>
          <h3>{item.title}</h3><p className="clamp">{item.description}</p>
          <div className="objective"><Icon name="target" size={16} /><span>{item.learning_objective || tr('巩固编程思维与实践能力', 'Build programming reasoning and practical skills')}</span></div>
          <div className="assignment-meta"><span><Icon name="layers" size={14} />{tr('提示上限', 'Hint limit')} {item.max_hint_level}</span>{done && <span className="success-text"><Icon name="check" size={14} />{submission?.status === 'graded' ? `${submission.score} ${tr('分', 'pts')}` : tr('已提交', 'Submitted')}</span>}</div>
          <button className="button secondary wide" onClick={() => onOpen(item)}>{done ? tr('继续查看', 'Review task') : tr('开始学习', 'Start learning')}<Icon name="arrow" size={16} /></button>
        </article>;
      })}</div>}
  </div>;
}

function ProblemPanel({ assignment, tr, language }) {
  const meta = TYPE[assignment.question_type] || TYPE.coding_task;
  return <div className="problem-panel">
    <div className="problem-title"><span className={`type-badge ${meta.color}`}><Icon name={meta.icon} size={14} />{meta[language === 'zh' ? 'zh' : 'en']}</span><span className="hint-cap"><Icon name="layers" size={14} />{tr('提示等级 ≤', 'Hint level ≤')} {assignment.max_hint_level}</span></div>
    <h2>{assignment.title}</h2><p className="problem-description">{assignment.description}</p>
    {assignment.constraints?.length > 0 && <div className="examples"><h4>{tr('任务约束', 'Constraints')}</h4><ul>{assignment.constraints.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
    {(assignment.learning_objective || assignment.learning_objectives?.length > 0) && <div className="problem-objective"><span>{tr('学习目标', 'LEARNING OBJECTIVE')}</span><p>{assignment.learning_objective || assignment.learning_objectives.join(' · ')}</p></div>}
    {assignment.concepts?.length > 0 && <div className="concept-list">{assignment.concepts.map(concept => <span key={concept}>{concept}</span>)}</div>}
    {assignment.visible_examples?.length > 0 && <div className="examples"><h4>{tr('示例', 'Examples')}</h4>{assignment.visible_examples.map((example, index) => <div className="example" key={index}><span>{index + 1}</span><pre>{JSON.stringify(example, null, 2)}</pre></div>)}</div>}
  </div>;
}

function RunResult({ result, tr }) {
  if (!result) return <div className="tab-empty"><Icon name="play" size={30} /><p>{tr('点击“运行代码”查看结果', 'Run your code to see the result')}</p></div>;
  return <div className="run-result">
    <div className={`notice ${result.status === 'passed' ? 'success' : 'error'}`}><Icon name={result.status === 'passed' ? 'check' : 'alert'} /><strong>{result.message}</strong></div>
    {result.captured_output && <><h4>{tr('程序输出', 'Program output')}</h4><pre className="console-output">{result.captured_output || tr('（无输出）', '(no output)')}</pre></>}
    {result.test_results?.length > 0 && <><h4>{tr('测试结果', 'Test results')}</h4>{result.test_results.map(test => <div className={`test-row ${test.passed ? 'passed' : 'failed'}`} key={test.test_index}><Icon name={test.passed ? 'check' : 'close'} size={15} /><span>#{test.test_index}</span><code>input: {JSON.stringify(test.input)}</code><span>actual: {JSON.stringify(test.actual)}</span>{test.runtime_error && <span>{test.runtime_error}</span>}</div>)}</>}
    {result.error_message && result.status !== 'passed' && <pre className="console-output error-text">{result.error_message}</pre>}
  </div>;
}

function DecisionTrace({ decision, tr, language }) {
  if (!decision) return <div className="tab-empty"><Icon name="chart" size={30} /><p>{tr('向导师提问后，这里会展示本次教学决策的依据', 'Ask the tutor to see the reasoning behind each teaching decision')}</p></div>;
  const strategy = decision.strategy || {};
  const diagnosis = decision.diagnosis || {};
  const state = decision.student_profile?.current_state || decision.learner_affect || {};
  const strategyLabel = { socratic: tr('苏格拉底式提问', 'Socratic guidance'), scaffolding: tr('支架式引导', 'Scaffolding'), direct_explanation: tr('直接解释', 'Direct explanation'), challenge: tr('挑战式探索', 'Challenge') }[strategy.strategy] || strategy.strategy || '—';
  const policyLabel = { NO_ANSWER: tr('不提供答案', 'No answer'), HINT_ONLY: tr('仅给提示', 'Hint only'), PARTIAL_SOLUTION: tr('部分解答', 'Partial solution'), DIRECT_EXPLANATION: tr('直接解释', 'Direct explanation'), FULL_SOLUTION_ALLOWED: tr('允许完整解答', 'Full solution allowed') }[strategy.answer_policy] || strategy.answer_policy || '—';
  const belief = decision.pomdp?.belief_state || {};
  const topBelief = Object.entries(belief).sort((a, b) => b[1] - a[1])[0];
  return <div className="decision-trace">
    <div className="trace-banner"><span><Icon name="spark" /></span><div><strong>{tr('本次教学决策', 'Teaching decision')}</strong><p>{tr('由学习状态、诊断结果与教师约束共同生成', 'Generated from learner state, diagnosis and instructor constraints')}</p></div></div>
    <div className="trace-grid">
      <div><span>{tr('教学策略', 'Strategy')}</span><strong>{strategyLabel}</strong></div><div><span>{tr('答案策略', 'Answer policy')}</span><strong>{policyLabel}</strong></div>
      <div><span>{tr('提示等级', 'Hint level')}</span><strong>{strategy.hint_level ?? '—'} / {strategy.teacher_max_hint_level ?? '—'}</strong></div><div><span>{tr('掌握度', 'Mastery')}</span><strong>{decision.mastery?.score != null ? Number(decision.mastery.score).toFixed(2) : '—'}</strong></div>
      <div><span>{tr('困惑度', 'Confusion')}</span><strong>{Number(state.confusion_level ?? 0).toFixed(2)}</strong></div><div><span>{tr('参与度', 'Engagement')}</span><strong>{Number(state.engagement_level ?? 0).toFixed(2)}</strong></div>
    </div>
    {diagnosis.misconception && <div className="trace-section"><h4>{tr('诊断发现', 'Diagnosis')}</h4><p>{diagnosis.misconception.replaceAll('_', ' ')}</p>{diagnosis.message && <small>{diagnosis.message}</small>}</div>}
    {topBelief && <div className="trace-section"><h4>{tr('最可能的学习状态', 'Most likely learner state')}</h4><p>{topBelief[0].replaceAll('_', ' ')} <span className="muted">({(topBelief[1] * 100).toFixed(1)}%)</span></p></div>}
    <div className="trace-footer"><Icon name="clock" size={14} />{decision.total_latency_ms ? `${(decision.total_latency_ms / 1000).toFixed(1)}s` : '—'} · {decision.llm_used ? tr('AI 生成', 'AI generated') : tr('离线引导', 'Local guidance')} · {language === 'zh' ? '决策记录已保存' : 'Decision saved'}</div>
  </div>;
}

function Workspace({ user, assignment, onBack, submissions, onSubmitted, tr, language }) {
  const isCode = ['coding_task', 'debugging', 'code_review'].includes(assignment.question_type);
  const draftKey = `lumina:draft:${user.student_id}:${assignment.id}`;
  const [code, setCode] = useState(() => localStorage.getItem(draftKey) ?? assignment.starter_code ?? '');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState('problem');
  const lastEdit = useRef(Date.now());
  const pause = useRef(0);
  const errors = useRef(0);
  const runAbort = useRef(null);
  const changeCode = value => {
    const now = Date.now();
    const seconds = (now - lastEdit.current) / 1000;
    if (seconds > 1) pause.current = Math.min(seconds, 10);
    lastEdit.current = now;
    localStorage.setItem(draftKey, value);
    setCode(value);
  };
  const [runResult, setRunResult] = useState(null);
  const [decision, setDecision] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saved, setSaved] = useState(true);
  const [mobileTutor, setMobileTutor] = useState(false);
  const chatEnd = useRef(null);
  const abortRef = useRef(null);
  const lastRequest = useRef(null);
  const submission = submissions.filter(item => item.assignment_id === assignment.id).sort((a, b) => b.id - a.id)[0];
  const starter = assignment.starter_code || '';

  useEffect(() => {
    let active = true;
    setHistoryLoading(true);
    api.history(assignment.id).then(rows => {
      if (!active) return;
      setMessages(rows.map(row => ({ id: row.id, role: row.role, text: row.content, decision: row.decision })));
      const last = [...rows].reverse().find(row => row.role === 'assistant' && row.decision);
      if (last) setDecision(last.decision);
    }).catch(err => active && setNotice({ type: 'error', text: err.message })).finally(() => active && setHistoryLoading(false));
    return () => { active = false; abortRef.current?.abort(); runAbort.current?.abort(); };
  }, [assignment.id]);

  useEffect(() => {
    setSaved(false);
    const persist = () => localStorage.setItem(draftKey, code);
    persist();
    const timer = setTimeout(() => setSaved(true), 700);
    return () => clearTimeout(timer);
  }, [code, draftKey]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, asking]);
  useEffect(() => {
    if (!asking) return;
    const started = Date.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [asking]);

  const runCodeRef = useRef(() => {});
  const runCode = async () => {
    if (!isCode || runAbort.current) return;
    setRunning(true); setRunResult(null); setTab('output');
    const controller = new AbortController();
    runAbort.current = controller;
    try { setRunResult(await api.run(assignment.id, code, controller.signal)); }
    catch (err) { setRunResult({ status: 'failed', message: err.message, test_results: [] }); }
    finally { runAbort.current = null; setRunning(false); }
  };

  runCodeRef.current = runCode;

  const send = async (preset) => {
    const text = (preset ?? input).trim();
    if (!text || asking || abortRef.current || historyLoading) return;
    const payload = { student_id: user.student_id, assignment_id: assignment.id, code, pause_time: pause.current, error_count: errors.current, preferred_language: language, message: text };
    lastRequest.current = payload;
    setMessages(prev => [...prev, { role: 'user', text, pending: true }]);
    setInput(''); setAsking(true); setNotice(null); setMobileTutor(true);
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const result = await api.tutor(payload, controller.signal);
      errors.current = result.diagnostic_agent?.misconception ? Math.min(errors.current + 1, 5) : 0;
      const liveDecision = {
        strategy: result.pedagogy_agent || result.teaching_decision,
        mastery: result.mastery,
        experiment: result.experiment,
        diagnosis: result.diagnostic_agent,
        student_profile: result.student_profile,
        learner_affect: result.learner_affect,
        pomdp: result.pomdp,
        llm_used: result.llm_used,
        total_latency_ms: result.total_latency_ms,
      };
      setMessages(prev => [...prev.map(item => item.pending ? { ...item, pending: false } : item), { role: 'assistant', text: result.tutor_response, decision: liveDecision }]);
      setDecision(liveDecision);
    } catch (err) {
      const cancelled = err.name === 'AbortError';
      setMessages(prev => [...prev.map(item => item.pending ? { ...item, pending: false } : item), { role: 'assistant', text: cancelled ? tr('已取消本次请求，你可以修改问题后重试。', 'Request cancelled. You can edit your question and retry.') : err.message, error: !cancelled }]);
    } finally { setAsking(false); abortRef.current = null; }
  };

  const retry = () => { if (lastRequest.current) send(lastRequest.current.message); };
  const submit = async () => {
    if (!code.trim() || submitting) return;
    setSubmitting(true); setNotice(null);
    try {
      const result = await api.submit({ student_id: user.student_id, assignment_id: assignment.id, code });
      localStorage.setItem(draftKey, code); setSaved(true); onSubmitted(result);
      setNotice({ type: 'success', text: tr(`提交成功（#${result.id}），教师可在后台查看。`, `Submitted successfully (#${result.id}). Your instructor can now review it.`) });
    } catch (err) { setNotice({ type: 'error', text: err.message }); } finally { setSubmitting(false); }
  };
  const reset = () => {
    if (!window.confirm(tr('确定恢复到初始代码吗？当前草稿将被覆盖。', 'Reset to starter code? Your current draft will be replaced.'))) return;
    changeCode(starter); localStorage.setItem(draftKey, starter);
  };

  return <div className="workspace">
    <div className="workspace-header"><button className="back-button" onClick={onBack}><Icon name="back" size={17} />{tr('返回课程', 'Back to course')}</button><div className="save-state"><Icon name={saved ? 'check' : 'clock'} size={14} />{saved ? tr('草稿已自动保存', 'Draft saved') : tr('正在保存…', 'Saving…')}</div></div>
    <div className="workspace-title"><div><span className="eyebrow">{tr('学习工作台', 'LEARNING WORKSPACE')}</span><h1>{assignment.title}</h1></div><div className="workspace-actions">{isCode && <button className="button secondary" onClick={reset} disabled={running}><Icon name="reset" size={16} />{tr('重置', 'Reset')}</button>}<button className="button primary" onClick={submit} disabled={submitting || !code.trim()}>{submitting ? <Spinner small /> : <Icon name="check" size={16} />}{submitting ? tr('提交中…', 'Submitting…') : tr('提交作业', 'Submit task')}</button></div></div>
    {submission && <div className={`submission-banner ${submission.status}`}><Icon name={submission.status === 'graded' ? 'check' : 'clock'} /><span>{submission.status === 'graded' ? tr('教师已批改', 'Graded by instructor') : tr('作业已提交，等待教师批改', 'Submitted · awaiting instructor review')}</span>{submission.score != null && <strong>{submission.score} / 100</strong>}{submission.teacher_feedback && <p>{submission.teacher_feedback}</p>}</div>}
    {notice && <div className={`notice ${notice.type}`}><Icon name={notice.type === 'success' ? 'check' : 'alert'} />{notice.text}</div>}
    <div className="workbench">
      <section className="editor-card">
        <div className="editor-toolbar"><div className="editor-tabs">{[['problem', tr('题目', 'Task')], ['editor', tr('作答', 'Answer')], ...(isCode ? [['output', tr('运行结果', 'Output')]] : []), ['trace', tr('决策追踪', 'Decision trace')]].map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>{isCode && <button className="run-button" onClick={runCode} disabled={running}>{running ? <Spinner small /> : <Icon name="play" size={15} />}{running ? tr('运行中…', 'Running…') : tr('运行代码', 'Run code')}<kbd>⌘ ↵</kbd></button>}</div>
        <div className="editor-body">
          {tab === 'problem' && <ProblemPanel assignment={assignment} tr={tr} language={language} />}
          {tab === 'editor' && (isCode ? <Suspense fallback={<div className="tab-empty"><Spinner /><p>{tr('正在加载代码编辑器…', 'Loading code editor…')}</p></div>}><CodeEditor value={code} onChange={changeCode} onRun={() => runCodeRef.current()} /></Suspense>
            : <textarea className="response-editor" value={code} onChange={e => changeCode(e.target.value)} placeholder={tr('在这里写下你的思路或回答…', 'Write your reasoning or response here…')} />)}
          {tab === 'output' && (running ? <div className="tab-empty"><Spinner /><p>{tr('正在执行代码，请稍候…', 'Running your code…')}</p></div> : <RunResult result={runResult} tr={tr} />)}
          {tab === 'trace' && <DecisionTrace decision={decision} tr={tr} language={language} />}
        </div>
        <div className="editor-status"><span><i className="status-dot" />Python 3</span><span>{tr('自动保存已开启', 'Autosave on')}</span><span>UTF-8</span></div>
      </section>
      <aside className={`tutor-card${mobileTutor ? ' mobile-open' : ''}`}>
        <div className="tutor-header"><span className="tutor-avatar"><Icon name="spark" size={20} /></span><div><strong>{tr('AI 学习导师', 'AI Learning Tutor')}</strong><small><i />{tr('在线 · 个性化指导', 'Online · Personalized guidance')}</small></div><button className="icon-button mobile-only" onClick={() => setMobileTutor(false)} aria-label="Close tutor"><Icon name="close" /></button></div>
        <div className="tutor-context"><span>{tr('当前策略', 'Strategy')}</span><strong>{decision?.strategy?.strategy?.replaceAll('_', ' ') || tr('等待交互', 'Awaiting interaction')}</strong><span className="hint-pill">{tr('提示', 'Hint')} {decision?.strategy?.hint_level ?? '—'}/{assignment.max_hint_level}</span></div>
        <div className="chat-messages">
          {historyLoading ? <div className="chat-loading"><Spinner small />{tr('正在恢复对话…', 'Restoring conversation…')}</div> : messages.length === 0 && <div className="tutor-welcome"><span><Icon name="spark" size={24} /></span><h3>{tr('你好，我是你的学习导师', "Hi, I'm your learning tutor")}</h3><p>{tr('告诉我你卡在哪里，或让我看看你的代码。我会给出提示，而不是直接替你完成。', 'Tell me where you are stuck, or ask me to look at your code. I will guide you without taking over.')}</p></div>}
          {messages.map((message, index) => <div className={`message ${message.role}`} key={message.id || index}><span className="message-author">{message.role === 'user' ? tr('你', 'You') : 'Lumina AI'}</span><div className="message-bubble" data-no-translate="true"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown></div></div>)}
          {asking && <div className="thinking"><span className="thinking-dots"><i /><i /><i /></span><span>{tr('正在分析你的代码与学习状态', 'Analyzing your code and learning state')} · {elapsed}s</span><button onClick={() => abortRef.current?.abort()}>{tr('取消', 'Cancel')}</button></div>}
          <div ref={chatEnd} />
        </div>
        <div className="tutor-composer">
          <div className="prompt-chips">{['hint', 'explain', 'stuck'].map(id => <button key={id} disabled={asking || historyLoading} onClick={() => send(tr(id === 'hint' ? '请给我一个循序渐进的提示。' : id === 'explain' ? '请解释我这段代码的思路和问题。' : '我卡住了，请引导我找到下一步。', id === 'hint' ? 'Give me a gradual hint.' : id === 'explain' ? 'Explain the idea and issues in my code.' : "I'm stuck. Guide me to the next step."))}>{id === 'hint' ? tr('给我提示', 'Give a hint') : id === 'explain' ? tr('解释代码', 'Explain code') : tr('我卡住了', "I'm stuck")}</button>)}</div>
          <div className="composer-input"><textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} rows={3} maxLength={4000} placeholder={tr('输入你的问题…（Enter 发送，Shift+Enter 换行）', 'Ask a question… (Enter to send, Shift+Enter for a new line)')} disabled={asking || historyLoading} /><button className="send-button" onClick={() => send()} disabled={asking || historyLoading || !input.trim()} aria-label={tr('发送', 'Send')}><Icon name="send" size={17} /></button></div>
          <div className="composer-foot"><span>{tr('AI 可能出错，请独立思考', 'AI can make mistakes. Think critically.')}</span>{messages.some(item => item.error) && <button onClick={retry} disabled={asking || historyLoading}>{tr('重试', 'Retry')}</button>}</div>
        </div>
      </aside>
    </div>
    <button className="mobile-tutor-fab button primary" onClick={() => setMobileTutor(true)}><Icon name="spark" />{tr('询问导师', 'Ask tutor')}</button>
  </div>;
}

function ClassAnalyticsPicker({navigate,tr}) {
  const [rows,setRows]=useState([]),[error,setError]=useState('');
  useEffect(()=>{accountApi.classes('teacher').then(setRows).catch(e=>setError(e.message))},[]);
  return <div className="management-page" data-no-translate="true"><h1>{tr('选择班级','Choose a classroom')}</h1>{error&&<p role="alert">{error}</p>}{rows.map(c=><button className="button secondary" key={c.id} onClick={()=>navigate(`class/${c.id}`)}>{c.name}</button>)}<button className="button primary" onClick={()=>navigate('classrooms')}>{tr('班级管理','Manage classrooms')}</button></div>;
}
function TeacherArea({ route, navigate, tr, user }) {
  if (route === 'students') return <><button className="back-button" onClick={() => navigate('teacher')}><Icon name="back" size={16} />{tr('返回教师主页', 'Back to dashboard')}</button><StudentAnalytics onBack={() => navigate('teacher')} /></>;
  if (route === 'class') return <Classrooms user={user} tr={tr} onAnalytics={id => navigate(`class/${id}`)} />;
  if (route.startsWith('class/')) return <ClassAnalytics classroomId={Number(route.split('/')[1])} onBack={() => navigate('classrooms')} />;
  if (route === 'question-bank') return <><button className="back-button" onClick={() => navigate('teacher')}><Icon name="back" size={16} />{tr('返回教师主页', 'Back to dashboard')}</button><QuestionBank onBack={() => navigate('teacher')} onCreateQuestion={() => navigate('create-question')} /></>;
  if (route === 'create-question') return <CreateQuestion onBack={() => navigate('question-bank')} onCreated={() => navigate('question-bank')} />;
  return <TeacherDashboard onOpenAnalytics={() => navigate('students')} onOpenClassAnalytics={() => navigate('classrooms')} onOpenQuestionBank={() => navigate('question-bank')} onOpenCreateQuestion={() => navigate('create-question')} />;
}

class PageErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) { console.error('Page render failed', error, info); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="notice error" role="alert"><span>{this.props.tr('页面加载失败，请重试。', 'The page failed to render. Please retry.')}</span><button className="button secondary" onClick={() => this.setState({ failed: false })}>{this.props.tr('重试', 'Retry')}</button></div>;
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState(location.hash.replace(/^#\/?/, '') || 'home');
  const { language, setLanguage } = useI18n();
  const [completed, setCompleted] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [routeError, setRouteError] = useState('');
  const tr = useCallback((zh, en) => language === 'zh' ? zh : en, [language]);
  const navigate = useCallback(next => { location.hash = `/${next}`; setRoute(next); window.scrollTo(0, 0); }, []);

  useEffect(() => {
    const onHash = () => setRoute(location.hash.replace(/^#\/?/, '') || 'home');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const loadSubmissions = useCallback(async account => {
    if (account.role !== 'student') return;
    const rows = await api.submissions(account.student_id);
    setSubmissions(rows); setCompleted([...new Set(rows.map(item => item.assignment_id))]);
  }, []);

  useEffect(() => {
    let active = true;
    api.me().then(async account => {
      if (!active || !account) return;
      setUser(account);
      try { await loadSubmissions(account); } catch { /* dashboard exposes its own errors */ }
    }).catch(() => { if (active) clearSession(); }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [loadSubmissions]);

  useEffect(() => {
    if (!user || user.role !== 'student' || !route.startsWith('assignment/')) { setAssignment(null); return; }
    let active = true;
    const id = Number(route.split('/')[1]);
    setAssignment(null); setLoading(true); setRouteError('');
    (async () => {
      try {
        const found = await api.assignment(id);
        if (active) setAssignment(found);
      } catch (err) { if (active) setRouteError(err.message); } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [route, user]);

  const logout = async () => {
    try { await api.logout(); } catch { /* local sign-out still succeeds */ }
    clearSession(); setUser(null); setSubmissions([]); setCompleted([]); setAssignment(null); navigate('home');
  };

  if (loading && !user) return <div className="app-loading"><Brand /><Spinner /><p>{tr('正在进入学习空间…', 'Opening your workspace…')}</p></div>;
  if (!user) return <AuthScreen tr={tr} language={language} setLanguage={setLanguage} onAuthenticated={account => { setUser(account); loadSubmissions(account).catch(() => {}); navigate(account.role === 'teacher' ? 'teacher' : 'home'); }} />;

  const workspace = user.role === 'student' && route.startsWith('assignment/');
  return <Shell user={user} route={route} navigate={navigate} onLogout={logout} tr={tr} language={language} setLanguage={setLanguage}>
    <PageErrorBoundary key={`${user.role}:${route}`} tr={tr}>{route==='account'?<AccountSettings user={user} tr={tr} onUser={u=>{setUser(u);localStorage.setItem('agenticTutorAuthUser',JSON.stringify(u))}} onLogout={logout}/>:route==='classrooms'?<Classrooms user={user} tr={tr} onAnalytics={id=>navigate(`class/${id}`)}/>:user.role === 'teacher' ? <div data-legacy-i18n="true"><TeacherArea route={route} navigate={navigate} tr={tr} user={user} /></div> : workspace ? (loading && !assignment ? <div className="empty-state"><Spinner /><p>{tr('正在加载任务…', 'Loading task…')}</p></div> : routeError ? <div className="notice error"><Icon name="alert" />{routeError}</div> : assignment ? <Workspace key={assignment.id} user={user} assignment={assignment} onBack={() => navigate('home')} submissions={submissions} onSubmitted={row => { setSubmissions(prev => [...prev, row]); setCompleted(prev => prev.includes(row.assignment_id) ? prev : [...prev, row.assignment_id]); }} tr={tr} language={language} /> : null) : <StudentHome user={user} completed={completed} submissions={submissions} onOpen={item => navigate(`assignment/${item.id}`)} tr={tr} language={language} />}</PageErrorBoundary>
  </Shell>;
}
