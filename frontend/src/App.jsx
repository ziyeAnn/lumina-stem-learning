import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import Editor from '@monaco-editor/react';

import StudentAnalytics
  from './pages/teacher/StudentAnalytics';

import TeacherDashboard
  from './pages/teacher/TeacherDashboard';

import StudentDashboard
  from './pages/student/StudentDashboard';

import ClassAnalytics
  from './pages/teacher/ClassAnalytics';

import QuestionBank
  from './pages/teacher/QuestionBank';

import CreateQuestion
  from './pages/teacher/CreateQuestion';

import AuthPage
  from './pages/auth/AuthPage';

import {
  getCurrentUser,
  getStudentSubmissions,
  getTutorPlan,
  logoutUser,
  submitAssignment
} from './services/api';

import {
  LanguageToggle,
  useI18n
} from './i18n/index.jsx';


const CODE_TYPES = new Set([
  'coding_task',
  'debugging',
  'code_review'
]);


const TYPE_META = {
  coding_task: {
    label: 'Coding Task',
    icon: '💻',
    workspaceTitle: 'Code Workspace',
    submitLabel: 'Submit Code',
    inputLabel: 'Your code',
    helper:
      'Implement your solution in the editor. You can ask the tutor for guidance at any time.'
  },
  debugging: {
    label: 'Debugging',
    icon: '🛠️',
    workspaceTitle: 'Debugging Workspace',
    submitLabel: 'Submit Debugged Code',
    inputLabel: 'Your corrected code',
    helper:
      'Inspect the code, identify the issue, and revise the implementation.'
  },
  conceptual: {
    label: 'Conceptual',
    icon: '🧠',
    workspaceTitle: 'Conceptual Response',
    submitLabel: 'Submit Response',
    inputLabel: 'Your explanation',
    helper:
      'Explain your reasoning in your own words. Code is optional unless the question asks for it.'
  },
  api_usage: {
    label: 'API Usage',
    icon: '📚',
    workspaceTitle: 'API Usage Response',
    submitLabel: 'Submit Response',
    inputLabel: 'Your answer or example',
    helper:
      'Describe how you would use the API. Include a small code example when useful.'
  },
  code_review: {
    label: 'Code Review',
    icon: '🔎',
    workspaceTitle: 'Code Review Workspace',
    submitLabel: 'Submit Review Code',
    inputLabel: 'Code under review',
    helper:
      'Inspect the code and use the tutor to discuss clarity, design, and possible improvements.'
  }
};


function getQuestionType(assignment) {
  return (
    assignment?.question_type
    ||
    'coding_task'
  );
}


function getTypeMeta(assignment) {
  return (
    TYPE_META[
      getQuestionType(assignment)
    ]
    ||
    TYPE_META.coding_task
  );
}


function App() {
  const { language, t } = useI18n();

  const [
    currentPage,
    setCurrentPage
  ] = useState(
    'auth'
  );

  const [
    account,
    setAccount
  ] = useState(null);

  const [
    authLoading,
    setAuthLoading
  ] = useState(true);


  const [
    completedAssignmentIds,
    setCompletedAssignmentIds
  ] = useState([]);

  const [
    studentSubmissions,
    setStudentSubmissions
  ] = useState([]);

  const [
    assignmentQueue,
    setAssignmentQueue
  ] = useState([]);

  const [
    selectedAssignment,
    setSelectedAssignment
  ] = useState(null);

  const [
    responseValue,
    setResponseValue
  ] = useState('');

  const [
    lastEditTime,
    setLastEditTime
  ] = useState(Date.now());

  const [
    pauseTime,
    setPauseTime
  ] = useState(0);

  const [
    errorCount,
    setErrorCount
  ] = useState(0);

  const [
    confusionLevel,
    setConfusionLevel
  ] = useState(0);

  const [
    engagementLevel,
    setEngagementLevel
  ] = useState(null);

  const [
    emotionState,
    setEmotionState
  ] = useState(
    t('Focused')
  );

  const [
    messages,
    setMessages
  ] = useState([
    {
      sender: 'AI Tutor',
      text:
        t('Hello! Choose an assignment and we can start learning. 🤖✨')
    }
  ]);

  const [
    tutorInput,
    setTutorInput
  ] = useState('');

  const [
    askingTutor,
    setAskingTutor
  ] = useState(false);

  const [
    submissionStatus,
    setSubmissionStatus
  ] = useState('');

  const [
    submitting,
    setSubmitting
  ] = useState(false);


  useEffect(() => {
    let active = true;

    const restoreAuth = async () => {
      try {
        const user =
          await getCurrentUser();

        if (
          !active
          ||
          !user
        ) {
          return;
        }

        setAccount(user);

        if (
          user.role ===
          'teacher'
        ) {
          setCurrentPage(
            'teacher'
          );
          return;
        }

        setCurrentPage(
          'student-dashboard'
        );

        const submissions =
          await getStudentSubmissions(
            user.student_id
          );

        if (active) {
          setStudentSubmissions(
            submissions
          );

          setCompletedAssignmentIds(
            [
              ...new Set(
                submissions.map(
                  item =>
                    item.assignment_id
                )
              )
            ]
          );
        }

      } catch (error) {
        console.error(error);

      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    };

    restoreAuth();

    return () => {
      active = false;
    };
  }, []);


  const handleAuthenticated =
    async authResult => {
      const user =
        authResult.user;

      setAccount(user);
      setSelectedAssignment(null);
      setAssignmentQueue([]);
      setCompletedAssignmentIds([]);

      if (
        user.role ===
        'teacher'
      ) {
        setCurrentPage(
          'teacher'
        );
        return;
      }

      const submissions =
        await getStudentSubmissions(
          user.student_id
        );

      setStudentSubmissions(
        submissions
      );

      setCompletedAssignmentIds(
        [
          ...new Set(
            submissions.map(
              item =>
                item.assignment_id
            )
          )
        ]
      );

      setCurrentPage(
        'student-dashboard'
      );
    };


  const handleLogout =
    async () => {
      await logoutUser();

      setAccount(null);
      setCompletedAssignmentIds([]);
      setStudentSubmissions([]);
      setSelectedAssignment(null);
      setAssignmentQueue([]);
      setResponseValue('');
      setCurrentPage(
        'auth'
      );
    };


  const participant =
    account?.role ===
    'student'
      ? {
          id:
            account.student_id,
          name:
            account.display_name
            ||
            account.email
        }
      : null;


  const handleStartAssignment =
    (
      assignment,
      queue = []
    ) => {
      const questionType =
        getQuestionType(assignment);

      setSelectedAssignment(
        assignment
      );

      if (
        Array.isArray(queue)
        &&
        queue.length > 0
      ) {
        setAssignmentQueue(queue);
      }

      setResponseValue(
        CODE_TYPES.has(questionType)
          ? assignment.starter_code || ''
          : ''
      );

      setPauseTime(0);
      setErrorCount(0);
      setConfusionLevel(0);
      setEngagementLevel(null);
      setEmotionState(
        t('Focused')
      );
      setLastEditTime(
        Date.now()
      );
      setSubmissionStatus('');
      setTutorInput('');

      setMessages([
        {
          sender: 'AI Tutor',
          text:
            language === 'zh'
              ? `我们开始学习「${assignment.title}」吧！🎯 ${
                  assignment.learning_objective
                    ? `本次学习目标是：${assignment.learning_objective}`
                    : ''
                }`
              : `Let's start "${assignment.title}". 🎯 ${
                  assignment.learning_objective
                    ? `Learning objective: ${assignment.learning_objective}`
                    : ''
                }`
        }
      ]);

      setCurrentPage(
        'student-workspace'
      );
    };


  const handleResponseChange =
    value => {
      const now = Date.now();

      const pauseSeconds =
        (
          now -
          lastEditTime
        ) / 1000;

      if (pauseSeconds > 1) {
        setPauseTime(
          Math.min(
            pauseSeconds,
            10
          )
        );
      }

      setLastEditTime(now);

      setResponseValue(
        value || ''
      );
    };


  const handleSubmitAssignment =
    async () => {
      if (!selectedAssignment) {
        setSubmissionStatus(
          '当前没有选择 Assignment。'
        );
        return;
      }

      if (!responseValue.trim()) {
        setSubmissionStatus(
          '请先完成当前作答内容。'
        );
        return;
      }

      try {
        setSubmitting(true);
        setSubmissionStatus(
          'Submitting...'
        );

        const result =
          await submitAssignment({
            student_id: participant.id,
            assignment_id:
              selectedAssignment.id,
            code: responseValue
          });

        setSubmissionStatus(
          `✅ Submitted successfully. Submission ID: ${result.id}`
        );

        setStudentSubmissions(previous => {
          const withoutCurrent = previous.filter(
            item => item.assignment_id !== result.assignment_id
          );
          return [...withoutCurrent, result];
        });

        setCompletedAssignmentIds(
          prev =>
            prev.includes(
              selectedAssignment.id
            )
              ? prev
              : [
                  ...prev,
                  selectedAssignment.id
                ]
        );
      } catch (error) {
        console.error(error);

        setSubmissionStatus(
          `❌ Submission failed: ${error.message}`
        );
      } finally {
        setSubmitting(false);
      }
    };


  const handleNextAssignment = () => {
    if (
      !selectedAssignment
      ||
      assignmentQueue.length === 0
    ) {
      setCurrentPage(
        'student-dashboard'
      );
      return;
    }

    const currentIndex =
      assignmentQueue.findIndex(
        item =>
          item.id
          ===
          selectedAssignment.id
      );

    const next =
      currentIndex >= 0
        ? assignmentQueue[
            currentIndex + 1
          ]
        : null;

    if (next) {
      handleStartAssignment(
        next,
        assignmentQueue
      );
    } else {
      setCurrentPage(
        'student-dashboard'
      );
    }
  };


  const handleAskTutor =
    async () => {
      if (!selectedAssignment) {
        return;
      }

      const userMessage =
        tutorInput.trim();

      if (!userMessage) {
        return;
      }

      setMessages(
        prev => [
          ...prev,
          {
            sender: 'User',
            text: userMessage
          }
        ]
      );

      setTutorInput('');

      try {
        setAskingTutor(true);

        const result =
          await getTutorPlan({
            student_id: participant.id,
            assignment_id:
              selectedAssignment.id,
            code: responseValue,
            pause_time: pauseTime,
            error_count: errorCount,
            preferred_language: language
          });

        if (
          result?.diagnostic_agent
            ?.misconception
        ) {
          setErrorCount(
            prev =>
              Math.min(
                prev + 1,
                5
              )
          );
        } else {
          setErrorCount(0);
        }

        const state =
          result
            ?.student_profile
            ?.current_state
          ||
          {};

        const nextConfusion =
          Number(
            state.confusion_level
            ??
            result
              ?.learner_affect
              ?.confusion_level
            ??
            0
          );

        const nextEngagement =
          state.engagement_level
          ??
          result
            ?.learner_affect
            ?.engagement_level
          ??
          null;

        setConfusionLevel(
          Number.isFinite(
            nextConfusion
          )
            ? nextConfusion
            : 0
        );

        setEngagementLevel(
          nextEngagement
        );

        if (nextConfusion >= 0.7) {
          setEmotionState(
            t('Confused')
          );
        } else if (
          nextConfusion >= 0.4
        ) {
          setEmotionState(
            t('Slightly Confused')
          );
        } else {
          setEmotionState(
            t('Focused')
          );
        }

        setMessages(
          prev => [
            ...prev,
            {
              sender: 'AI Tutor',
              text:
                result.tutor_response
                ||
                'Tutor 暂时没有返回内容。'
            }
          ]
        );
      } catch (error) {
        console.error(error);

        setMessages(
          prev => [
            ...prev,
            {
              sender: 'AI Tutor',
              text:
                'Tutor 服务暂时无法连接。'
            }
          ]
        );
      } finally {
        setAskingTutor(false);
      }
    };


  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          backgroundColor: '#F4F6F9',
          color: '#667085',
          fontFamily: 'sans-serif'
        }}
      >
        Checking session...
      </div>
    );
  }


  if (!account) {
    return (
      <AuthPage
        onAuthenticated={
          handleAuthenticated
        }
      />
    );
  }


  const isTeacher =
    account.role ===
    'teacher';

  const isStudent =
    account.role ===
    'student';


  if (
    isTeacher
    &&
    currentPage ===
    'teacher-analytics'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <StudentAnalytics
          onBack={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />
      </div>
    );
  }


  if (
    isTeacher
    &&
    currentPage ===
    'class-analytics'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <ClassAnalytics
          onBack={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />
      </div>
    );
  }


  if (
    isTeacher
    &&
    currentPage ===
    'teacher-question-bank'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <QuestionBank
          onBack={() =>
            setCurrentPage(
              'teacher'
            )
          }
          onCreateQuestion={() =>
            setCurrentPage(
              'teacher-create-question'
            )
          }
        />
      </div>
    );
  }


  if (
    isTeacher
    &&
    currentPage ===
    'teacher-create-question'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <CreateQuestion
          onBack={() =>
            setCurrentPage(
              'teacher-question-bank'
            )
          }
          onCreated={() =>
            setCurrentPage(
              'teacher-question-bank'
            )
          }
        />
      </div>
    );
  }


  if (
    isTeacher
    &&
    currentPage ===
    'teacher'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <TeacherDashboard
          onOpenAnalytics={() =>
            setCurrentPage(
              'teacher-analytics'
            )
          }
          onOpenClassAnalytics={() =>
            setCurrentPage(
              'class-analytics'
            )
          }
          onOpenQuestionBank={() =>
            setCurrentPage(
              'teacher-question-bank'
            )
          }
          onOpenCreateQuestion={() =>
            setCurrentPage(
              'teacher-create-question'
            )
          }
        />
      </div>
    );
  }


  if (
    isStudent
    &&
    currentPage ===
    'student-dashboard'
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
          onStudent={() =>
            setCurrentPage(
              participant
                ? 'student-dashboard'
                : 'auth'
            )
          }
          onTeacher={() =>
            setCurrentPage(
              'teacher'
            )
          }
        />

        <StudentDashboard
          onStartAssignment={
            handleStartAssignment
          }
          completedAssignmentIds={
            completedAssignmentIds
          }
          participant={
            participant
          }
        />
      </div>
    );
  }


  if (
    !isStudent
    ||
    !selectedAssignment
  ) {
    return (
      <div>
        <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
        />

        <div
          style={{
            minHeight:
              'calc(100vh - 52px)',
            display: 'grid',
            placeItems: 'center',
            backgroundColor:
              '#F4F6F9',
            color: '#667085'
          }}
        >
          Redirecting to your workspace...
        </div>
      </div>
    );
  }


  const selectedSubmission =
    studentSubmissions
      .filter(item => item.assignment_id === selectedAssignment?.id)
      .sort((a, b) => Number(b.id) - Number(a.id))[0]
    ||
    null;


  const questionType =
    getQuestionType(
      selectedAssignment
    );

  const meta =
    getTypeMeta(
      selectedAssignment
    );

  const isCodeWorkspace =
    CODE_TYPES.has(
      questionType
    );


  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        fontFamily: 'sans-serif',
        backgroundColor: '#1E1E1E',
        color: '#FFFFFF'
      }}
    >
      <TopNavigation
          account={account}
          onLogout={
            handleLogout
          }
        onStudent={() =>
          setCurrentPage(
            'student-dashboard'
          )
        }
        onTeacher={() =>
          setCurrentPage(
            'teacher'
          )
        }
      />


      <div
        style={{
          padding: '14px 20px',
          backgroundColor: '#242424',
          borderBottom:
            '1px solid #3A3A3A'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap'
          }}
        >
          <strong
            style={{
              fontSize: '16px'
            }}
          >
            {meta.icon}{' '}
            {selectedAssignment?.title}
          </strong>

          <span
            style={{
              fontSize: '11px',
              padding: '5px 8px',
              borderRadius: '999px',
              backgroundColor: '#343A50',
              color: '#B8C3FF',
              fontWeight: 700
            }}
          >
            {t(meta.label)}
          </span>
        </div>

        <div
          style={{
            marginTop: '7px',
            color: '#B5B5B5',
            fontSize: '13px',
            lineHeight: 1.5
          }}
        >
          {
            selectedAssignment
              ?.description
          }
        </div>

        <div
          style={{
            marginTop: '6px',
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            color: '#9CA3AF',
            fontSize: '12px'
          }}
        >
          <span>
            {t('Learning objective:')}{' '}
            {
              selectedAssignment
                ?.learning_objective
              ||
              'Not specified'
            }
          </span>

          <span
            style={{
              color: '#E5C07B'
            }}
          >
            {t('Max hint level:')}{' '}
            {
              selectedAssignment
                ?.max_hint_level
            }
          </span>

          {participant && (
            <span>
              Participant:{' '}
              <strong>
                {participant.name}
              </strong>
            </span>
          )}
        </div>
      </div>


      {selectedSubmission && (
        <div
          style={{
            margin: '12px 20px 0',
            padding: '12px 14px',
            border: selectedSubmission.status === 'graded'
              ? '1px solid #3F8C76'
              : '1px solid #665C31',
            borderRadius: '10px',
            backgroundColor: selectedSubmission.status === 'graded'
              ? '#18352D'
              : '#332F1F',
            color: '#F5F5F5',
            overflowWrap: 'anywhere'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              alignItems: 'center',
              flexWrap: 'wrap'
            }}
          >
            <strong>
              {selectedSubmission.status === 'graded'
                ? `✅ ${t('Graded')}`
                : `🕒 ${t('Awaiting grading')}`}
            </strong>

            {selectedSubmission.score !== null && selectedSubmission.score !== undefined && (
              <span style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                {t('Score')}: {selectedSubmission.score} / 100
              </span>
            )}
          </div>

          {selectedSubmission.teacher_feedback && (
            <div style={{ marginTop: '8px', lineHeight: 1.55 }}>
              <strong>{t('Teacher feedback')}:</strong>{' '}
              {selectedSubmission.teacher_feedback}
            </div>
          )}
        </div>
      )}


      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'minmax(0, 2fr) minmax(320px, 1fr)',
          flex: 1,
          minHeight: 0
        }}
      >
        <main
          style={{
            minWidth: 0,
            borderRight:
              '1px solid #333',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              padding: '12px 18px',
              backgroundColor: '#2D2D2D',
              borderBottom:
                '1px solid #383838',
              display: 'flex',
              justifyContent:
                'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap'
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 700
                }}
              >
                {t(meta.workspaceTitle)}
              </div>

              <div
                style={{
                  marginTop: '4px',
                  fontSize: '12px',
                  color: '#A7A7A7'
                }}
              >
                {t(meta.helper)}
              </div>
            </div>

            <button
              type="button"
              onClick={
                handleSubmitAssignment
              }
              disabled={
                submitting
              }
              style={{
                padding: '9px 14px',
                border: 'none',
                borderRadius: '7px',
                backgroundColor:
                  submitting
                    ? '#666'
                    : '#2E7D32',
                color: '#FFFFFF',
                cursor:
                  submitting
                    ? 'not-allowed'
                    : 'pointer',
                fontWeight: 700
              }}
            >
              {
                submitting
                  ? t('Submitting...')
                  : `✅ ${t(meta.submitLabel)}`
              }
            </button>

            {
              completedAssignmentIds.includes(
                selectedAssignment?.id
              )
              &&
              (
                <button
                  type="button"
                  onClick={
                    handleNextAssignment
                  }
                  style={{
                    padding: '9px 14px',
                    border: '1px solid #5A67D8',
                    borderRadius: '7px',
                    backgroundColor: '#343A50',
                    color: '#D8DDFF',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  {t('Next Assignment →')}
                </button>
              )
            }
          </div>


          {isCodeWorkspace ? (
            <div
              style={{
                flex: 1,
                minHeight: '520px'
              }}
            >
              <Editor
                height="100%"
                defaultLanguage="python"
                theme="vs-dark"
                value={responseValue}
                onChange={
                  handleResponseChange
                }
                options={{
                  fontSize: 14,
                  minimap: {
                    enabled: false
                  },
                  wordWrap: 'on',
                  automaticLayout: true
                }}
              />
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                minHeight: '520px',
                padding: '22px',
                boxSizing: 'border-box',
                backgroundColor: '#1E1E1E'
              }}
            >
              <label
                style={{
                  display: 'block',
                  marginBottom: '10px',
                  fontSize: '13px',
                  color: '#C9C9C9',
                  fontWeight: 700
                }}
              >
                {t(meta.inputLabel)}
              </label>

              <textarea
                value={responseValue}
                onChange={event =>
                  handleResponseChange(
                    event.target.value
                  )
                }
                placeholder={
                  questionType ===
                  'conceptual'
                    ? t('Explain your reasoning here...')
                    : t('Write your answer or API usage example here...')
                }
                style={{
                  width: '100%',
                  minHeight: '360px',
                  padding: '18px',
                  borderRadius: '10px',
                  border:
                    '1px solid #4A4A4A',
                  backgroundColor: '#252526',
                  color: '#FFFFFF',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit',
                  fontSize: '15px',
                  lineHeight: 1.65,
                  outline: 'none'
                }}
              />

              <div
                style={{
                  marginTop: '12px',
                  color: '#858585',
                  fontSize: '12px'
                }}
              >
                {t('Your response is saved as the current submission content and is also available to the tutor.')}
              </div>
            </div>
          )}


          {submissionStatus && (
            <div
              style={{
                padding: '11px 16px',
                backgroundColor:
                  submissionStatus.includes(
                    '✅'
                  )
                    ? '#1F3D2B'
                    : submissionStatus
                        .includes(
                          'Submitting'
                        )
                      ? '#2E3440'
                      : '#3D2B2B',
                color: '#FFFFFF',
                borderTop:
                  '1px solid #444',
                fontSize: '14px'
              }}
            >
              {submissionStatus}
            </div>
          )}
        </main>


        <aside
          style={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#252526'
          }}
        >
          <div
            style={{
              padding: '16px',
              backgroundColor: '#303030',
              borderBottom:
                '1px solid #414141'
            }}
          >
            <h3
              style={{
                margin: '0 0 10px',
                color: '#61AFEF'
              }}
            >
              🤖 {t('Adaptive Tutor')}
            </h3>

            <div
              style={{
                display: 'grid',
                gap: '6px',
                fontSize: '12px',
                color: '#D0D0D0'
              }}
            >
              <div>
                {t('State:')}{' '}
                <strong
                  style={{
                    color: '#98C379'
                  }}
                >
                  {emotionState}
                </strong>
              </div>

              <div>
                {t('Confusion:')}{' '}
                <strong
                  style={{
                    color: '#C678DD'
                  }}
                >
                  {
                    confusionLevel
                      .toFixed(2)
                  }
                </strong>
              </div>

              <div>
                {t('Engagement:')}{' '}
                <strong>
                  {
                    engagementLevel
                    === null
                      ? '—'
                      : Number(
                          engagementLevel
                        ).toFixed(2)
                  }
                </strong>
              </div>

              <div>
                {t('Question type:')}{' '}
                <strong>
                  {t(meta.label)}
                </strong>
              </div>
            </div>
          </div>


          <div
            style={{
              flex: 1,
              padding: '15px',
              overflowY: 'auto',
              minHeight: '300px'
            }}
          >
            {messages.map(
              (msg, index) => (
                <div
                  key={`${msg.sender}-${index}`}
                  style={{
                    marginBottom: '12px',
                    textAlign:
                      msg.sender === 'User'
                        ? 'right'
                        : 'left'
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#888',
                      marginBottom: '4px'
                    }}
                  >
                    {msg.sender}
                  </div>

                  <div
                    style={{
                      display:
                        'inline-block',
                      padding: '10px 13px',
                      borderRadius: '9px',
                      backgroundColor:
                        msg.sender === 'User'
                          ? '#007ACC'
                          : '#3E3E42',
                      maxWidth: '88%',
                      lineHeight: 1.5,
                      wordBreak:
                        'break-word',
                      whiteSpace:
                        'pre-wrap'
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              )
            )}

            {askingTutor && (
              <div
                style={{
                  color: '#9CA3AF',
                  fontSize: '12px'
                }}
              >
                Tutor is thinking...
              </div>
            )}
          </div>


          <div
            style={{
              padding: '14px',
              borderTop:
                '1px solid #383838'
            }}
          >
            <textarea
              value={tutorInput}
              onChange={event =>
                setTutorInput(
                  event.target.value
                )
              }
              onKeyDown={event => {
                if (
                  event.key === 'Enter'
                  &&
                  !event.shiftKey
                ) {
                  event.preventDefault();

                  if (!askingTutor) {
                    handleAskTutor();
                  }
                }
              }}
              placeholder={t('Ask for a hint or explain where you are stuck...')}
              rows={3}
              style={{
                width: '100%',
                padding: '10px 11px',
                borderRadius: '7px',
                border:
                  '1px solid #555',
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                boxSizing: 'border-box',
                resize: 'none',
                fontFamily: 'inherit'
              }}
            />

            <div
              style={{
                display: 'flex',
                gap: '9px',
                marginTop: '9px'
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setCurrentPage(
                    'student-dashboard'
                  )
                }
                style={{
                  flex: 1,
                  padding: '9px',
                  borderRadius: '7px',
                  border:
                    '1px solid #555',
                  backgroundColor: '#333',
                  color: '#FFFFFF',
                  cursor: 'pointer'
                }}
              >
                {t('← Assignments')}
              </button>

              <button
                type="button"
                onClick={
                  handleAskTutor
                }
                disabled={
                  askingTutor
                  ||
                  !tutorInput.trim()
                }
                style={{
                  flex: 1,
                  padding: '9px',
                  border: 'none',
                  borderRadius: '7px',
                  backgroundColor:
                    askingTutor
                      ? '#666'
                      : '#5A67D8',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  cursor:
                    askingTutor
                      ? 'not-allowed'
                      : 'pointer'
                }}
              >
                Ask Tutor
              </button>
            </div>

            <button
              type="button"
              onClick={
                handleLogout
              }
              style={{
                width: '100%',
                marginTop: '8px',
                padding: '7px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#8F8F8F',
                cursor: 'pointer',
                fontSize: '11px'
              }}
            >
              End study session
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}


function TopNavigation({
  account,
  onLogout
}) {
  const roleLabel =
    account?.role ===
    'teacher'
      ? 'Teacher'
      : 'Student';

  const displayName =
    account?.display_name
    ||
    account?.email
    ||
    roleLabel;

  return (
    <div
      style={{
        minHeight: '52px',
        padding: '0 20px',
        backgroundColor:
          '#181818',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent:
          'space-between',
        borderBottom:
          '1px solid #333',
        gap: '14px'
      }}
    >
      <strong>
        🎓 Agentic STEM Education Platform
      </strong>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '13px'
        }}
      >
        <span
          style={{
            color: '#C9CDD4'
          }}
        >
          {roleLabel}:{' '}
          <strong
            style={{
              color: '#FFFFFF'
            }}
          >
            {displayName}
          </strong>
        </span>

        <LanguageToggle dark />

        <button
          type="button"
          onClick={onLogout}
          style={{
            padding: '7px 12px',
            borderRadius: '7px',
            border:
              '1px solid #4A4A4A',
            backgroundColor:
              '#2A2A2A',
            color: '#FFFFFF',
            cursor: 'pointer'
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}


TopNavigation.propTypes = {
  account:
    PropTypes.shape({
      role:
        PropTypes.string,
      display_name:
        PropTypes.string,
      email:
        PropTypes.string
    }).isRequired,
  onLogout:
    PropTypes.func.isRequired
};


export default App;
