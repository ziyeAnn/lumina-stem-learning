import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import {
  getStudentAssignments,
  getStudentCourses
} from '../../services/api';

import { useI18n } from '../../i18n/index.jsx';


const TYPE_META = {
  coding_task: {
    label: 'Coding Task',
    icon: '💻',
    description: 'Write and test code in the editor.'
  },
  debugging: {
    label: 'Debugging',
    icon: '🛠️',
    description: 'Inspect and repair a programming issue.'
  },
  conceptual: {
    label: 'Conceptual',
    icon: '🧠',
    description: 'Explain your reasoning in natural language.'
  },
  api_usage: {
    label: 'API Usage',
    icon: '📚',
    description: 'Describe or demonstrate the relevant API usage.'
  },
  code_review: {
    label: 'Code Review',
    icon: '🔎',
    description: 'Inspect code quality, clarity, and design.'
  }
};


function getTypeMeta(questionType) {
  return TYPE_META[questionType] || TYPE_META.coding_task;
}


function StudentDashboard({
  onStartAssignment,
  completedAssignmentIds,
  participant
}) {
  const { t } = useI18n();

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [message, setMessage] = useState('');
  const [typeFilter, setTypeFilter] = useState('');


  useEffect(() => {
    let active = true;

    const loadCourses = async () => {
      try {
        setLoadingCourses(true);
        setMessage('');

        const data = await getStudentCourses();

        if (!active) {
          return;
        }

        setCourses(data);

        if (data.length > 0) {
          setSelectedCourseId(
            current => current || String(data[0].id)
          );
        }
      } catch (error) {
        console.error(error);

        if (active) {
          setMessage(
            '课程加载失败，请检查后端服务。'
          );
        }
      } finally {
        if (active) {
          setLoadingCourses(false);
        }
      }
    };

    loadCourses();

    return () => {
      active = false;
    };
  }, []);


  useEffect(() => {
    if (!selectedCourseId) {
      setAssignments([]);
      return undefined;
    }

    let active = true;

    const loadAssignments = async () => {
      try {
        setLoadingAssignments(true);
        setMessage('');

        const data = await getStudentAssignments(
          selectedCourseId
        );

        if (active) {
          setAssignments(data);
        }
      } catch (error) {
        console.error(error);

        if (active) {
          setAssignments([]);
          setMessage('作业加载失败。');
        }
      } finally {
        if (active) {
          setLoadingAssignments(false);
        }
      }
    };

    loadAssignments();

    return () => {
      active = false;
    };
  }, [selectedCourseId]);


  const filteredAssignments = useMemo(() => {
    if (!typeFilter) {
      return assignments;
    }

    return assignments.filter(
      assignment =>
        (assignment.question_type || 'coding_task')
        === typeFilter
    );
  }, [assignments, typeFilter]);


  const colors = {
    background: '#F4F6F9',
    surface: '#FFFFFF',
    surfaceSoft: '#F8FAFC',
    border: '#E3E8EF',
    text: '#172033',
    textSecondary: '#667085',
    textMuted: '#98A2B3',
    navy: '#243B53',
    navyDark: '#172B3F',
    indigo: '#5A67D8',
    indigoSoft: '#EEF0FF',
    green: '#2F7D68',
    greenSoft: '#EAF6F2',
    amber: '#9A6700',
    amberSoft: '#FFF7E0'
  };

  const cardStyle = {
    backgroundColor: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: '16px',
    boxShadow:
      '0 8px 24px rgba(23, 32, 51, 0.05)'
  };


  return (
    <div
      style={{
        minHeight: 'calc(100vh - 52px)',
        backgroundColor: colors.background,
        color: colors.text,
        padding: '34px clamp(22px, 4vw, 60px)'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto'
        }}
      >
        <div
          style={{
            marginBottom: '26px'
          }}
        >
          <div
            style={{
              fontSize: '13px',
              color: colors.indigo,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: '7px'
            }}
          >
            Student Workspace
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: '32px',
              letterSpacing: '-0.03em',
              color: colors.navyDark
            }}
          >
            Learning Dashboard
          </h1>

          {participant && (
            <div
              style={{
                marginTop: '8px',
                color: colors.textMuted,
                fontSize: '13px'
              }}
            >
              Participant: {participant.name}
            </div>
          )}

          <p
            style={{
              margin: '8px 0 0',
              color: colors.textSecondary,
              fontSize: '15px'
            }}
          >
            {t('Choose an assignment and work with the adaptive AI tutor.')}
          </p>
        </div>


        {message && (
          <div
            style={{
              padding: '13px 16px',
              borderRadius: '12px',
              marginBottom: '22px',
              border: '1px solid #F5C2C0',
              backgroundColor: '#FDECEC',
              color: '#B42318',
              fontSize: '14px'
            }}
          >
            {message}
          </div>
        )}


        <section
          style={{
            ...cardStyle,
            padding: '20px 22px',
            marginBottom: '24px',
            display: 'grid',
            gridTemplateColumns:
              'minmax(220px, 1fr) minmax(220px, 1fr)',
            gap: '16px'
          }}
        >
          <div>
            <label
              style={{
                display: 'block',
                marginBottom: '7px',
                fontSize: '13px',
                fontWeight: 650
              }}
            >
              {t('Course')}
            </label>

            <select
              value={selectedCourseId}
              disabled={loadingCourses}
              onChange={event =>
                setSelectedCourseId(
                  event.target.value
                )
              }
              style={{
                width: '100%',
                padding: '11px 13px',
                borderRadius: '10px',
                border:
                  `1px solid ${colors.border}`,
                backgroundColor: colors.surface,
                color: colors.text
              }}
            >
              <option value="">
                {t('Select Course')}
              </option>

              {courses.map(course => (
                <option
                  key={course.id}
                  value={course.id}
                >
                  {course.title}
                </option>
              ))}
            </select>
          </div>


          <div>
            <label
              style={{
                display: 'block',
                marginBottom: '7px',
                fontSize: '13px',
                fontWeight: 650
              }}
            >
              {t('Question Type')}
            </label>

            <select
              value={typeFilter}
              onChange={event =>
                setTypeFilter(
                  event.target.value
                )
              }
              style={{
                width: '100%',
                padding: '11px 13px',
                borderRadius: '10px',
                border:
                  `1px solid ${colors.border}`,
                backgroundColor: colors.surface,
                color: colors.text
              }}
            >
              <option value="">
                {t('All question types')}
              </option>
              <option value="coding_task">
                {t('Coding Task')}
              </option>
              <option value="debugging">
                {t('Debugging')}
              </option>
              <option value="conceptual">
                {t('Conceptual')}
              </option>
              <option value="api_usage">
                {t('API Usage')}
              </option>
              <option value="code_review">
                {t('Code Review')}
              </option>
            </select>
          </div>
        </section>


        <section
          style={{
            ...cardStyle,
            padding: '18px 20px',
            marginBottom: '22px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '16px',
              alignItems: 'center',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <strong>{t('Study Progress')}</strong>
              <div
                style={{
                  marginTop: '4px',
                  color: colors.textMuted,
                  fontSize: '13px'
                }}
              >
                {
                  t(
                    `${assignments.filter(
                      item =>
                        completedAssignmentIds.includes(
                          item.id
                        )
                    ).length} of ${assignments.length} submitted`
                  )
                }
              </div>
            </div>

            <div
              style={{
                minWidth: '220px',
                flex: '1 1 320px',
                maxWidth: '520px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#E9EDF3',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${
                    assignments.length
                      ? Math.round(
                          assignments.filter(
                            item =>
                              completedAssignmentIds.includes(
                                item.id
                              )
                          ).length
                          /
                          assignments.length
                          *
                          100
                        )
                      : 0
                  }%`,
                  backgroundColor: colors.green
                }}
              />
            </div>
          </div>
        </section>


        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            gap: '16px',
            flexWrap: 'wrap'
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: '21px'
              }}
            >
              {t('Assignments')}
            </h2>

            <div
              style={{
                color: colors.textMuted,
                marginTop: '4px',
                fontSize: '13px'
              }}
            >
              {filteredAssignments.length} available
            </div>
          </div>

          {loadingAssignments && (
            <div
              style={{
                color: colors.textMuted,
                fontSize: '13px'
              }}
            >
              {t('Loading assignments...')}
            </div>
          )}
        </div>


        {!loadingAssignments &&
          selectedCourseId &&
          filteredAssignments.length === 0 && (
            <div
              style={{
                ...cardStyle,
                padding: '28px',
                color: colors.textSecondary,
                textAlign: 'center'
              }}
            >
              {t('No assignments available for this filter.')}
            </div>
          )}


        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '18px'
          }}
        >
          {filteredAssignments.map(
            assignment => {
              const meta = getTypeMeta(
                assignment.question_type
              );

              const completed =
                completedAssignmentIds.includes(
                  assignment.id
                );

              return (
                <article
                  key={assignment.id}
                  style={{
                    ...cardStyle,
                    padding: '21px',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '300px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent:
                        'space-between',
                      alignItems: 'flex-start',
                      gap: '12px'
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: colors.indigo,
                        backgroundColor:
                          colors.indigoSoft,
                        padding: '6px 9px',
                        borderRadius: '999px'
                      }}
                    >
                      {meta.icon} {t(meta.label)}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: '7px',
                        alignItems: 'center'
                      }}
                    >
                      {completed && (
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: colors.green,
                            backgroundColor:
                              colors.greenSoft,
                            padding: '6px 9px',
                            borderRadius: '999px'
                          }}
                        >
                          ✓ {t('Submitted')}
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: colors.amber,
                          backgroundColor:
                            colors.amberSoft,
                          padding: '6px 9px',
                          borderRadius: '999px'
                        }}
                      >
                        {t('Hint')} {assignment.max_hint_level}
                      </div>
                    </div>
                  </div>


                  <h3
                    style={{
                      margin: '16px 0 8px',
                      fontSize: '18px',
                      lineHeight: 1.35,
                      color: colors.navyDark
                    }}
                  >
                    {assignment.title}
                  </h3>


                  <p
                    style={{
                      margin: 0,
                      color: colors.textSecondary,
                      lineHeight: 1.6,
                      fontSize: '14px'
                    }}
                  >
                    {assignment.description}
                  </p>


                  <div
                    style={{
                      marginTop: '16px',
                      padding: '11px 12px',
                      backgroundColor:
                        colors.surfaceSoft,
                      borderRadius: '10px',
                      color: colors.textSecondary,
                      fontSize: '13px'
                    }}
                  >
                    {t(meta.description)}
                  </div>


                  <div
                    style={{
                      marginTop: '16px',
                      fontSize: '12px',
                      color: colors.textMuted
                    }}
                  >
                    {t('Learning objective:')}{' '}
                    {
                      assignment.learning_objective
                      ||
                      t('Not specified')
                    }
                  </div>


                  <button
                    type="button"
                    onClick={() =>
                      onStartAssignment(
                        assignment,
                        filteredAssignments
                      )
                    }
                    style={{
                      marginTop: 'auto',
                      width: '100%',
                      padding: '11px 14px',
                      border: 'none',
                      borderRadius: '10px',
                      backgroundColor:
                        colors.navy,
                      color: '#FFFFFF',
                      fontWeight: 650,
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    {
                      completed
                        ? t('Review Assignment →')
                        : t('Start Assignment →')
                    }
                  </button>
                </article>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}


StudentDashboard.propTypes = {
  onStartAssignment:
    PropTypes.func.isRequired,
  completedAssignmentIds:
    PropTypes.arrayOf(
      PropTypes.number
    ),
  participant:
    PropTypes.shape({
      id: PropTypes.number,
      name: PropTypes.string
    })
};

StudentDashboard.defaultProps = {
  completedAssignmentIds: [],
  participant: null
};


export default StudentDashboard;
