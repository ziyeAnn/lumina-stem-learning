import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { accountApi } from '../api';

const TABS = [
  ['general', '基本信息', 'General'],
  ['members', '班级成员', 'Members'],
  ['courses', '关联课程', 'Courses'],
  ['invite', '邀请码', 'Invitation'],
  ['settings', '班级设置', 'Settings'],
];
const initial = value => String(value || 'U').trim().charAt(0).toUpperCase();

export default function ClassroomManageModal({ classroom, courses = [], tr, onClose, onUpdated, onDeleted }) {
  const t = (zh, en) => (tr ? tr(zh, en) : zh);
  const [tab, setTab] = useState('general');
  const [name, setName] = useState(classroom.name || '');
  const [description, setDescription] = useState(classroom.description || '');
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [courseToLink, setCourseToLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);

  const linkedCourses = Array.isArray(classroom.courses) ? classroom.courses : [];
  const availableCourses = useMemo(() => courses.filter(course => !linkedCourses.some(linked => linked.id === course.id)), [courses, linkedCourses]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = event => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, busy]);

  useEffect(() => {
    if (tab !== 'members') return;
    let active = true;
    setMembersLoading(true);
    accountApi.members(classroom.id)
      .then(rows => active && setMembers(Array.isArray(rows) ? rows : []))
      .catch(err => active && setError(err.message || t('无法加载班级成员。', 'Could not load classroom members.')))
      .finally(() => active && setMembersLoading(false));
    return () => { active = false; };
  }, [tab, classroom.id]);

  const run = async (action, successMessage, after) => {
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await action();
      if (result && typeof result === 'object' && result.id) onUpdated?.(result);
      if (successMessage) setNotice(successMessage);
      if (after) await after(result);
      return result ?? true;
    } catch (err) {
      setError(err.message || t('操作失败，请重试。', 'Action failed. Please retry.'));
      return false;
    } finally { setBusy(false); }
  };

  const saveGeneral = async event => {
    event?.preventDefault?.();
    if (!name.trim()) { setError(t('班级名称不能为空。', 'Class name cannot be empty.')); return; }
    await run(
      () => accountApi.updateClassroom(classroom.id, { name: name.trim(), description: description.trim() }),
      t('班级信息已保存。', 'Classroom details saved.')
    );
  };

  const copyInvite = async () => {
    if (!classroom.invite_code) return;
    try {
      await navigator.clipboard.writeText(classroom.invite_code);
      setNotice(t('邀请码已复制。', 'Invitation code copied.'));
      setError('');
    } catch { setError(t('复制失败，请手动复制。', 'Copy failed. Please copy the code manually.')); }
  };

  const resetInvite = async () => {
    const result = await run(
      () => accountApi.reset(classroom.id),
      t('邀请码已重置，旧邀请码立即失效。', 'Invitation code reset. The previous code is now invalid.')
    );
    if (result && typeof result === 'object') setConfirmReset(false);
  };

  const linkCourse = async event => {
    event?.preventDefault?.();
    if (!courseToLink) return;
    const result = await run(
      () => accountApi.link(classroom.id, Number(courseToLink)),
      t('课程关联成功。', 'Course linked successfully.')
    );
    if (result) setCourseToLink('');
  };

  const unlinkCourse = async courseId => {
    await run(
      () => accountApi.unlink(classroom.id, courseId),
      t('课程关联已解除。', 'Course unlinked.')
    );
  };

  const removeMember = async student => {
    const result = await run(
      () => accountApi.remove(classroom.id, student.id),
      t('学生已从班级移除。', 'Student removed from classroom.'),
      async () => setMembers(await accountApi.members(classroom.id))
    );
    if (result) setRemoveTarget(null);
  };

  const archive = async () => {
    const result = await run(
      () => accountApi.archive(classroom.id),
      t('班级已归档。学生将无法通过此班级访问关联课程。', 'Classroom archived. Students can no longer access linked courses through this classroom.')
    );
    if (result) setConfirmArchive(false);
  };

  const restore = async () => {
    await run(
      () => accountApi.restore(classroom.id),
      t('班级已恢复为进行中状态。', 'Classroom restored and active again.')
    );
  };

  const deleteClassroom = async () => {
    if (deleteText !== classroom.name) return;
    const result = await run(
      () => accountApi.deleteClassroom(classroom.id),
      null
    );
    if (result) onDeleted?.(classroom.id);
  };

  const body = tab === 'general' ? <form className="lm-tab-panel" onSubmit={saveGeneral}>
    <div className="lm-form-intro"><span className="lm-class-avatar">{initial(classroom.name)}</span><div><strong>{classroom.name}</strong><p>{t('更新班级名称与介绍，这些信息会显示在班级卡片中。', 'Update the classroom name and description shown on the class card.')}</p></div></div>
    <label className="lm-field">{t('班级名称', 'Classroom name')}<input required maxLength={100} value={name} onChange={event => setName(event.target.value)}/></label>
    <label className="lm-field">{t('班级描述', 'Description')}<textarea rows={4} maxLength={500} value={description} onChange={event => setDescription(event.target.value)} placeholder={t('介绍班级、课程或学习目标…', 'Describe the class, course or learning goals…')}/></label>
    <div className="lm-state-summary"><span>{t('当前状态', 'Current status')}</span><strong className={classroom.is_archived ? 'archived' : 'active'}>{classroom.is_archived ? t('已归档', 'Archived') : t('进行中', 'Active')}</strong></div>
    <div className="lm-modal-actions"><button className="lm-primary-btn" disabled={busy || !name.trim()}>{busy ? t('保存中…', 'Saving…') : t('保存修改', 'Save changes')}</button></div>
  </form> : null;

  const membersBody = tab === 'members' ? <div className="lm-tab-panel">
    <div className="lm-section-title"><div><h3>{t('班级成员', 'Class members')}</h3><p>{t('查看已加入该班级的学生。移除成员不会删除其账号或历史学习记录。', 'Review students in this classroom. Removing a member does not delete their account or learning history.')}</p></div><span className="lm-count-pill">{members.length} {t('人', 'members')}</span></div>
    {membersLoading ? <div className="lm-tab-empty">{t('正在加载成员…', 'Loading members…')}</div> : members.length ? <div className="lm-member-list">{members.map(student => <div className="lm-member-row" key={student.id}>
      <span className="lm-member-avatar">{initial(student.name)}</span><span className="lm-member-info"><strong>{student.name}</strong><small>{student.email}</small></span>
      {removeTarget === student.id ? <span className="lm-row-confirm"><button className="lm-text-danger" disabled={busy} onClick={() => removeMember(student)}>{t('确认移除', 'Confirm')}</button><button className="lm-text-muted" onClick={() => setRemoveTarget(null)}>{t('取消', 'Cancel')}</button></span> : <button className="lm-text-danger" disabled={busy || classroom.is_archived} onClick={() => setRemoveTarget(student.id)}>{t('移除', 'Remove')}</button>}
    </div>)}</div> : <div className="lm-tab-empty"><span>♙</span><strong>{t('还没有学生加入这个班级', 'No students have joined this classroom yet')}</strong><p>{t('将邀请码分享给学生，他们即可加入班级。', 'Share the invitation code with students so they can join.')}</p></div>}
  </div> : null;

  const coursesBody = tab === 'courses' ? <div className="lm-tab-panel">
    <div className="lm-section-title"><div><h3>{t('关联课程', 'Linked courses')}</h3><p>{t('班级成员可以访问此处关联的课程。', 'Class members can access courses linked to this classroom.')}</p></div><span className="lm-count-pill">{linkedCourses.length} {t('门课程', 'courses')}</span></div>
    {linkedCourses.length ? <div className="lm-course-list">{linkedCourses.map(course => <div className="lm-course-row" key={course.id}><span className="lm-course-icon">▤</span><span><strong>{course.title}</strong><small>{t('已关联课程', 'Linked course')}</small></span><button className="lm-text-danger" disabled={busy} onClick={() => unlinkCourse(course.id)}>{t('解除关联', 'Unlink')}</button></div>)}</div> : <div className="lm-tab-empty">{t('当前班级尚未关联课程。', 'No courses are linked to this classroom yet.')}</div>}
    <form className="lm-link-course-form" onSubmit={linkCourse}><label className="lm-field">{t('添加课程', 'Add a course')}<select value={courseToLink} onChange={event => setCourseToLink(event.target.value)}><option value="">{t('选择要关联的课程', 'Select a course to link')}</option>{availableCourses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><button className="lm-primary-btn" disabled={busy || classroom.is_archived || !courseToLink}><span>＋</span>{t('关联课程', 'Link course')}</button></form>
  </div> : null;

  const inviteBody = tab === 'invite' ? <div className="lm-tab-panel">
    <div className="lm-invite-hero"><span className="lm-invite-symbol">⌑</span><div><small>{t('学生加入班级时使用', 'Students use this code to join')}</small><strong>{classroom.invite_code || '—'}</strong><p>{t('请仅将邀请码分享给需要加入此班级的学生。', 'Share this invitation code only with students who should join this classroom.')}</p></div></div>
    <div className="lm-invite-actions"><button className="lm-outline-btn" onClick={copyInvite} disabled={!classroom.invite_code}><span>▢</span>{t('复制邀请码', 'Copy code')}</button><button className="lm-outline-btn" onClick={() => setConfirmReset(true)} disabled={busy || classroom.is_archived}>{t('重置邀请码', 'Reset code')}</button></div>
    {confirmReset && <div className="lm-inline-confirm"><div><strong>{t('确定重置邀请码？', 'Reset invitation code?')}</strong><p>{t('旧邀请码会立即失效，已经加入的学生不受影响。', 'The old code will stop working immediately. Existing members are unaffected.')}</p></div><div><button className="lm-text-muted" onClick={() => setConfirmReset(false)}>{t('取消', 'Cancel')}</button><button className="lm-text-danger" disabled={busy} onClick={resetInvite}>{t('确认重置', 'Confirm reset')}</button></div></div>}
  </div> : null;

  const settingsBody = tab === 'settings' ? <div className="lm-tab-panel lm-settings-panel">
    <section className="lm-setting-row"><div><h3>{t('班级归档', 'Archive classroom')}</h3><p>{t('结束当前教学班级。归档后学生不能通过此班级访问关联课程；恢复后可继续使用。', 'Close this classroom. Students lose access to linked courses through this class until it is restored.')}</p></div>{classroom.is_archived ? <button className="lm-outline-btn" disabled={busy} onClick={restore}>{t('恢复班级', 'Restore')}</button> : <button className="lm-outline-btn" disabled={busy} onClick={() => setConfirmArchive(true)}>{t('归档班级', 'Archive')}</button>}</section>
    {confirmArchive && <div className="lm-inline-confirm"><div><strong>{t('确认归档此班级？', 'Archive this classroom?')}</strong><p>{t('班级成员与历史记录会保留，你可以随时恢复。', 'Members and historical records are retained. You can restore it later.')}</p></div><div><button className="lm-text-muted" onClick={() => setConfirmArchive(false)}>{t('取消', 'Cancel')}</button><button className="lm-text-danger" disabled={busy} onClick={archive}>{t('确认归档', 'Confirm archive')}</button></div></div>}
    <section className="lm-danger-zone"><div><span className="lm-danger-eyebrow">DANGER ZONE</span><h3>{t('删除班级', 'Delete classroom')}</h3><p>{t('班级将从列表中移除，邀请码和成员关联失效。学生账号及历史学习记录会保留。', 'The classroom will be removed from the list and its invitation and membership links disabled. Student accounts and learning history are retained.')}</p></div>
      {!deleteOpen ? <button className="lm-danger-btn" disabled={busy} onClick={() => { setDeleteOpen(true); setDeleteText(''); }}>{t('删除班级', 'Delete classroom')}</button> : <div className="lm-delete-confirm"><label className="lm-field">{t('输入班级名称以确认删除', 'Type the classroom name to confirm')}<input autoFocus value={deleteText} onChange={event => setDeleteText(event.target.value)} placeholder={classroom.name}/></label><div className="lm-modal-actions"><button className="lm-outline-btn" onClick={() => { setDeleteOpen(false); setDeleteText(''); }}>{t('取消', 'Cancel')}</button><button className="lm-danger-btn" disabled={busy || deleteText !== classroom.name} onClick={deleteClassroom}>{busy ? t('删除中…', 'Deleting…') : t('确认删除', 'Confirm delete')}</button></div></div>}
    </section>
  </div> : null;

  const content = <div className="lm-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && !busy && onClose()}>
    <section className="lm-modal lm-manage-modal lm-manage-tabs-modal" role="dialog" aria-modal="true" aria-labelledby="lm-manage-title">
      <header className="lm-modal-head lm-manage-head"><div><span className="lm-eyebrow">CLASSROOM MANAGEMENT</span><h2 id="lm-manage-title">{t('管理班级', 'Manage Classroom')}</h2><p>{classroom.name}</p></div><button className="lm-icon-btn" onClick={onClose} disabled={busy} aria-label={t('关闭', 'Close')}>×</button></header>
      <nav className="lm-modal-tabs" aria-label={t('班级管理选项', 'Classroom management tabs')}>
        {TABS.map(([id, zh, en]) => <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => { setTab(id); setError(''); setNotice(''); }}>{t(zh, en)}</button>)}
      </nav>
      {error && <div className="lm-alert error lm-modal-alert" role="alert">{error}</div>}
      {notice && <div className="lm-alert success lm-modal-alert" role="status">{notice}</div>}
      <div className="lm-manage-scroll">
        {body || membersBody || coursesBody || inviteBody || settingsBody}
      </div>
      <footer className="lm-modal-footer"><span className="lm-muted">{classroom.is_archived ? t('此班级已归档', 'This classroom is archived') : t('班级状态：进行中', 'Status: Active')}</span><button className="lm-outline-btn" onClick={onClose} disabled={busy}>{t('关闭', 'Close')}</button></footer>
    </section>
  </div>;

  return createPortal(content, document.body);
}
