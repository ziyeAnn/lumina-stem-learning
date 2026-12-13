import { useCallback, useEffect, useMemo, useState } from 'react';
import { accountApi } from '../api';
import ClassroomManageModal from './ClassroomManageModal';
import './classroom-analytics.css';

const Icon = ({ name, size = 18 }) => {
  const paths = {
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></>,
    chart: <><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    filter: <path d="M4 5h16l-6 7v6l-4 2v-8z"/>,
    copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.book}</svg>;
};

const firstLetter = value => String(value || 'C').trim().charAt(0).toUpperCase();

export default function Classrooms({ user, tr, onAnalytics }) {
  const teacher = user?.role === 'teacher';
  const t = (zh, en) => (tr ? tr(zh, en) : zh);
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [invite, setInvite] = useState('');
  const [managed, setManaged] = useState(null);

  const refresh = useCallback(async () => {
    const [classData, courseData] = await Promise.all([
      accountApi.classes(user.role),
      teacher ? accountApi.courses() : Promise.resolve([]),
    ]);
    const safeRows = Array.isArray(classData) ? classData : [];
    setRows(safeRows);
    setCourses(Array.isArray(courseData) ? courseData : []);
    setManaged(current => current ? (safeRows.find(row => row.id === current.id) || current) : null);
    return safeRows;
  }, [user.role, teacher]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      accountApi.classes(user.role),
      teacher ? accountApi.courses() : Promise.resolve([]),
    ])
      .then(([classData, courseData]) => {
        if (!active) return;
        setRows(Array.isArray(classData) ? classData : []);
        setCourses(Array.isArray(courseData) ? courseData : []);
        setError('');
      })
      .catch(err => active && setError(err.message || t('班级数据加载失败。', 'Could not load classrooms.')))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [user.role, teacher]);

  const visible = useMemo(() => rows.filter(classroom => {
    const haystack = [classroom.name, classroom.description, classroom.teacher, classroom.invite_code,
      ...(classroom.courses || []).map(course => course.title)].join(' ').toLowerCase();
    const matchesSearch = haystack.includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'active' && !classroom.is_archived)
      || (statusFilter === 'archived' && classroom.is_archived);
    const hasCourses = (classroom.courses || []).length > 0;
    const matchesCourses = courseFilter === 'all'
      || (courseFilter === 'linked' && hasCourses)
      || (courseFilter === 'unlinked' && !hasCourses);
    return matchesSearch && matchesStatus && matchesCourses;
  }), [rows, search, statusFilter, courseFilter]);

  const perform = async action => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await action();
      await refresh();
      return result ?? true;
    } catch (err) {
      setError(err.message || t('操作失败，请重试。', 'Action failed. Please retry.'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const createClassroom = async event => {
    event.preventDefault();
    if (!newName.trim() || busy) return;
    setBusy(true); setCreateError(''); setError('');
    try {
      await accountApi.create(newName.trim(), newDescription.trim());
      await refresh();
      setNewName('');
      setNewDescription('');
      setCreateOpen(false);
      setNotice(t('班级创建成功。', 'Classroom created successfully.'));
    } catch (err) {
      setCreateError(err.message || t('班级创建失败，请重试。', 'Could not create classroom. Please retry.'));
    } finally { setBusy(false); }
  };

  const joinClassroom = async event => {
    event.preventDefault();
    if (!invite.trim() || busy) return;
    const result = await perform(() => accountApi.join(invite.trim().toUpperCase()));
    if (result) {
      setInvite('');
      setNotice(t('已成功加入班级。', 'You joined the classroom.'));
    }
  };

  const leaveClassroom = async classroom => {
    const ok = window.confirm(t(
      '退出后将无法继续访问该班级关联课程，但历史学习记录会保留。确认退出吗？',
      'Leaving removes access to this classroom’s linked courses, but learning history is retained. Continue?'
    ));
    if (!ok) return;
    if (await perform(() => accountApi.leave(classroom.id))) {
      setNotice(t('已退出班级。', 'You left the classroom.'));
    }
  };

  const copyInvite = async code => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setNotice(t('邀请码已复制。', 'Invitation code copied.'));
    } catch {
      setError(t('复制失败，请手动复制邀请码。', 'Could not copy. Please copy the invitation code manually.'));
    }
  };

  const updateManaged = updated => {
    if (!updated) return;
    setRows(current => current.map(row => row.id === updated.id ? updated : row));
    setManaged(updated);
  };

  const deleteManaged = id => {
    setRows(current => current.filter(row => row.id !== id));
    setManaged(null);
    setNotice(t('班级已删除，历史学习记录仍保留。', 'Classroom deleted. Historical learning records are retained.'));
  };

  return <main className="lm-class-page" data-no-translate="true">
    <header className="lm-page-heading">
      <div>
        <span className="lm-eyebrow">{teacher ? 'TEACHING WORKSPACE' : 'LEARNING WORKSPACE'}</span>
        <h1>{teacher ? t('班级中心', 'Class Center') : t('我的班级', 'My Classrooms')}</h1>
        <p>{teacher
          ? t('统一管理教学班级，并从班级卡片进入学习分析。', 'Manage your classrooms and open learning analytics from each class card.')
          : t('查看已加入的班级，或使用教师提供的邀请码加入新班级。', 'View your classes or join a new one using an invitation code.')}</p>
      </div>
      {teacher
        ? <button className="lm-primary-btn" onClick={() => { setCreateError(''); setCreateOpen(true); }}><Icon name="plus"/>{t('新建班级', 'New Classroom')}</button>
        : <form className="lm-join-inline" onSubmit={joinClassroom}>
            <input required value={invite} onChange={event => setInvite(event.target.value.toUpperCase())} placeholder={t('输入班级邀请码', 'Enter invitation code')}/>
            <button className="lm-primary-btn" disabled={busy || !invite.trim()}><Icon name="plus"/>{t('加入班级', 'Join')}</button>
          </form>}
    </header>

    {error && <div className="lm-alert error" role="alert">{error}<button onClick={() => setError('')} aria-label={t('关闭提示', 'Dismiss')}>×</button></div>}
    {notice && <div className="lm-alert success" role="status">{notice}<button onClick={() => setNotice('')} aria-label={t('关闭提示', 'Dismiss')}>×</button></div>}

    <div className="lm-class-toolbar">
      <label className="lm-search"><Icon name="search"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t('搜索班级名称、课程或邀请码…', 'Search classrooms, courses or invite codes…')}/></label>
      <label className="lm-filter"><Icon name="filter"/><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
        <option value="all">{t('全部状态', 'All statuses')}</option>
        <option value="active">{t('进行中', 'Active')}</option>
        <option value="archived">{t('已归档', 'Archived')}</option>
      </select></label>
      <label className="lm-filter"><select value={courseFilter} onChange={event => setCourseFilter(event.target.value)}>
        <option value="all">{t('全部课程状态', 'All course states')}</option>
        <option value="linked">{t('已关联课程', 'With courses')}</option>
        <option value="unlinked">{t('未关联课程', 'No courses')}</option>
      </select></label>
      <span className="lm-result-count">{visible.length} {t('个班级', 'classrooms')}</span>
    </div>

    {loading ? <div className="lm-empty"><span className="lm-spinner"/><p>{t('正在加载班级…', 'Loading classrooms…')}</p></div>
      : visible.length === 0 ? <div className="lm-empty">
          <span className="lm-empty-icon"><Icon name="users" size={27}/></span>
          <h3>{search || statusFilter !== 'all' || courseFilter !== 'all'
            ? t('没有找到匹配的班级', 'No matching classrooms')
            : teacher ? t('还没有创建班级', 'No classrooms yet') : t('暂未加入任何班级', 'You have not joined a classroom yet')}</h3>
          <p>{teacher
            ? t('创建班级后即可关联课程、邀请学生并查看班级学习分析。', 'Create a classroom to link courses, invite students and review learning analytics.')
            : t('向任课教师获取邀请码，即可加入班级。', 'Ask your instructor for an invitation code to join a classroom.')}</p>
          {teacher && <button className="lm-primary-btn" onClick={() => setCreateOpen(true)}><Icon name="plus"/>{t('创建第一个班级', 'Create your first classroom')}</button>}
        </div>
      : <div className="lm-class-grid">
          {visible.map((classroom, index) => <article className="lm-class-card" key={classroom.id}>
            <div className="lm-class-card-top">
              <span className={`lm-class-avatar lm-avatar-${index % 6}`}>{firstLetter(classroom.name)}</span>
              <div className="lm-class-title"><h2>{classroom.name}</h2><p>{classroom.description || (classroom.courses || []).slice(0, 2).map(course => course.title).join(' · ') || t('尚未关联课程', 'No linked courses')}</p></div>
              <span className={`lm-status ${classroom.is_archived ? 'archived' : ''}`}><i/>{classroom.is_archived ? t('已归档', 'Archived') : t('进行中', 'Active')}</span>
            </div>
            <div className="lm-class-stats">
              <div><Icon name="users"/><strong>{classroom.member_count ?? 0}</strong><span>{t('学生人数', 'Students')}</span></div>
              <div><Icon name="book"/><strong>{classroom.courses?.length ?? 0}</strong><span>{t('关联课程', 'Courses')}</span></div>
            </div>
            {!teacher && <div className="lm-student-meta"><span>{t('任课教师', 'Instructor')}</span><strong>{classroom.teacher || t('未提供', 'Not provided')}</strong></div>}
            {!teacher && classroom.courses?.length > 0 && <div className="lm-course-chips">{classroom.courses.map(course => <span key={course.id}>{course.title}</span>)}</div>}
            {teacher
              ? <div className="lm-card-actions">
                  <button className="lm-outline-btn" onClick={() => onAnalytics?.(classroom.id)}><Icon name="chart"/>{t('查看分析', 'View Analytics')}</button>
                  <button className="lm-primary-btn" onClick={() => { setError(''); setManaged(classroom); }}><Icon name="settings"/>{t('管理班级', 'Manage')}</button>
                </div>
              : <div className="lm-card-actions"><button className="lm-outline-btn lm-full-btn" disabled={busy || classroom.is_archived} onClick={() => leaveClassroom(classroom)}>{classroom.is_archived ? t('班级已归档', 'Class archived') : t('退出班级', 'Leave Classroom')}</button></div>}
          </article>)}
        </div>}

    {createOpen && <div className="lm-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setCreateOpen(false)}>
      <section className="lm-modal lm-modal-small" role="dialog" aria-modal="true" aria-labelledby="lm-create-title">
        <div className="lm-modal-head"><div><span className="lm-eyebrow">CLASSROOM SETUP</span><h2 id="lm-create-title">{t('新建班级', 'Create Classroom')}</h2><p>{t('创建后可在班级管理中关联课程并邀请学生。', 'After creation, link courses and invite students from classroom management.')}</p></div><button className="lm-icon-btn" onClick={() => setCreateOpen(false)} aria-label={t('关闭', 'Close')}>×</button></div>
        <form onSubmit={createClassroom}>
          {createError && <div className="lm-alert error" role="alert">{createError}</div>}
          <label className="lm-field">{t('班级名称', 'Classroom name')}<input autoFocus required maxLength={100} value={newName} onChange={event => setNewName(event.target.value)} placeholder={t('例如：2027 春季 Python 程序设计班', 'e.g. Spring 2027 Python Programming')}/></label>
          <label className="lm-field" style={{ marginTop: 15 }}>{t('班级描述（可选）', 'Description (optional)')}<textarea rows={3} maxLength={500} value={newDescription} onChange={event => setNewDescription(event.target.value)} placeholder={t('简要介绍课程或班级学习目标…', 'Briefly describe the class or its learning goals…')}/></label>
          <div className="lm-modal-actions"><button type="button" className="lm-outline-btn" onClick={() => setCreateOpen(false)}>{t('取消', 'Cancel')}</button><button className="lm-primary-btn" disabled={busy || !newName.trim()}>{busy ? t('正在创建…', 'Creating…') : t('创建班级', 'Create')}</button></div>
        </form>
      </section>
    </div>}

    {managed && teacher && <ClassroomManageModal
      classroom={managed}
      courses={courses}
      tr={tr}
      onClose={() => setManaged(null)}
      onUpdated={updateManaged}
      onDeleted={deleteManaged}
    />}
  </main>;
}
