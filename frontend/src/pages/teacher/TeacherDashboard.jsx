import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useI18n } from '../../i18n/index.jsx';

const DASHBOARD_ZH = {
    "Instructor Workspace": "教师工作区",
    "Teacher Dashboard": "教师主页",
    "Manage courses, assignments and adaptive tutoring policies.": "管理课程、作业与自适应教学策略。",
    "+ New Course": "+ 新建课程",
    "+ New Assignment": "+ 新建作业",
    "Question Bank": "题库",
    "+ Create Question": "+ 创建题目",
    "Student Analytics": "学生学习分析",
    "Class Analytics": "班级学习分析",
    "My Courses": "我的课程",
    "Loading courses...": "正在加载课程…",
    "Selected Course": "当前课程",
    "Published Assignments": "已发布作业",
    "Manage tasks for the selected course.": "管理当前课程的作业。",
    "+ Add Assignment": "+ 添加作业",
    "Cancel": "取消",
    "Select Course": "选择课程",
    "Level 0 — No AI help": "等级 0 — 不提供 AI 帮助",
    "Level 1 — Guiding questions": "等级 1 — 引导性提问",
    "Level 2 — Conceptual hints": "等级 2 — 概念提示",
    "Level 3 — Detailed scaffolding": "等级 3 — 详细支架式指导",
    "Level 4 — Partial solution": "等级 4 — 部分解答",
    "Level 5 — Full explanation": "等级 5 — 完整解释",
    "AI Tutoring Policy": "AI 教学策略",
    "The adaptive tutor will never exceed the selected maximum hint level.": "自适应导师不会超过教师设置的最大提示等级。",
    "Objective:": "学习目标：",
    "Create course": "新建课程",
    "No courses yet.": "暂无课程。",
    "Assignments": "作业",
    "Max Hint": "最大提示等级",
    "Language": "语言",
    "Select a course first.": "请先选择课程。",
    "No assignments published for this course.": "当前课程尚未发布作业。",
    "Create Course": "创建课程",
    "Add a new programming course to your workspace.": "向教师工作区添加新的编程课程。",
    "Course Title": "课程名称",
    "Python Fundamentals": "Python 基础",
    "Description": "描述",
    "Short course description...": "简要课程描述…",
    "Create Assignment": "创建作业",
    "Configure the task, learning goal and AI tutoring policy.": "配置任务、学习目标和 AI 教学策略。",
    "Course": "课程",
    "Assignment Title": "作业标题",
    "Velocity Calculator": "速度计算器",
    "Problem Description": "题目描述",
    "Describe the programming task...": "描述编程任务…",
    "Learning Objective": "学习目标",
    "What should the student understand?": "学生应该理解什么？",
    "Starter Code": "初始代码",
    "Maximum AI Hint Level": "最大 AI 提示等级",
    "No course selected": "未选择课程",
    "Select a course to view its assignments.": "选择课程后查看作业。",
    "Creating...": "正在创建…",
    "Publishing...": "正在发布…",
    "Publish Assignment": "发布作业",
    "Deleting...": "正在删除…",
    "Delete": "删除",
    "Python Programming Experiment": "Python 程序设计实验",
    "Controlled Evaluation Benchmark": "受控评估基准",
    "Formal experimental course for personalized agentic tutoring evaluation.": "用于评估个性化智能体教学的正式实验课程。",
    "Synthetic controlled system-level evaluation.": "基于合成数据的系统级受控评估。",
    "课程加载失败，请确认 FastAPI 后端正在运行。": "课程加载失败，请确认 FastAPI 后端正在运行。",
    "课程创建成功 ✓": "课程创建成功 ✓",
    "作业发布成功 ✓": "作业发布成功 ✓",
    "请输入课程名称。": "请输入课程名称。",
    "请先选择课程。": "请先选择课程。",
    "请输入作业名称。": "请输入作业名称。",
    "请输入作业描述。": "请输入作业描述。",
    "Assignment permanently deleted.": "作业已永久删除。"
};
const DASHBOARD_EN_MESSAGES = {
    "课程加载失败，请确认 FastAPI 后端正在运行。": "Failed to load courses. Please confirm that the FastAPI backend is running.",
    "课程创建成功 ✓": "Course created successfully ✓",
    "作业发布成功 ✓": "Assignment published successfully ✓",
    "请输入课程名称。": "Please enter a course title.",
    "请先选择课程。": "Please select a course.",
    "请输入作业名称。": "Please enter an assignment title.",
    "请输入作业描述。": "Please enter an assignment description."
};

function useDashboardTranslation() {
    const { language } = useI18n();
    const tr = value => language === 'zh' ? (DASHBOARD_ZH[value] ?? value) : (DASHBOARD_EN_MESSAGES[value] ?? value);
    const displayMessage = value => {
        const prefixes = [['创建课程失败：', 'Failed to create course: '], ['发布作业失败：', 'Failed to publish assignment: '], ['删除失败：', 'Delete failed: ']];
        for (const [zh, en] of prefixes) {
            if (value.startsWith(zh)) return language === 'zh' ? value : en + value.slice(zh.length);
            if (value.startsWith(en)) return language === 'en' ? value : zh + value.slice(en.length);
        }
        return tr(value);
    };
    return { language, tr, displayMessage };
}



function TeacherDashboard({
    onOpenAnalytics,
    onOpenClassAnalytics,
    onOpenQuestionBank,
    onOpenCreateQuestion
}) {

    const { language, tr, displayMessage } = useDashboardTranslation();

    // =====================================================
    // Course State
    // =====================================================

    const [courses, setCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] =
        useState(true);

    const [courseTitle, setCourseTitle] =
        useState('');

    const [
        courseDescription,
        setCourseDescription
    ] = useState('');

    const [
        programmingLanguage,
        setProgrammingLanguage
    ] = useState('Python');

    const [
        creatingCourse,
        setCreatingCourse
    ] = useState(false);


    // =====================================================
    // Assignment State
    // =====================================================

    const [
        selectedCourseId,
        setSelectedCourseId
    ] = useState('');

    const [
        assignmentTitle,
        setAssignmentTitle
    ] = useState('');

    const [
        assignmentDescription,
        setAssignmentDescription
    ] = useState('');

    const [
        learningObjective,
        setLearningObjective
    ] = useState('');

    const [
        starterCode,
        setStarterCode
    ] = useState(
        `def solve():
    # Write your code here
    pass`
    );

    const [
        maxHintLevel,
        setMaxHintLevel
    ] = useState(2);

    const [
        assignments,
        setAssignments
    ] = useState([]);

    const [
        creatingAssignment,
        setCreatingAssignment
    ] = useState(false);

    const [
        deletingAssignmentId,
        setDeletingAssignmentId
    ] = useState(null);


    // =====================================================
    // Modal State
    // =====================================================

    const [
        showCourseModal,
        setShowCourseModal
    ] = useState(false);

    const [
        showAssignmentModal,
        setShowAssignmentModal
    ] = useState(false);


    // =====================================================
    // Message
    // =====================================================

    const [message, setMessage] =
        useState('');


    // =====================================================
    // Initial Data Load
    // =====================================================

    useEffect(() => {

        let active = true;

        const fetchCourses = async () => {

            try {

                setLoadingCourses(true);

                const response = await fetch(
                    '/teacher/courses'
                );

                if (!response.ok) {
                    throw new Error(
                        'Failed to load courses'
                    );
                }

                const data =
                    await response.json();

                if (!active) {
                    return;
                }

                setCourses(data);

                if (data.length > 0) {

                    setSelectedCourseId(
                        current =>
                            current
                            ||
                            String(data[0].id)
                    );
                }

            } catch (error) {

                console.error(error);

                if (active) {

                    setMessage(
                        '课程加载失败，请确认 FastAPI 后端正在运行。'
                    );
                }

            } finally {

                if (active) {
                    setLoadingCourses(false);
                }
            }
        };

        fetchCourses();

        return () => {
            active = false;
        };

    }, []);


    // =====================================================
    // Load Assignments
    // =====================================================

    useEffect(() => {

        if (!selectedCourseId) {
            setAssignments([]);
            return undefined;
        }

        let active = true;

        const fetchAssignments = async () => {

            try {

                const response = await fetch(
                    `/teacher/courses/${selectedCourseId}/assignments`
                );

                if (!response.ok) {

                    throw new Error(
                        'Failed to load assignments'
                    );
                }

                const data =
                    await response.json();

                if (active) {
                    setAssignments(data);
                }

            } catch (error) {

                console.error(error);

                if (active) {
                    setAssignments([]);
                }
            }
        };

        fetchAssignments();

        return () => {
            active = false;
        };

    }, [selectedCourseId]);


    // =====================================================
    // Create Course
    // =====================================================

    const handleCreateCourse =
        async (e) => {

            e.preventDefault();

            if (!courseTitle.trim()) {

                setMessage(
                    '请输入课程名称。'
                );

                return;
            }

            try {

                setCreatingCourse(true);
                setMessage('');

                const response = await fetch(
                    '/teacher/courses',
                    {
                        method:
                            'POST',

                        headers: {
                            'Content-Type':
                                'application/json'
                        },

                        body:
                            JSON.stringify({

                                title:
                                    courseTitle,

                                description:
                                    courseDescription,

                                programming_language:
                                    programmingLanguage
                            })
                    }
                );

                if (!response.ok) {

                    const errorData =
                        await response.json();

                    throw new Error(
                        errorData.detail
                        ||
                        'Failed to create course'
                    );
                }

                const newCourse =
                    await response.json();

                setCourses(
                    prev => [
                        ...prev,
                        newCourse
                    ]
                );

                setSelectedCourseId(
                    String(newCourse.id)
                );

                setCourseTitle('');
                setCourseDescription('');
                setProgrammingLanguage(
                    'Python'
                );

                setShowCourseModal(false);

                setMessage(
                    '课程创建成功 ✓'
                );

            } catch (error) {

                console.error(error);

                setMessage(
                    `创建课程失败：${error.message}`
                );

            } finally {

                setCreatingCourse(false);
            }
        };


    // =====================================================
    // Create Assignment
    // =====================================================

    const handleCreateAssignment =
        async (e) => {

            e.preventDefault();

            if (!selectedCourseId) {

                setMessage(
                    '请先选择课程。'
                );

                return;
            }

            if (!assignmentTitle.trim()) {

                setMessage(
                    '请输入作业名称。'
                );

                return;
            }

            if (
                !assignmentDescription.trim()
            ) {

                setMessage(
                    '请输入作业描述。'
                );

                return;
            }

            try {

                setCreatingAssignment(true);
                setMessage('');

                const response =
                    await fetch(
                        '/teacher/assignments',
                        {
                            method:
                                'POST',

                            headers: {
                                'Content-Type':
                                    'application/json'
                            },

                            body:
                                JSON.stringify({

                                    title:
                                        assignmentTitle,

                                    description:
                                        assignmentDescription,

                                    starter_code:
                                        starterCode,

                                    learning_objective:
                                        learningObjective,

                                    max_hint_level:
                                        Number(
                                            maxHintLevel
                                        ),

                                    course_id:
                                        Number(
                                            selectedCourseId
                                        )
                                })
                        }
                    );

                if (!response.ok) {

                    const errorData =
                        await response.json();

                    throw new Error(
                        errorData.detail
                        ||
                        'Failed to create assignment'
                    );
                }

                const newAssignment =
                    await response.json();

                setAssignments(
                    prev => [
                        ...prev,
                        newAssignment
                    ]
                );

                setAssignmentTitle('');
                setAssignmentDescription('');
                setLearningObjective('');

                setStarterCode(
                    `def solve():
    # Write your code here
    pass`
                );

                setMaxHintLevel(2);

                setShowAssignmentModal(
                    false
                );

                setMessage(
                    '作业发布成功 ✓'
                );

            } catch (error) {

                console.error(error);

                setMessage(
                    `发布作业失败：${error.message}`
                );

            } finally {

                setCreatingAssignment(
                    false
                );
            }
        };


    // =====================================================
    // Delete Assignment
    // =====================================================

    const handleDeleteAssignment =
        async assignment => {

            const confirmed =
                window.confirm(
                    language === 'zh' ? `确定永久删除“${assignment.title}”？\n\n这也会删除相关提交、学习记录和实验日志。此操作不可撤销。` : `Permanently delete "${assignment.title}"?\n\n`
                    +
                    'This also deletes related submissions, '
                    +
                    'learning episodes, and experiment logs. '
                    +
                    'This action cannot be undone.'
                );

            if (!confirmed) {
                return;
            }

            try {

                setDeletingAssignmentId(
                    assignment.id
                );

                setMessage('');

                const response =
                    await fetch(
                        `/teacher/assignments/${assignment.id}`,
                        {
                            method:
                                'DELETE'
                        }
                    );

                if (!response.ok) {

                    let detail =
                        'Failed to delete assignment';

                    try {

                        const data =
                            await response.json();

                        detail =
                            data.detail
                            ||
                            detail;

                    } catch {
                        // Keep fallback.
                    }

                    throw new Error(detail);
                }

                setAssignments(
                    previous =>
                        previous.filter(
                            item =>
                                item.id
                                !==
                                assignment.id
                        )
                );

                setMessage(
                    'Assignment permanently deleted.'
                );

            } catch (error) {

                console.error(error);

                setMessage(
                    `Delete failed: ${error.message}`
                );

            } finally {

                setDeletingAssignmentId(
                    null
                );
            }
        };


    // =====================================================
    // Selected Course
    // =====================================================

    const selectedCourse =
        courses.find(
            course =>
                String(course.id)
                ===
                selectedCourseId
        );


    const selectedMaxHint =
        assignments.length > 0
            ? Math.max(
                ...assignments.map(
                    assignment =>
                        assignment.max_hint_level
                        ??
                        0
                )
            )
            : '—';


    // =====================================================
    // Design System
    // =====================================================

    const colors = {

        background:
            '#F5F7FA',

        surface:
            '#FFFFFF',

        surfaceSoft:
            '#F8FAFC',

        border:
            '#E4E9F0',

        text:
            '#172033',

        textSecondary:
            '#667085',

        textMuted:
            '#98A2B3',

        navy:
            '#243B53',

        navyDark:
            '#172B3F',

        indigo:
            '#5A67D8',

        indigoDark:
            '#4A57C7',

        indigoSoft:
            '#F0F2FF',

        green:
            '#2F7D68',

        greenSoft:
            '#EAF6F2',

        amber:
            '#9A6700',

        amberSoft:
            '#FFF7E0',

        danger:
            '#B42318',

        dangerSoft:
            '#FDECEC'
    };


    const cardStyle = {

        backgroundColor:
            colors.surface,

        border:
            `1px solid ${colors.border}`,

        borderRadius:
            '18px',

        boxShadow:
            '0 10px 32px rgba(23, 32, 51, 0.045)'
    };


    const inputStyle = {

        width:
            '100%',

        padding:
            '12px 14px',

        border:
            `1px solid ${colors.border}`,

        borderRadius:
            '10px',

        fontSize:
            '14px',

        color:
            colors.text,

        backgroundColor:
            colors.surface,

        boxSizing:
            'border-box',

        outline:
            'none'
    };


    const labelStyle = {

        display:
            'block',

        marginBottom:
            '7px',

        fontSize:
            '13px',

        fontWeight:
            650,

        color:
            colors.text
    };


    const primaryButton = {

        border:
            'none',

        borderRadius:
            '10px',

        padding:
            '11px 17px',

        backgroundColor:
            colors.indigo,

        color:
            '#FFFFFF',

        fontWeight:
            650,

        cursor:
            'pointer',

        fontSize:
            '14px'
    };


    const secondaryButton = {

        border:
            `1px solid ${colors.border}`,

        borderRadius:
            '10px',

        padding:
            '10px 15px',

        backgroundColor:
            colors.surface,

        color:
            colors.text,

        fontWeight:
            600,

        cursor:
            'pointer',

        fontSize:
            '14px'
    };


    // =====================================================
    // Page
    // =====================================================

    return (

        <div
            data-no-translate="true"
            style={{
                minHeight:
                    'calc(100vh - 52px)',

                backgroundColor:
                    colors.background,

                color:
                    colors.text,

                padding:
                    '34px clamp(22px, 4vw, 60px)'
            }}
        >

            <div
                style={{
                    maxWidth:
                        '1440px',

                    margin:
                        '0 auto'
                }}
            >

                {/* =========================================
                    Header
                ========================================== */}

                <div
                    style={{
                        display:
                            'flex',

                        justifyContent:
                            'space-between',

                        alignItems:
                            'center',

                        gap:
                            '22px',

                        marginBottom:
                            '26px',

                        flexWrap:
                            'wrap'
                    }}
                >

                    <div>

                        <div
                            style={{
                                fontSize:
                                    '12px',

                                color:
                                    colors.indigo,

                                fontWeight:
                                    750,

                                letterSpacing:
                                    '0.09em',

                                textTransform:
                                    'uppercase',

                                marginBottom:
                                    '7px'
                            }}
                        >{tr("Instructor Workspace")}</div>


                        <h1
                            style={{
                                margin:
                                    0,

                                fontSize:
                                    '32px',

                                lineHeight:
                                    1.2,

                                letterSpacing:
                                    '-0.035em',

                                color:
                                    colors.navyDark
                            }}
                        >{tr("Teacher Dashboard")}</h1>


                        <p
                            style={{
                                margin:
                                    '8px 0 0',

                                color:
                                    colors.textSecondary,

                                fontSize:
                                    '14px'
                            }}
                        >{tr("Manage courses, assignments and adaptive tutoring policies.")}</p>

                    </div>


                    <div
                        style={{
                            display:
                                'flex',

                            gap:
                                '9px',

                            flexWrap:
                                'wrap',

                            justifyContent:
                                'flex-end'
                        }}
                    >

                        <button
                            type="button"
                            onClick={() =>
                                setShowCourseModal(
                                    true
                                )
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("+ New Course")}</button>


                        <button
                            type="button"
                            onClick={() =>
                                setShowAssignmentModal(
                                    true
                                )
                            }
                            style={{
                                ...primaryButton,

                                backgroundColor:
                                    colors.green
                            }}
                        >{tr("+ New Assignment")}</button>


                        <button
                            type="button"
                            onClick={
                                onOpenQuestionBank
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("Question Bank")}</button>


                        <button
                            type="button"
                            onClick={
                                onOpenCreateQuestion
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("+ Create Question")}</button>


                        <button
                            type="button"
                            onClick={
                                onOpenAnalytics
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("Student Analytics")}</button>


                        <button
                            type="button"
                            onClick={
                                onOpenClassAnalytics
                            }
                            style={{
                                ...primaryButton,

                                backgroundColor:
                                    colors.indigo
                            }}
                        >{tr("Class Analytics")}</button>

                    </div>

                </div>


                {/* =========================================
                    Message
                ========================================== */}

                {message && (

                    <div
                        style={{
                            padding:
                                '12px 15px',

                            borderRadius:
                                '11px',

                            marginBottom:
                                '20px',

                            border:
                                `1px solid ${
                                    message.includes(
                                        '成功'
                                    )
                                        ? '#C8E7DD'
                                        : '#F5C2C0'
                                }`,

                            backgroundColor:
                                message.includes(
                                    '成功'
                                )
                                    ? colors.greenSoft
                                    : colors.dangerSoft,

                            color:
                                message.includes(
                                    '成功'
                                )
                                    ? colors.green
                                    : colors.danger,

                            fontSize:
                                '13px',

                            fontWeight:
                                550
                        }}
                    >
                        {displayMessage(message)}
                    </div>
                )}


                {/* =========================================
                    Main Layout
                ========================================== */}

                <div
                    style={{
                        display:
                            'grid',

                        gridTemplateColumns:
                            'minmax(260px, 0.65fr) minmax(0, 2.35fr)',

                        gap:
                            '22px',

                        alignItems:
                            'start'
                    }}
                >

                    {/* =====================================
                        Course Sidebar
                    ====================================== */}

                    <section
                        style={{
                            ...cardStyle,

                            padding:
                                '20px',

                            position:
                                'sticky',

                            top:
                                '20px'
                        }}
                    >

                        <div
                            style={{
                                display:
                                    'flex',

                                justifyContent:
                                    'space-between',

                                alignItems:
                                    'center',

                                gap:
                                    '12px',

                                marginBottom:
                                    '17px'
                            }}
                        >

                            <div>

                                <h2
                                    style={{
                                        margin:
                                            0,

                                        fontSize:
                                            '18px'
                                    }}
                                >{tr("My Courses")}</h2>

                                <div
                                    style={{
                                        marginTop:
                                            '4px',

                                        color:
                                            colors.textMuted,

                                        fontSize:
                                            '12px'
                                    }}
                                >
                                    {language === 'zh' ? `${courses.length} 门课程` : `${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`}
                                </div>

                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    setShowCourseModal(
                                        true
                                    )
                                }
                                style={{
                                    width:
                                        '32px',

                                    height:
                                        '32px',

                                    border:
                                        `1px solid ${colors.border}`,

                                    borderRadius:
                                        '9px',

                                    backgroundColor:
                                        colors.surfaceSoft,

                                    color:
                                        colors.indigo,

                                    fontSize:
                                        '20px',

                                    lineHeight:
                                        1,

                                    cursor:
                                        'pointer',

                                    fontWeight:
                                        500
                                }}
                                title={tr("Create course")}
                            >
                                +
                            </button>

                        </div>


                        {loadingCourses && (

                            <div
                                style={{
                                    color:
                                        colors.textMuted,

                                    fontSize:
                                        '13px'
                                }}
                            >{tr("Loading courses...")}</div>
                        )}


                        {
                            !loadingCourses
                            &&
                            courses.length === 0
                            &&
                            (
                                <EmptyState
                                    text={tr("No courses yet.")}
                                    colors={
                                        colors
                                    }
                                />
                            )
                        }


                        <div
                            style={{
                                display:
                                    'flex',

                                flexDirection:
                                    'column',

                                gap:
                                    '8px'
                            }}
                        >

                            {
                                courses.map(
                                    course => {

                                        const active =
                                            String(
                                                course.id
                                            )
                                            ===
                                            selectedCourseId;

                                        return (

                                            <button
                                                key={
                                                    course.id
                                                }

                                                type="button"

                                                onClick={() =>
                                                    setSelectedCourseId(
                                                        String(
                                                            course.id
                                                        )
                                                    )
                                                }

                                                style={{
                                                    width:
                                                        '100%',

                                                    textAlign:
                                                        'left',

                                                    padding:
                                                        '13px 14px',

                                                    borderRadius:
                                                        '11px',

                                                    cursor:
                                                        'pointer',

                                                    transition:
                                                        'all 0.15s ease',

                                                    border:
                                                        active
                                                            ? `1px solid ${colors.indigo}`
                                                            : `1px solid ${colors.border}`,

                                                    backgroundColor:
                                                        active
                                                            ? colors.indigoSoft
                                                            : colors.surface,

                                                    color:
                                                        colors.text
                                                }}
                                            >

                                                <div
                                                    style={{
                                                        display:
                                                            'flex',

                                                        justifyContent:
                                                            'space-between',

                                                        alignItems:
                                                            'center',

                                                        gap:
                                                            '10px'
                                                    }}
                                                >

                                                    <strong
                                                        style={{
                                                            fontSize:
                                                                '13px',

                                                            lineHeight:
                                                                1.35,

                                                            overflowWrap:
                                                                'anywhere'
                                                        }}
                                                    >
                                                        {tr(course.title)}
                                                    </strong>


                                                    <span
                                                        style={{
                                                            flexShrink:
                                                                0,

                                                            fontSize:
                                                                '10px',

                                                            padding:
                                                                '4px 7px',

                                                            borderRadius:
                                                                '999px',

                                                            backgroundColor:
                                                                active
                                                                    ? '#FFFFFF'
                                                                    : colors.surfaceSoft,

                                                            color:
                                                                colors.textSecondary,

                                                            textTransform:
                                                                'lowercase'
                                                        }}
                                                    >
                                                        {
                                                            course
                                                                .programming_language
                                                        }
                                                    </span>

                                                </div>

                                            </button>
                                        );
                                    }
                                )
                            }

                        </div>

                    </section>


                    {/* =====================================
                        Main Content
                    ====================================== */}

                    <div
                        style={{
                            display:
                                'flex',

                            flexDirection:
                                'column',

                            gap:
                                '18px'
                        }}
                    >

                        {/* =================================
                            Selected Course
                        ================================== */}

                        <section
                            style={{
                                ...cardStyle,

                                padding:
                                    '24px 26px'
                            }}
                        >

                            <div
                                style={{
                                    display:
                                        'flex',

                                    justifyContent:
                                        'space-between',

                                    alignItems:
                                        'flex-start',

                                    gap:
                                        '20px',

                                    flexWrap:
                                        'wrap'
                                }}
                            >

                                <div
                                    style={{
                                        minWidth:
                                            0
                                    }}
                                >

                                    <div
                                        style={{
                                            color:
                                                colors.textMuted,

                                            fontSize:
                                                '11px',

                                            fontWeight:
                                                750,

                                            letterSpacing:
                                                '0.08em',

                                            textTransform:
                                                'uppercase',

                                            marginBottom:
                                                '7px'
                                        }}
                                    >{tr("Selected Course")}</div>


                                    <h2
                                        style={{
                                            margin:
                                                0,

                                            fontSize:
                                                '23px',

                                            color:
                                                colors.navyDark,

                                            overflowWrap:
                                                'anywhere'
                                        }}
                                    >
                                        {tr(selectedCourse?.title || 'No course selected')}
                                    </h2>


                                    <p
                                        style={{
                                            margin:
                                                '7px 0 0',

                                            maxWidth:
                                                '720px',

                                            lineHeight:
                                                1.6,

                                            color:
                                                colors.textSecondary,

                                            fontSize:
                                                '13px'
                                        }}
                                    >
                                        {tr(selectedCourse?.description || 'Select a course to view its assignments.')}
                                    </p>

                                </div>


                                {
                                    selectedCourse
                                    &&
                                    (
                                        <span
                                            style={{
                                                padding:
                                                    '6px 10px',

                                                borderRadius:
                                                    '999px',

                                                backgroundColor:
                                                    colors.indigoSoft,

                                                color:
                                                    colors.indigo,

                                                fontSize:
                                                    '11px',

                                                fontWeight:
                                                    700,

                                                textTransform:
                                                    'lowercase'
                                            }}
                                        >
                                            {
                                                selectedCourse
                                                    .programming_language
                                            }
                                        </span>
                                    )
                                }

                            </div>


                            <div
                                style={{
                                    display:
                                        'flex',

                                    gap:
                                        '34px',

                                    flexWrap:
                                        'wrap',

                                    marginTop:
                                        '22px',

                                    paddingTop:
                                        '18px',

                                    borderTop:
                                        `1px solid ${colors.border}`
                                }}
                            >

                                <MiniStat
                                    label={tr("Assignments")}
                                    value={
                                        assignments.length
                                    }
                                    colors={
                                        colors
                                    }
                                />

                                <MiniStat
                                    label={tr("Max Hint")}
                                    value={
                                        selectedMaxHint
                                    }
                                    colors={
                                        colors
                                    }
                                />

                                <MiniStat
                                    label={tr("Language")}
                                    value={
                                        selectedCourse
                                            ?.programming_language
                                        ||
                                        '—'
                                    }
                                    colors={
                                        colors
                                    }
                                />

                            </div>

                        </section>


                        {/* =================================
                            Published Assignments
                        ================================== */}

                        <section
                            style={{
                                ...cardStyle,

                                padding:
                                    '24px 26px'
                            }}
                        >

                            <div
                                style={{
                                    display:
                                        'flex',

                                    justifyContent:
                                        'space-between',

                                    alignItems:
                                        'center',

                                    gap:
                                        '18px',

                                    marginBottom:
                                        '18px',

                                    flexWrap:
                                        'wrap'
                                }}
                            >

                                <div>

                                    <h2
                                        style={{
                                            margin:
                                                0,

                                            fontSize:
                                                '19px'
                                        }}
                                    >{tr("Published Assignments")}</h2>


                                    <div
                                        style={{
                                            color:
                                                colors.textMuted,

                                            marginTop:
                                                '4px',

                                            fontSize:
                                                '12px'
                                        }}
                                    >{tr("Manage tasks for the selected course.")}</div>

                                </div>


                                <div
                                    style={{
                                        display:
                                            'flex',

                                        alignItems:
                                            'center',

                                        gap:
                                            '10px'
                                    }}
                                >

                                    <span
                                        style={{
                                            padding:
                                                '6px 9px',

                                            borderRadius:
                                                '999px',

                                            backgroundColor:
                                                colors.surfaceSoft,

                                            color:
                                                colors.textSecondary,

                                            fontSize:
                                                '11px',

                                            fontWeight:
                                                650
                                        }}
                                    >
                                        {language === 'zh' ? `共 ${assignments.length} 项` : `${assignments.length} total`}
                                    </span>


                                    <button
                                        type="button"
                                        disabled={
                                            !selectedCourseId
                                        }
                                        onClick={() =>
                                            setShowAssignmentModal(
                                                true
                                            )
                                        }
                                        style={{
                                            ...primaryButton,

                                            padding:
                                                '9px 13px',

                                            fontSize:
                                                '12px',

                                            backgroundColor:
                                                colors.green,

                                            opacity:
                                                selectedCourseId
                                                    ? 1
                                                    : 0.45,

                                            cursor:
                                                selectedCourseId
                                                    ? 'pointer'
                                                    : 'not-allowed'
                                        }}
                                    >{tr("+ Add Assignment")}</button>

                                </div>

                            </div>


                            {
                                !selectedCourseId
                                &&
                                (
                                    <EmptyState
                                        text={tr("Select a course first.")}
                                        colors={
                                            colors
                                        }
                                    />
                                )
                            }


                            {
                                selectedCourseId
                                &&
                                assignments.length
                                === 0
                                &&
                                (
                                    <EmptyState
                                        text={tr("No assignments published for this course.")}
                                        colors={
                                            colors
                                        }
                                    />
                                )
                            }


                            <div
                                style={{
                                    display:
                                        'flex',

                                    flexDirection:
                                        'column',

                                    gap:
                                        '10px'
                                }}
                            >

                                {
                                    assignments.map(
                                        assignment => (

                                            <AssignmentRow
                                                key={
                                                    assignment.id
                                                }

                                                assignment={
                                                    assignment
                                                }

                                                colors={
                                                    colors
                                                }

                                                deleting={
                                                    deletingAssignmentId
                                                    ===
                                                    assignment.id
                                                }

                                                onDelete={() =>
                                                    handleDeleteAssignment(
                                                        assignment
                                                    )
                                                }
                                            />
                                        )
                                    )
                                }

                            </div>

                        </section>

                    </div>

                </div>

            </div>


            {/* =============================================
                Create Course Modal
            ============================================== */}

            <Modal
                open={
                    showCourseModal
                }

                title={tr("Create Course")}

                subtitle={tr("Add a new programming course to your workspace.")}

                onClose={() => {

                    if (!creatingCourse) {
                        setShowCourseModal(
                            false
                        );
                    }
                }}

                width="560px"

                colors={
                    colors
                }
            >

                <form
                    onSubmit={
                        handleCreateCourse
                    }

                    style={{
                        display:
                            'flex',

                        flexDirection:
                            'column',

                        gap:
                            '16px'
                    }}
                >

                    <Field
                        label={tr("Course Title")}
                        labelStyle={
                            labelStyle
                        }
                    >

                        <input
                            value={
                                courseTitle
                            }

                            onChange={
                                e =>
                                    setCourseTitle(
                                        e.target.value
                                    )
                            }

                            placeholder={tr("Python Fundamentals")}

                            style={
                                inputStyle
                            }
                        />

                    </Field>


                    <Field
                        label={tr("Description")}
                        labelStyle={
                            labelStyle
                        }
                    >

                        <textarea
                            value={
                                courseDescription
                            }

                            onChange={
                                e =>
                                    setCourseDescription(
                                        e.target.value
                                    )
                            }

                            rows={
                                4
                            }

                            placeholder={tr("Short course description...")}

                            style={{
                                ...inputStyle,

                                resize:
                                    'vertical'
                            }}
                        />

                    </Field>


                    <Field
                        label={tr("Language")}
                        labelStyle={
                            labelStyle
                        }
                    >

                        <select
                            value={
                                programmingLanguage
                            }

                            onChange={
                                e =>
                                    setProgrammingLanguage(
                                        e.target.value
                                    )
                            }

                            style={
                                inputStyle
                            }
                        >

                            <option>
                                Python
                            </option>

                            <option>
                                Java
                            </option>

                            <option>
                                JavaScript
                            </option>

                            <option>
                                C++
                            </option>

                        </select>

                    </Field>


                    <ModalActions>

                        <button
                            type="button"
                            onClick={() =>
                                setShowCourseModal(
                                    false
                                )
                            }
                            disabled={
                                creatingCourse
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("Cancel")}</button>


                        <button
                            type="submit"
                            disabled={
                                creatingCourse
                            }
                            style={{
                                ...primaryButton,

                                opacity:
                                    creatingCourse
                                        ? 0.6
                                        : 1
                            }}
                        >
                            {
                                creatingCourse
                                    ? tr('Creating...')
                                    : tr('Create Course')
                            }
                        </button>

                    </ModalActions>

                </form>

            </Modal>


            {/* =============================================
                Create Assignment Modal
            ============================================== */}

            <Modal
                open={
                    showAssignmentModal
                }

                title={tr("Create Assignment")}

                subtitle={tr("Configure the task, learning goal and AI tutoring policy.")}

                onClose={() => {

                    if (
                        !creatingAssignment
                    ) {

                        setShowAssignmentModal(
                            false
                        );
                    }
                }}

                width="980px"

                colors={
                    colors
                }
            >

                <form
                    onSubmit={
                        handleCreateAssignment
                    }
                >

                    <div
                        style={{
                            display:
                                'grid',

                            gridTemplateColumns:
                                'repeat(2, minmax(0, 1fr))',

                            gap:
                                '18px 22px'
                        }}
                    >

                        <Field
                            label={tr("Course")}
                            labelStyle={
                                labelStyle
                            }
                        >

                            <select
                                value={
                                    selectedCourseId
                                }

                                onChange={
                                    e =>
                                        setSelectedCourseId(
                                            e.target.value
                                        )
                                }

                                style={
                                    inputStyle
                                }
                            >

                                <option value="">{tr("Select Course")}</option>

                                {
                                    courses.map(
                                        course => (

                                            <option
                                                key={
                                                    course.id
                                                }

                                                value={
                                                    course.id
                                                }
                                            >
                                                {tr(course.title)}
                                            </option>
                                        )
                                    )
                                }

                            </select>

                        </Field>


                        <Field
                            label={tr("Assignment Title")}
                            labelStyle={
                                labelStyle
                            }
                        >

                            <input
                                value={
                                    assignmentTitle
                                }

                                onChange={
                                    e =>
                                        setAssignmentTitle(
                                            e.target.value
                                        )
                                }

                                placeholder={tr("Velocity Calculator")}

                                style={
                                    inputStyle
                                }
                            />

                        </Field>


                        <Field
                            label={tr("Problem Description")}
                            labelStyle={
                                labelStyle
                            }
                        >

                            <textarea
                                value={
                                    assignmentDescription
                                }

                                onChange={
                                    e =>
                                        setAssignmentDescription(
                                            e.target.value
                                        )
                                }

                                rows={
                                    5
                                }

                                placeholder={tr("Describe the programming task...")}

                                style={{
                                    ...inputStyle,

                                    resize:
                                        'vertical'
                                }}
                            />

                        </Field>


                        <Field
                            label={tr("Learning Objective")}
                            labelStyle={
                                labelStyle
                            }
                        >

                            <textarea
                                value={
                                    learningObjective
                                }

                                onChange={
                                    e =>
                                        setLearningObjective(
                                            e.target.value
                                        )
                                }

                                rows={
                                    5
                                }

                                placeholder={tr("What should the student understand?")}

                                style={{
                                    ...inputStyle,

                                    resize:
                                        'vertical'
                                }}
                            />

                        </Field>


                        <Field
                            label={tr("Starter Code")}
                            labelStyle={
                                labelStyle
                            }
                        >

                            <textarea
                                value={
                                    starterCode
                                }

                                onChange={
                                    e =>
                                        setStarterCode(
                                            e.target.value
                                        )
                                }

                                rows={
                                    11
                                }

                                spellCheck={
                                    false
                                }

                                style={{
                                    ...inputStyle,

                                    resize:
                                        'vertical',

                                    fontFamily:
                                        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',

                                    backgroundColor:
                                        '#172033',

                                    color:
                                        '#E7EDF5',

                                    border:
                                        '1px solid #28364B',

                                    lineHeight:
                                        1.55
                                }}
                            />

                        </Field>


                        <div>

                            <Field
                                label={tr("Maximum AI Hint Level")}
                                labelStyle={
                                    labelStyle
                                }
                            >

                                <select
                                    value={
                                        maxHintLevel
                                    }

                                    onChange={
                                        e =>
                                            setMaxHintLevel(
                                                Number(
                                                    e.target.value
                                                )
                                            )
                                    }

                                    style={
                                        inputStyle
                                    }
                                >

                                    <option value={0}>{tr("Level 0 — No AI help")}</option>

                                    <option value={1}>{tr("Level 1 — Guiding questions")}</option>

                                    <option value={2}>{tr("Level 2 — Conceptual hints")}</option>

                                    <option value={3}>{tr("Level 3 — Detailed scaffolding")}</option>

                                    <option value={4}>{tr("Level 4 — Partial solution")}</option>

                                    <option value={5}>{tr("Level 5 — Full explanation")}</option>

                                </select>

                            </Field>


                            <div
                                style={{
                                    marginTop:
                                        '16px',

                                    padding:
                                        '17px',

                                    borderRadius:
                                        '12px',

                                    backgroundColor:
                                        colors.indigoSoft,

                                    border:
                                        '1px solid #DDE1FF'
                                }}
                            >

                                <div
                                    style={{
                                        fontWeight:
                                            700,

                                        fontSize:
                                            '13px',

                                        color:
                                            colors.indigo
                                    }}
                                >{tr("AI Tutoring Policy")}</div>


                                <p
                                    style={{
                                        margin:
                                            '7px 0 0',

                                        color:
                                            colors.textSecondary,

                                        fontSize:
                                            '13px',

                                        lineHeight:
                                            1.6
                                    }}
                                >{tr("The adaptive tutor will never exceed the selected maximum hint level.")}</p>

                            </div>

                        </div>

                    </div>


                    <ModalActions>

                        <button
                            type="button"
                            onClick={() =>
                                setShowAssignmentModal(
                                    false
                                )
                            }
                            disabled={
                                creatingAssignment
                            }
                            style={
                                secondaryButton
                            }
                        >{tr("Cancel")}</button>


                        <button
                            type="submit"
                            disabled={
                                creatingAssignment
                            }
                            style={{
                                ...primaryButton,

                                minWidth:
                                    '165px',

                                backgroundColor:
                                    colors.green,

                                opacity:
                                    creatingAssignment
                                        ? 0.6
                                        : 1
                            }}
                        >
                            {
                                creatingAssignment
                                    ? tr('Publishing...')
                                    : tr('Publish Assignment')
                            }
                        </button>

                    </ModalActions>

                </form>

            </Modal>

        </div>
    );
}


// =========================================================
// Modal
// =========================================================

function Modal({
    open,
    title,
    subtitle,
    onClose,
    children,
    width,
    colors
}) {

    if (!open) {
        return null;
    }

    return (

        <div
            role="presentation"

            onMouseDown={
                onClose
            }

            style={{
                position:
                    'fixed',

                inset:
                    0,

                zIndex:
                    1000,

                backgroundColor:
                    'rgba(15, 23, 42, 0.42)',

                backdropFilter:
                    'blur(3px)',

                display:
                    'flex',

                alignItems:
                    'center',

                justifyContent:
                    'center',

                padding:
                    '24px'
            }}
        >

            <div
                role="dialog"

                aria-modal="true"

                onMouseDown={
                    e =>
                        e.stopPropagation()
                }

                style={{
                    width:
                        `min(${width}, 100%)`,

                    maxHeight:
                        '90vh',

                    overflowY:
                        'auto',

                    backgroundColor:
                        colors.surface,

                    borderRadius:
                        '20px',

                    border:
                        `1px solid ${colors.border}`,

                    boxShadow:
                        '0 30px 80px rgba(15, 23, 42, 0.22)'
                }}
            >

                <div
                    style={{
                        position:
                            'sticky',

                        top:
                            0,

                        zIndex:
                            2,

                        display:
                            'flex',

                        justifyContent:
                            'space-between',

                        gap:
                            '20px',

                        alignItems:
                            'flex-start',

                        padding:
                            '22px 24px 18px',

                        borderBottom:
                            `1px solid ${colors.border}`,

                        backgroundColor:
                            colors.surface
                    }}
                >

                    <div>

                        <h2
                            style={{
                                margin:
                                    0,

                                fontSize:
                                    '21px',

                                color:
                                    colors.navyDark
                            }}
                        >
                            {title}
                        </h2>


                        {
                            subtitle
                            &&
                            (
                                <p
                                    style={{
                                        margin:
                                            '6px 0 0',

                                        color:
                                            colors.textSecondary,

                                        fontSize:
                                            '13px',

                                        lineHeight:
                                            1.5
                                    }}
                                >
                                    {subtitle}
                                </p>
                            )
                        }

                    </div>


                    <button
                        type="button"
                        onClick={
                            onClose
                        }
                        style={{
                            border:
                                'none',

                            width:
                                '34px',

                            height:
                                '34px',

                            borderRadius:
                                '9px',

                            backgroundColor:
                                colors.surfaceSoft,

                            color:
                                colors.textSecondary,

                            fontSize:
                                '22px',

                            cursor:
                                'pointer',

                            lineHeight:
                                1
                        }}
                    >
                        ×
                    </button>

                </div>


                <div
                    style={{
                        padding:
                            '24px'
                    }}
                >
                    {children}
                </div>

            </div>

        </div>
    );
}


// =========================================================
// Assignment Row
// =========================================================

function AssignmentRow({
    assignment,
    colors,
    deleting,
    onDelete
}) {
    const { language, tr } = useDashboardTranslation();

    return (

        <article
            style={{
                display:
                    'grid',

                gridTemplateColumns:
                    'minmax(0, 1fr) auto',

                gap:
                    '18px',

                alignItems:
                    'center',

                padding:
                    '16px 17px',

                border:
                    `1px solid ${colors.border}`,

                borderRadius:
                    '13px',

                backgroundColor:
                    colors.surfaceSoft
            }}
        >

            <div
                style={{
                    minWidth:
                        0
                }}
            >

                <div
                    style={{
                        display:
                            'flex',

                        alignItems:
                            'center',

                        gap:
                            '9px',

                        flexWrap:
                            'wrap'
                    }}
                >

                    <h3
                        style={{
                            margin:
                                0,

                            fontSize:
                                '15px',

                            lineHeight:
                                1.35,

                            color:
                                colors.text,

                            overflowWrap:
                                'anywhere'
                        }}
                    >
                        {
                            assignment.title
                        }
                    </h3>


                    <span
                        style={{
                            fontSize:
                                '10px',

                            borderRadius:
                                '999px',

                            padding:
                                '4px 7px',

                            backgroundColor:
                                colors.amberSoft,

                            color:
                                colors.amber,

                            fontWeight:
                                700,

                            whiteSpace:
                                'nowrap'
                        }}
                    >
                        {language === 'zh' ? `提示 ${assignment.max_hint_level}` : `Hint ${assignment.max_hint_level}`}
                    </span>

                </div>


                <p
                    style={{
                        margin:
                            '7px 0 0',

                        color:
                            colors.textSecondary,

                        fontSize:
                            '12px',

                        lineHeight:
                            1.5
                    }}
                >
                    {
                        assignment.description
                    }
                </p>


                {
                    assignment.learning_objective
                    &&
                    (
                        <div
                            style={{
                                marginTop:
                                    '8px',

                                color:
                                    colors.textMuted,

                                fontSize:
                                    '11px',

                                lineHeight:
                                    1.5
                            }}
                        >
                            <strong
                                style={{
                                    color:
                                        colors.textSecondary
                                }}
                            >{tr("Objective:")}</strong>
                            {' '}
                            {
                                assignment
                                    .learning_objective
                            }
                        </div>
                    )
                }

            </div>


            <button
                type="button"
                onClick={
                    onDelete
                }
                disabled={
                    deleting
                }
                style={{
                    padding:
                        '8px 11px',

                    borderRadius:
                        '9px',

                    border:
                        `1px solid ${
                            colors.danger
                        }`,

                    backgroundColor:
                        colors.dangerSoft,

                    color:
                        colors.danger,

                    fontWeight:
                        700,

                    fontSize:
                        '11px',

                    cursor:
                        deleting
                            ? 'not-allowed'
                            : 'pointer',

                    opacity:
                        deleting
                            ? 0.6
                            : 1,

                    whiteSpace:
                        'nowrap'
                }}
            >
                {
                    deleting
                        ? tr('Deleting...')
                        : tr('Delete')
                }
            </button>

        </article>
    );
}


// =========================================================
// Mini Stat
// =========================================================

function MiniStat({
    label,
    value,
    colors
}) {

    return (

        <div
            style={{
                minWidth:
                    '95px'
            }}
        >

            <div
                style={{
                    color:
                        colors.textMuted,

                    fontSize:
                        '10px',

                    textTransform:
                        'uppercase',

                    letterSpacing:
                        '0.07em',

                    fontWeight:
                        700
                }}
            >
                {label}
            </div>


            <div
                style={{
                    marginTop:
                        '4px',

                    fontSize:
                        '16px',

                    fontWeight:
                        750,

                    color:
                        colors.navyDark
                }}
            >
                {value}
            </div>

        </div>
    );
}


// =========================================================
// Empty State
// =========================================================

function EmptyState({
    text,
    colors
}) {

    return (

        <div
            style={{
                padding:
                    '28px',

                borderRadius:
                    '12px',

                border:
                    `1px dashed ${colors.border}`,

                backgroundColor:
                    colors.surfaceSoft,

                textAlign:
                    'center',

                color:
                    colors.textMuted,

                fontSize:
                    '13px'
            }}
        >
            {text}
        </div>
    );
}


// =========================================================
// Field
// =========================================================

function Field({
    label,
    labelStyle,
    children
}) {

    return (

        <div>

            <label
                style={
                    labelStyle
                }
            >
                {label}
            </label>

            {children}

        </div>
    );
}


// =========================================================
// Modal Actions
// =========================================================

function ModalActions({
    children
}) {

    return (

        <div
            style={{
                display:
                    'flex',

                justifyContent:
                    'flex-end',

                gap:
                    '10px',

                marginTop:
                    '24px',

                paddingTop:
                    '18px',

                borderTop:
                    '1px solid #E4E9F0'
            }}
        >
            {children}
        </div>
    );
}


// =========================================================
// PropTypes
// =========================================================

TeacherDashboard.propTypes = {

    onOpenAnalytics:
        PropTypes.func.isRequired,

    onOpenClassAnalytics:
        PropTypes.func.isRequired,

    onOpenQuestionBank:
        PropTypes.func.isRequired,

    onOpenCreateQuestion:
        PropTypes.func.isRequired
};


Modal.propTypes = {

    open:
        PropTypes.bool.isRequired,

    title:
        PropTypes.string.isRequired,

    subtitle:
        PropTypes.string,

    onClose:
        PropTypes.func.isRequired,

    children:
        PropTypes.node.isRequired,

    width:
        PropTypes.string,

    colors:
        PropTypes.object.isRequired
};


Modal.defaultProps = {

    subtitle:
        '',

    width:
        '760px'
};


AssignmentRow.propTypes = {

    assignment:
        PropTypes.object.isRequired,

    colors:
        PropTypes.object.isRequired,

    deleting:
        PropTypes.bool.isRequired,

    onDelete:
        PropTypes.func.isRequired
};


MiniStat.propTypes = {

    label:
        PropTypes.string.isRequired,

    value:
        PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.number
        ]).isRequired,

    colors:
        PropTypes.object.isRequired
};


EmptyState.propTypes = {

    text:
        PropTypes.string.isRequired,

    colors:
        PropTypes.object.isRequired
};


Field.propTypes = {

    label:
        PropTypes.string.isRequired,

    labelStyle:
        PropTypes.object.isRequired,

    children:
        PropTypes.node.isRequired
};


ModalActions.propTypes = {

    children:
        PropTypes.node.isRequired
};


export default TeacherDashboard;