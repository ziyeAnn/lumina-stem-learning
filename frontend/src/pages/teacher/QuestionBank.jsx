import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import './question-bank-workspace.css';

import {
  getQuestionBank,
  getTeacherCourses,
  publishQuestionBankItem,
  updateQuestionBankItem
} from '../../services/api';

import { useI18n } from '../../i18n/index.jsx';


const QUESTION_TYPES = [
  'coding_task',
  'debugging',
  'conceptual',
  'api_usage',
  'code_review'
];

function listToText(value) {
  return Array.isArray(value)
    ? value.join(', ')
    : '';
}


function textToList(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}


function prettyJson(value) {
  return JSON.stringify(
    Array.isArray(value) ? value : [],
    null,
    2
  );
}


function parseJsonArray(value, label) {
  const text = String(value || '').trim();

  if (!text) {
    return [];
  }

  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${label} 必须是合法 JSON。`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`${label} 必须是 JSON array。`);
  }

  return parsed;
}


function buildEditor(item) {
  if (!item) {
    return null;
  }

  return {
    id: item.id,
    title: item.title || '',
    description: item.description || '',
    starter_code: item.starter_code || '',
    learning_objective: item.learning_objective || '',
    function_name: item.function_name || '',
    language: item.language || 'Python',
    difficulty: item.difficulty || '',
    question_type: item.question_type || 'conceptual',
    learning_objectives: listToText(item.learning_objectives),
    concepts: listToText(item.concepts),
    constraints: listToText(item.constraints),
    visible_examples: prettyJson(item.visible_examples),
    hidden_tests: prettyJson(item.hidden_tests),
    reference_solution: item.reference_solution || '',
    source: item.source || 'teacher',
    source_url: item.source_url || '',
    quality_score:
      item.quality_score === null || item.quality_score === undefined
        ? ''
        : String(item.quality_score),
    is_validated: Boolean(item.is_validated),
    max_hint_level: item.max_hint_level ?? 2
  };
}


function QuestionBank({
  onBack,
  onCreateQuestion
}) {
  const { language } = useI18n();
  const tr = (zh, en) => language === 'zh' ? zh : en;
  const [languageFilter, setLanguageFilter] = useState('');
  const [preview, setPreview] = useState(false);

  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [validatedFilter, setValidatedFilter] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [editor, setEditor] = useState(null);

  const [publishCourseId, setPublishCourseId] = useState('');
  const [publishHintLevel, setPublishHintLevel] = useState(2);


  const loadItems = async () => {
    try {
      setLoading(true);
      setMessage('');

      const data = await getQuestionBank({
        question_type: typeFilter || undefined,
        source: sourceFilter || undefined,
        is_validated:
          validatedFilter === ''
            ? undefined
            : validatedFilter === 'true',
        limit: 500
      });

      setItems(data);

      if (data.length > 0) {
        const stillExists = data.some(
          item => item.id === selectedId
        );

        if (!stillExists) {
          setPublishHintLevel(data[0].max_hint_level ?? 2);
          setSelectedId(data[0].id);
          setEditor(buildEditor(data[0]));
        } else {
          const selected = data.find(
            item => item.id === selectedId
          );
          setEditor(buildEditor(selected));
        }
      } else {
        setSelectedId(null);
        setEditor(null);
      }
    } catch (error) {
      console.error(error);
      setMessage(tr(`题库加载失败：${error.message}`, `Question bank failed: ${error.message}`));
    } finally {
      setLoading(false);
    }
  };


  const loadCourses = async () => {
    try {
      const data = await getTeacherCourses();
      setCourses(data);

      if (data.length > 0) {
        setPublishCourseId(String(data[0].id));
      }
    } catch (error) {
      console.error(error);
      setMessage(tr(`课程加载失败：${error.message}`, `Courses failed: ${error.message}`));
    }
  };


  useEffect(() => {
    loadCourses();
  }, []);


  useEffect(() => {
    loadItems();
  }, [typeFilter, sourceFilter, validatedFilter]);


  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    

    return items.filter(item => {
      const haystack = [
        String(item.id),
        item.title,
        item.description,
        item.question_type,
        item.source,
        ...(item.concepts || [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(keyword) && (!languageFilter || (item.language || 'Python').toLowerCase() === languageFilter);
    });
  }, [items, search, languageFilter]);


  const selectItem = item => {
    setSelectedId(item.id);
    setEditor(buildEditor(item));
    setPublishHintLevel(item.max_hint_level ?? 2);
    setMessage('');
    setPreview(false);
  };


  const updateField = (field, value) => {
    setEditor(prev => ({
      ...prev,
      [field]: value
    }));
  };


  const handleSave = async () => {
    if (!editor) {
      return false;
    }

    try {
      setSaving(true);
      setMessage('');

      const payload = {
        title: editor.title.trim(),
        description: editor.description.trim(),
        starter_code: editor.starter_code || null,
        learning_objective:
          editor.learning_objective || null,
        function_name: editor.function_name || null,
        language: editor.language || 'Python',
        difficulty: editor.difficulty || null,
        question_type: editor.question_type,
        learning_objectives:
          textToList(editor.learning_objectives),
        concepts: textToList(editor.concepts),
        constraints: textToList(editor.constraints),
        visible_examples: parseJsonArray(
          editor.visible_examples,
          'Visible examples'
        ),
        hidden_tests: parseJsonArray(
          editor.hidden_tests,
          'Hidden tests'
        ),
        reference_solution:
          editor.reference_solution || null,
        source: editor.source || 'teacher',
        source_url: editor.source_url || null,
        quality_score:
          editor.quality_score === ''
            ? null
            : Number(editor.quality_score),
        is_validated: Boolean(editor.is_validated),
        max_hint_level: Number(editor.max_hint_level)
      };

      if (!Number.isInteger(payload.max_hint_level) || editor.max_hint_level === '' || payload.max_hint_level < 0 || payload.max_hint_level > 5) throw new Error(tr('提示等级须为 0–5 的整数','Hint level must be an integer from 0 to 5'));
      if (!payload.title || !payload.description) {
        throw new Error(tr('标题和描述不能为空。', 'Title and description are required.'));
      }

      const updated = await updateQuestionBankItem(
        editor.id,
        payload
      );

      setItems(prev =>
        prev.map(item =>
          item.id === updated.id
            ? updated
            : item
        )
      );

      setEditor(buildEditor(updated));
      setPublishHintLevel(updated.max_hint_level ?? 2);
      setMessage(tr('题目保存成功 ✓', 'Question saved ✓'));
      return true;
    } catch (error) {
      console.error(error);
      setMessage(tr(`保存失败：${error.message}`, `Save failed: ${error.message}`));
      return false;
    } finally {
      setSaving(false);
    }
  };


  const handlePublish = async () => {
    if (!editor) {
      return;
    }

    if (!publishCourseId) {
      setMessage(tr('请先选择要发布到的课程。', 'Select a course first.'));
      return;
    }

    try {
      setPublishing(true);
      setMessage('');
      if (dirty && !(await handleSave())) return;

      if (!Number.isInteger(Number(publishHintLevel)) || publishHintLevel === '' || Number(publishHintLevel) < 0 || Number(publishHintLevel) > 5) throw new Error(tr('提示等级须为 0–5 的整数','Hint level must be an integer from 0 to 5'));
      const assignment = await publishQuestionBankItem(
        editor.id,
        {
          course_id: Number(publishCourseId),
          max_hint_level: Number(publishHintLevel)
        }
      );

      setMessage(
        tr(`已发布为作业 #${assignment.id} ✓`, `Published as assignment #${assignment.id} ✓`)
      );
    } catch (error) {
      console.error(error);
      setMessage(tr(`发布失败：${error.message}`, `Publish failed: ${error.message}`));
    } finally {
      setPublishing(false);
    }
  };


  const busy = saving || publishing;
  const dirty = !!editor && JSON.stringify(editor) !== JSON.stringify(buildEditor(items.find(item => item.id === editor.id)));
  const types = { coding_task: '编程题', debugging: '调试题', conceptual: '概念题', api_usage: 'API 使用', code_review: '代码审查' };
  const typeName = value => language === 'zh' ? (types[value] || value) : ({coding_task:'Coding',debugging:'Debugging',conceptual:'Conceptual',api_usage:'API usage',code_review:'Code review'}[value] || value);
  const safeChange = action => { if (!busy && (!dirty || window.confirm(tr('有未保存的修改，确定离开？','Discard unsaved changes?')))) action(); };
  const field = (key, zh, en, options = {}) => <label className={'qb-field' + (options.full ? ' qb-full' : '')}>
    <span>{tr(zh,en)}</span>
    {options.area ? <textarea className={options.code ? 'qb-code' : ''} rows={options.rows || 4} value={editor[key]} onChange={e=>updateField(key,e.target.value)} disabled={busy}/>
      : <input type={options.type || 'text'} min={options.min} max={options.max} step={options.step} value={editor[key]} placeholder={options.placeholder} onChange={e=>updateField(key,e.target.value)} disabled={busy}/>}
  </label>;
  return <div className="qb-workspace workspace" data-no-translate="true">
    <aside className="qb-sidebar qb-panel">
      <div className="qb-list-head">
        <div className="qb-heading"><h1>{tr('题库管理','Question bank')}</h1><span>{tr(`显示 ${filteredItems.length} 条`, `${filteredItems.length} shown`)}</span></div>
        <input className="qb-search" aria-label={tr('搜索题目','Search questions')} placeholder={tr('搜索标题、知识点、编号…','Search title, concept, ID…')} value={search} onChange={e=>setSearch(e.target.value)}/>
        <div className="qb-filters">
          {[['','全部','All'],['false','待审核','Pending'],['true','已验证','Validated']].map(([v,zh,en])=><button key={v} type="button" className={'qb-filter '+(validatedFilter===v?'active':'')} disabled={busy} onClick={()=>safeChange(()=>setValidatedFilter(v))}>{tr(zh,en)}</button>)}
        </div>
        <div className="qb-filter-selects">
          <select aria-label={tr('题型','Question type')} value={typeFilter} disabled={busy} onChange={e=>safeChange(()=>setTypeFilter(e.target.value))}><option value="">{tr('全部题型','All types')}</option>{QUESTION_TYPES.map(v=><option key={v} value={v}>{typeName(v)}</option>)}</select>
          <select aria-label={tr('来源','Source')} value={sourceFilter} disabled={busy} onChange={e=>safeChange(()=>setSourceFilter(e.target.value))}><option value="">{tr('全部来源','All sources')}</option><option value="stackoverflow">Stack Overflow</option><option value="teacher">{tr('教师','Teacher')}</option></select>
          <select aria-label={tr('语言','Language')} value={languageFilter} onChange={e=>setLanguageFilter(e.target.value)}><option value="">{tr('全部语言','All languages')}</option>{[...new Set(items.map(i=>(i.language||'Python').toLowerCase()))].sort().map(v=><option key={v} value={v}>{v}</option>)}</select>
        </div>
      </div>
      <div className="qb-list">
        {loading ? <p className="qb-empty">{tr('正在加载题库…','Loading questions…')}</p> : !filteredItems.length ? <p className="qb-empty">{tr('没有匹配的题目','No matching questions')}</p> : filteredItems.map(item=><button key={item.id} type="button" aria-pressed={selectedId===item.id} disabled={busy} className={'qb-item '+(selectedId===item.id?'active':'')} onClick={()=>safeChange(()=>selectItem(item))}>
          <div className="qb-item-top"><strong>#{item.id} {item.title}</strong><span className={'qb-status '+(item.is_validated?'verified':'pending')}>{item.is_validated?tr('已验证','Validated'):tr('待审核','Pending')}</span></div>
          <div className="qb-tags">{[item.language || 'Python', ...(Array.isArray(item.concepts)?item.concepts.slice(0,3):[])].map((v,i)=><span key={i}>{v}</span>)}</div>
          <small>{typeName(item.question_type)} · {item.source}</small>
        </button>)}
      </div>
      <div className="qb-list-foot"><button className="qb-button secondary" onClick={()=>safeChange(onBack)} disabled={busy}>{tr('返回主页','Back')}</button><button className="qb-button primary" onClick={()=>safeChange(onCreateQuestion)} disabled={busy}>{tr('+ 创建题目','+ New question')}</button></div>
    </aside>
    <main className="qb-editor">
      {message && <div role="status" className="qb-message">{message}</div>}
      {!editor ? <div className="qb-panel qb-empty">{tr('请选择一道题目进行审核','Select a question to review')}</div> : <>
        <header className="qb-panel qb-editor-head"><div><h2>{tr('审核题目','Review question')} #{editor.id}</h2><div className="qb-meta">{editor.language} · {editor.source} · {typeName(editor.question_type)}{dirty ? tr(' · 未保存',' · Unsaved') : ''}</div></div><label className="qb-validated"><input type="checkbox" checked={editor.is_validated} onChange={e=>updateField('is_validated',e.target.checked)} disabled={busy}/>{tr('已验证','Validated')}</label></header>
        <div className="qb-editor-scroll">
          <section className="qb-panel qb-section"><h3>{tr('▤ 基本信息','▤ Basic information')}</h3><div className="qb-fields">
            {field('title','标题','Title',{full:true})}
            <label className="qb-field"><span>{tr('题型','Question type')}</span><select value={editor.question_type} disabled={busy} onChange={e=>updateField('question_type',e.target.value)}>{QUESTION_TYPES.map(v=><option key={v} value={v}>{typeName(v)}</option>)}</select></label>
            {field('source','来源','Source')}{field('language','语言','Language')}{field('difficulty','难度','Difficulty',{placeholder:'easy / medium / hard'})}{field('max_hint_level','最大提示等级','Max hint level',{type:'number',min:0,max:5})}{field('quality_score','质量评分','Quality score',{type:'number',step:'any'})}{field('concepts','知识点（逗号分隔）','Concepts (comma separated)',{full:true})}
          </div></section>
          <section className="qb-panel qb-section"><h3>{tr('▤ 题目内容','▤ Question content')}</h3><div className="qb-fields">{field('description','描述','Description',{full:true,area:true,rows:5})}{field('learning_objective','学习目标','Learning objective',{full:true})}{field('learning_objectives','其他学习目标（逗号分隔）','Additional objectives (comma separated)')}{field('constraints','约束（逗号分隔）','Constraints (comma separated)')}{field('visible_examples','公开示例（JSON 数组）','Visible examples (JSON array)',{area:true,code:true,full:true,rows:3})}</div></section>
          <section className="qb-panel qb-section"><h3>{tr('‹/› 代码与测试','‹/› Code and tests')}</h3><div className="qb-fields">{field('function_name','函数名','Function name')}{field('source_url','来源链接','Source URL')}{field('starter_code','初始代码','Starter code',{area:true,code:true,rows:5})}{field('hidden_tests','隐藏测试（JSON 数组）','Hidden tests (JSON array)',{area:true,code:true,rows:5})}</div><p className="qb-note">{tr('隐藏测试及参考答案仅供教师使用。','Hidden tests and reference answers are for teachers only.')}</p></section>
          <section className="qb-panel qb-section"><h3>{tr('✓ 参考答案','✓ Reference answer')}</h3><div className="qb-fields">{field('reference_solution','参考解答 / 答案','Reference solution / answer',{area:true,code:true,full:true,rows:5})}</div></section>
          <section className="qb-panel qb-section"><h3>{tr('▧ 发布到课程','▧ Publish to course')}</h3><div className="qb-fields"><label className="qb-field"><span>{tr('课程','Course')}</span><select value={publishCourseId} disabled={busy} onChange={e=>setPublishCourseId(e.target.value)}><option value="">{tr('选择课程','Select course')}</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label className="qb-field"><span>{tr('发布后的最大提示等级','Published max hint')}</span><input type="number" min="0" max="5" value={publishHintLevel} disabled={busy} onChange={e=>setPublishHintLevel(e.target.value)}/></label></div></section>
        </div>
        <footer className="qb-actions"><button className="qb-button secondary" onClick={()=>setPreview(true)} disabled={busy}>{tr('预览','Preview')}</button><button className="qb-button secondary" onClick={handleSave} disabled={busy}>{saving?tr('保存中…','Saving…'):tr('保存修改','Save changes')}</button><button className="qb-button publish" disabled={busy||!publishCourseId} onClick={()=>{if(window.confirm(tr('确认发布到所选课程？未保存的修改会先保存。','Publish to the selected course? Unsaved edits will be saved first.'))) handlePublish();}}>{publishing?tr('发布中…','Publishing…'):tr('发布','Publish')}</button></footer>
      </>}
    </main>
    {preview && editor && <div className="qb-overlay" onClick={()=>setPreview(false)}><section role="dialog" aria-modal="true" aria-label={tr('题目预览','Question preview')} className="qb-panel qb-preview" onClick={e=>e.stopPropagation()}><div className="qb-heading"><h2>{tr('学生可见内容预览','Student-facing preview')}</h2><button className="qb-button secondary" onClick={()=>setPreview(false)}>{tr('关闭','Close')}</button></div><h3>{editor.title}</h3><pre>{editor.description}</pre>{editor.learning_objective && <p>{editor.learning_objective}</p>}{editor.constraints && <p>{editor.constraints}</p>}{editor.visible_examples && <pre>{editor.visible_examples}</pre>}{editor.starter_code && <pre>{editor.starter_code}</pre>}</section></div>}
  </div>;
}
QuestionBank.propTypes = { onBack: PropTypes.func.isRequired, onCreateQuestion: PropTypes.func.isRequired };
export default QuestionBank;
