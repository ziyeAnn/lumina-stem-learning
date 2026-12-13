import { useState } from 'react';
import PropTypes from 'prop-types';

import {
  createQuestionBankItem
} from '../../services/api';

import { useI18n } from '../../i18n/index.jsx';


const QUESTION_TYPES = [
  'coding_task',
  'debugging',
  'conceptual',
  'api_usage',
  'code_review'
];

const COLORS = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  border: '#E3E8EF',
  text: '#172033',
  textSecondary: '#667085',
  textMuted: '#98A2B3',
  navy: '#243B53',
  navyDark: '#172B3F',
  indigo: '#5A67D8',
  green: '#2F7D68',
  greenSoft: '#EAF6F2',
  amberSoft: '#FFF7E0',
  danger: '#B42318'
};


function textToList(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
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


function CreateQuestion({
  onBack,
  onCreated
}) {
  const { t } = useI18n();

  const [form, setForm] = useState({
    title: '',
    description: '',
    starter_code: '',
    learning_objective: '',
    function_name: '',
    language: 'Python',
    difficulty: '',
    question_type: 'conceptual',
    learning_objectives: '',
    concepts: 'python',
    constraints: '',
    visible_examples: '[]',
    hidden_tests: '[]',
    reference_solution: '',
    source_url: '',
    quality_score: '',
    is_validated: false,
    max_hint_level: 2
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');


  const setField = (field, value) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };


  const handleSubmit = async event => {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage('');

      if (!form.title.trim()) {
        throw new Error('请输入题目标题。');
      }

      if (!form.description.trim()) {
        throw new Error('请输入题目描述。');
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        starter_code: form.starter_code || null,
        learning_objective:
          form.learning_objective || null,
        function_name: form.function_name || null,
        language: form.language || 'Python',
        difficulty: form.difficulty || null,
        question_type: form.question_type,
        learning_objectives:
          textToList(form.learning_objectives),
        concepts: textToList(form.concepts),
        constraints: textToList(form.constraints),
        visible_examples: parseJsonArray(
          form.visible_examples,
          'Visible examples'
        ),
        hidden_tests: parseJsonArray(
          form.hidden_tests,
          'Hidden tests'
        ),
        reference_solution:
          form.reference_solution || null,
        source: 'teacher',
        source_url: form.source_url || null,
        source_external_id: null,
        quality_score:
          form.quality_score === ''
            ? null
            : Number(form.quality_score),
        is_validated: Boolean(form.is_validated),
        max_hint_level: Number(form.max_hint_level)
      };

      const created = await createQuestionBankItem(payload);

      setMessage(
        `Question #${created.id} 已保存到 Question Bank ✓`
      );

      if (onCreated) {
        setTimeout(() => onCreated(created), 450);
      }
    } catch (error) {
      console.error(error);
      setMessage(`创建失败：${error.message}`);
    } finally {
      setSaving(false);
    }
  };


  const inputStyle = {
    width: '100%',
    padding: '11px 13px',
    border: `1px solid ${COLORS.border}`,
    borderRadius: '9px',
    boxSizing: 'border-box',
    fontSize: '14px',
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    outline: 'none'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontSize: '12px',
    fontWeight: 700,
    color: COLORS.textSecondary
  };

  const cardStyle = {
    backgroundColor: COLORS.surface,
    border: `1px solid ${COLORS.border}`,
    borderRadius: '16px',
    boxShadow: '0 8px 28px rgba(23, 32, 51, 0.055)'
  };


  return (
    <div
      style={{
        minHeight: 'calc(100vh - 52px)',
        backgroundColor: COLORS.background,
        padding: '30px clamp(20px, 4vw, 58px)',
        color: COLORS.text
      }}
    >
      <div
        style={{
          maxWidth: '1150px',
          margin: '0 auto'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            alignItems: 'center',
            marginBottom: '22px'
          }}
        >
          <div>
            <div
              style={{
                color: COLORS.indigo,
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase'
              }}
            >
              {t('Instructor-authored content')}
            </div>

            <h1
              style={{
                margin: '6px 0 5px',
                color: COLORS.navyDark
              }}
            >
              {t('Create Question')}
            </h1>

            <div
              style={{
                color: COLORS.textSecondary,
                fontSize: '14px'
              }}
            >
              {t('Create a reusable question-bank item first, then review and publish it to a course.')}
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            style={{
              border: `1px solid ${COLORS.border}`,
              backgroundColor: COLORS.surface,
              color: COLORS.text,
              borderRadius: '9px',
              padding: '10px 14px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {t('← Question Bank')}
          </button>
        </div>

        {message && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              marginBottom: '16px',
              backgroundColor: message.includes('✓')
                ? COLORS.greenSoft
                : COLORS.amberSoft,
              color: message.includes('失败')
                ? COLORS.danger
                : COLORS.text,
              border: `1px solid ${COLORS.border}`
            }}
          >
            {message}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            ...cardStyle,
            padding: '24px'
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px 20px'
            }}
          >
            <Field label={t('Title')} labelStyle={labelStyle} full>
              <input
                value={form.title}
                onChange={e => setField('title', e.target.value)}
                placeholder={t('e.g. Sum Even Numbers')}
                style={inputStyle}
              />
            </Field>

            <Field label={t('Question Type')} labelStyle={labelStyle}>
              <select
                value={form.question_type}
                onChange={e =>
                  setField('question_type', e.target.value)
                }
                style={inputStyle}
              >
                {QUESTION_TYPES.map(type => (
                  <option key={type} value={type}>
                    {t(type)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t('Language')} labelStyle={labelStyle}>
              <input
                value={form.language}
                onChange={e =>
                  setField('language', e.target.value)
                }
                style={inputStyle}
              />
            </Field>

            <Field label={t('Difficulty')} labelStyle={labelStyle}>
              <input
                value={form.difficulty}
                onChange={e =>
                  setField('difficulty', e.target.value)
                }
                placeholder={t('easy / medium / hard')}
                style={inputStyle}
              />
            </Field>

            <Field label={t('Max Hint Level')} labelStyle={labelStyle}>
              <input
                type="number"
                min="0"
                value={form.max_hint_level}
                onChange={e =>
                  setField('max_hint_level', e.target.value)
                }
                style={inputStyle}
              />
            </Field>

            <Field
              label={t('Description')}
              labelStyle={labelStyle}
              full
            >
              <textarea
                rows="8"
                value={form.description}
                onChange={e =>
                  setField('description', e.target.value)
                }
                style={{
                  ...inputStyle,
                  resize: 'vertical'
                }}
              />
            </Field>

            <Field
              label={t('Learning Objective')}
              labelStyle={labelStyle}
              full
            >
              <input
                value={form.learning_objective}
                onChange={e =>
                  setField(
                    'learning_objective',
                    e.target.value
                  )
                }
                style={inputStyle}
              />
            </Field>

            <Field label={t('Concepts')} labelStyle={labelStyle}>
              <input
                value={form.concepts}
                onChange={e =>
                  setField('concepts', e.target.value)
                }
                placeholder="python, loops, modulo"
                style={inputStyle}
              />
            </Field>

            <Field label={t('Function Name')} labelStyle={labelStyle}>
              <input
                value={form.function_name}
                onChange={e =>
                  setField('function_name', e.target.value)
                }
                placeholder={t('Optional')}
                style={inputStyle}
              />
            </Field>

            <Field
              label={t('Learning Objectives (comma-separated)')}
              labelStyle={labelStyle}
              full
            >
              <input
                value={form.learning_objectives}
                onChange={e =>
                  setField(
                    'learning_objectives',
                    e.target.value
                  )
                }
                style={inputStyle}
              />
            </Field>

            <Field
              label={t('Starter Code')}
              labelStyle={labelStyle}
              full
            >
              <textarea
                rows="8"
                value={form.starter_code}
                onChange={e =>
                  setField('starter_code', e.target.value)
                }
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  fontFamily: 'monospace'
                }}
              />
            </Field>

            <Field
              label={t('Visible Examples (JSON array)')}
              labelStyle={labelStyle}
              full
            >
              <textarea
                rows="6"
                value={form.visible_examples}
                onChange={e =>
                  setField(
                    'visible_examples',
                    e.target.value
                  )
                }
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  fontFamily: 'monospace'
                }}
              />
            </Field>

            <Field
              label={t('Hidden Tests (JSON array)')}
              labelStyle={labelStyle}
              full
            >
              <textarea
                rows="8"
                value={form.hidden_tests}
                onChange={e =>
                  setField('hidden_tests', e.target.value)
                }
                placeholder={'[{"input": [[2,4,6]], "expected": 12}]'}
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  fontFamily: 'monospace'
                }}
              />
            </Field>

            <Field
              label={t('Reference Solution / Answer')}
              labelStyle={labelStyle}
              full
            >
              <textarea
                rows="8"
                value={form.reference_solution}
                onChange={e =>
                  setField(
                    'reference_solution',
                    e.target.value
                  )
                }
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  fontFamily: 'monospace'
                }}
              />
            </Field>

            <Field label={t('Source URL')} labelStyle={labelStyle}>
              <input
                value={form.source_url}
                onChange={e =>
                  setField('source_url', e.target.value)
                }
                placeholder={t('Optional')}
                style={inputStyle}
              />
            </Field>

            <Field label={t('Quality Score (0-1)')} labelStyle={labelStyle}>
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={form.quality_score}
                onChange={e =>
                  setField('quality_score', e.target.value)
                }
                style={inputStyle}
              />
            </Field>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '18px',
              fontSize: '13px',
              fontWeight: 700
            }}
          >
            <input
              type="checkbox"
              checked={form.is_validated}
              onChange={e =>
                setField('is_validated', e.target.checked)
              }
            />
            Mark as validated
          </label>

          <div
            style={{
              marginTop: '20px',
              display: 'flex',
              justifyContent: 'flex-end'
            }}
          >
            <button
              type="submit"
              disabled={saving}
              style={{
                border: 'none',
                backgroundColor: COLORS.green,
                color: '#fff',
                borderRadius: '9px',
                padding: '11px 18px',
                fontWeight: 750,
                cursor: 'pointer',
                opacity: saving ? 0.6 : 1
              }}
            >
              {saving
                ? t('Saving...')
                : t('Save to Question Bank')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


function Field({
  label,
  labelStyle,
  children,
  full = false
}) {
  return (
    <div
      style={{
        gridColumn: full ? '1 / -1' : 'auto'
      }}
    >
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}


CreateQuestion.propTypes = {
  onBack: PropTypes.func.isRequired,
  onCreated: PropTypes.func
};


Field.propTypes = {
  label: PropTypes.string.isRequired,
  labelStyle: PropTypes.object.isRequired,
  children: PropTypes.node.isRequired,
  full: PropTypes.bool
};


export default CreateQuestion;
