import {
    useEffect,
    useState
} from 'react';

import PropTypes
    from 'prop-types';

import {
    useI18n
} from '../../i18n/index.jsx';

import StudentAnalyticsCharts, { LearnerRadarChart } from './StudentAnalyticsCharts.jsx';
import './student-analytics-layout.css';


function StudentAnalytics({
    onBack
}) {

    const { t } = useI18n();

    // =====================================================
    // State
    // =====================================================

    const [
        students,
        setStudents
    ] = useState([]);

    const [
        selectedStudentId,
        setSelectedStudentId
    ] = useState('');

    const [
        analytics,
        setAnalytics
    ] = useState(null);

    const [
        loading,
        setLoading
    ] = useState(false);

    const [
        message,
        setMessage
    ] = useState('');


    // =====================================================
    // Load Students
    // =====================================================

    useEffect(() => {

        const loadStudents =
            async () => {

                try {

                    const response =
                        await fetch(
                            '/analytics/students',
                            { credentials: 'include' }
                        );

                    if (!response.ok) {

                        throw new Error(
                            'Failed to load students'
                        );
                    }

                    const data =
                        await response.json();

                    setStudents(
                        data
                    );

                    if (
                        data.length > 0
                    ) {

                        setSelectedStudentId(
                            String(
                                data[0].id
                            )
                        );
                    }

                } catch (error) {

                    console.error(
                        error
                    );

                    setMessage(
                        '无法加载学生数据。'
                    );
                }
            };

        loadStudents();

    }, []);


    // =====================================================
    // Load Analytics
    // =====================================================

    useEffect(() => {

        if (
            !selectedStudentId
        ) {
            return;
        }

        const loadAnalytics =
            async () => {

                try {

                    setLoading(
                        true
                    );

                    setMessage(
                        ''
                    );

                    const response =
                        await fetch(
                            `/analytics/students/${selectedStudentId}`,
                            { credentials: 'include' }
                        );

                    if (
                        !response.ok
                    ) {

                        let detail =
                            `Failed to load analytics (${response.status})`;

                        try {
                            const errorData =
                                await response.json();

                            detail =
                                errorData.detail
                                ||
                                detail;
                        } catch {
                            // Keep fallback.
                        }

                        throw new Error(
                            detail
                        );
                    }

                    const data =
                        await response.json();

                    let mergedData = data;

                    try {
                        const submissionsResponse = await fetch(
                            `/teacher/students/${selectedStudentId}/submissions`,
                            { credentials: 'include' }
                        );

                        if (submissionsResponse.ok) {
                            const submissions = await submissionsResponse.json();
                            mergedData = { ...data, submissions };
                        }
                    } catch (submissionError) {
                        console.error(submissionError);
                    }

                    setAnalytics(
                        mergedData
                    );

                } catch (error) {

                    console.error(
                        error
                    );

                    setMessage(
                        `学生学习数据加载失败：${error.message}`
                    );

                } finally {

                    setLoading(
                        false
                    );
                }
            };

        loadAnalytics();

    }, [
        selectedStudentId
    ]);


    const handleSubmissionGraded = updatedSubmission => {
        setAnalytics(previous => {
            if (!previous || !Array.isArray(previous.submissions)) {
                return previous;
            }

            return {
                ...previous,
                submissions: previous.submissions.map(submission =>
                    submission.id === updatedSubmission.id
                        ? { ...submission, ...updatedSubmission }
                        : submission
                )
            };
        });
    };


    // =====================================================
    // Design System
    // =====================================================

    const colors = {

        background:
            '#F4F6F9',

        surface:
            '#FFFFFF',

        surfaceSoft:
            '#F8FAFC',

        border:
            '#E3E8EF',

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

        indigoSoft:
            '#EEF0FF',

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
            '0 8px 28px rgba(23, 32, 51, 0.055)'
    };


    const selectedStudent =
        students.find(
            student =>
                String(
                    student.id
                )
                ===
                selectedStudentId
        );


    const confusion =
        Number(
            analytics
                ?.profile
                ?.confusion_level
            ??
            0
        );


    const engagement =
        Number(
            analytics
                ?.profile
                ?.engagement
            ??
            0
        );


    const masteryAverage =
        analytics
            ?.mastery
            ?.length
            ?
            (
                analytics.mastery.reduce(
                    (
                        total,
                        item
                    ) =>
                        total
                        +
                        Number(
                            item.score
                            ||
                            0
                        ),
                    0
                )
                /
                analytics.mastery.length
            )
            :
            0;


    const activeMisconceptions =
        analytics
            ?.misconceptions
            ?.filter(
                item =>
                    !item.resolved
            )
            .length
        ??
        0;


    // =====================================================
    // Page
    // =====================================================

    return (

        <div
            className="lm-student-analytics-page"
            style={{

                width:
                    '100%',

                minHeight:
                    'calc(100vh - 52px)',

                backgroundColor:
                    colors.background,

                color:
                    colors.text,

                padding:
                    '34px clamp(22px, 4vw, 60px)',

                boxSizing:
                    'border-box'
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

                <header
                    style={{
                        display:
                            'flex',

                        justifyContent:
                            'space-between',

                        alignItems:
                            'center',

                        gap:
                            '20px',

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
                                    '13px',

                                fontWeight:
                                    700,

                                letterSpacing:
                                    '0.08em',

                                textTransform:
                                    'uppercase',

                                color:
                                    colors.indigo,

                                marginBottom:
                                    '7px'
                            }}
                        >
                            Learner Intelligence
                        </div>

                        <h1
                            style={{
                                margin:
                                    0,

                                fontSize:
                                    '32px',

                                lineHeight:
                                    1.2,

                                letterSpacing:
                                    '-0.03em',

                                color:
                                    colors.navyDark
                            }}
                        >
                            Student Analytics
                        </h1>

                        <p
                            style={{
                                margin:
                                    '8px 0 0',

                                color:
                                    colors.textSecondary,

                                fontSize:
                                    '15px'
                            }}
                        >
                            Monitor learner state,
                            concept mastery,
                            misconceptions and submissions.
                        </p>

                    </div>


                    <button
                        onClick={
                            onBack
                        }
                        style={{
                            padding:
                                '10px 15px',

                            border:
                                `1px solid ${colors.border}`,

                            borderRadius:
                                '10px',

                            backgroundColor:
                                colors.surface,

                            color:
                                colors.text,

                            cursor:
                                'pointer',

                            fontWeight:
                                600,

                            fontSize:
                                '14px'
                        }}
                    >
                        ← Teacher Dashboard
                    </button>

                </header>


                {/* =========================================
                    Message
                ========================================== */}

                {
                    message
                    &&
                    (
                        <div
                            style={{
                                padding:
                                    '13px 16px',

                                marginBottom:
                                    '20px',

                                borderRadius:
                                    '12px',

                                border:
                                    '1px solid #F5C2C0',

                                backgroundColor:
                                    colors.dangerSoft,

                                color:
                                    colors.danger,

                                fontSize:
                                    '14px'
                            }}
                        >
                            {message}
                        </div>
                    )
                }


                {/* =========================================
                    Student Selector
                ========================================== */}

                <section
                    style={{
                        ...cardStyle,

                        padding:
                            '18px 20px',

                        marginBottom:
                            '22px'
                    }}
                >

                    <div
                        style={{
                            display:
                                'flex',

                            alignItems:
                                'center',

                            justifyContent:
                                'space-between',

                            gap:
                                '18px',

                            flexWrap:
                                'wrap'
                        }}
                    >

                        <div>

                            <div
                                style={{
                                    fontSize:
                                        '12px',

                                    fontWeight:
                                        700,

                                    color:
                                        colors.textMuted,

                                    textTransform:
                                        'uppercase',

                                    letterSpacing:
                                        '0.07em',

                                    marginBottom:
                                        '5px'
                                }}
                            >
                                Selected Learner
                            </div>

                            <div
                                style={{
                                    fontWeight:
                                        700,

                                    fontSize:
                                        '17px',

                                    color:
                                        colors.navyDark
                                }}
                            >
                                {
                                    selectedStudent
                                        ?.name
                                    ||
                                    'No student selected'
                                }
                            </div>

                        </div>


                        {
                            students.length
                            ===
                            0
                            ?
                            (
                                <div
                                    style={{
                                        color:
                                            colors.textMuted,

                                        fontSize:
                                            '14px'
                                    }}
                                >
                                    No students available.
                                </div>
                            )
                            :
                            (
                                <select

                                    value={
                                        selectedStudentId
                                    }

                                    onChange={
                                        e =>
                                            setSelectedStudentId(
                                                e.target.value
                                            )
                                    }

                                    style={{
                                        minWidth:
                                            '320px',

                                        maxWidth:
                                            '460px',

                                        width:
                                            '100%',

                                        padding:
                                            '11px 13px',

                                        border:
                                            `1px solid ${colors.border}`,

                                        borderRadius:
                                            '10px',

                                        backgroundColor:
                                            colors.surface,

                                        color:
                                            colors.text,

                                        fontSize:
                                            '14px',

                                        outline:
                                            'none'
                                    }}
                                >

                                    {
                                        students.map(
                                            student => (

                                                <option
                                                    key={
                                                        student.id
                                                    }

                                                    value={
                                                        student.id
                                                    }
                                                >
                                                    {
                                                        student.name
                                                    }
                                                    {' — '}
                                                    {
                                                        student.email
                                                    }
                                                </option>
                                            )
                                        )
                                    }

                                </select>
                            )
                        }

                    </div>

                </section>


                {/* =========================================
                    Loading
                ========================================== */}

                {
                    loading
                    &&
                    (
                        <div
                            style={{
                                ...cardStyle,

                                padding:
                                    '26px',

                                color:
                                    colors.textMuted,

                                textAlign:
                                    'center'
                            }}
                        >
                            Loading analytics...
                        </div>
                    )
                }


                {
                    !loading
                    &&
                    analytics
                    &&
                    (
                        <>

                            {/* =================================
                                Overview Metrics
                            ================================== */}

                            <div
                                style={{
                                    display:
                                        'grid',

                                    gridTemplateColumns:
                                        'repeat(auto-fit, minmax(200px, 1fr))',

                                    gap:
                                        '14px',

                                    marginBottom:
                                        '22px'
                                }}
                            >

                                <MetricCard
                                    label="Confusion"
                                    value={
                                        confusion.toFixed(
                                            2
                                        )
                                    }
                                    helper="Current learner state"
                                    tone="amber"
                                    colors={
                                        colors
                                    }
                                />

                                <MetricCard
                                    label="Engagement"
                                    value={
                                        engagement.toFixed(
                                            2
                                        )
                                    }
                                    helper="Current participation"
                                    tone="green"
                                    colors={
                                        colors
                                    }
                                />

                                <MetricCard
                                    label="Avg. Mastery"
                                    value={
                                        `${(
                                            masteryAverage
                                            *
                                            100
                                        ).toFixed(0)}%`
                                    }
                                    helper="Across tracked concepts"
                                    tone="indigo"
                                    colors={
                                        colors
                                    }
                                />

                                <MetricCard
                                    label="Active Issues"
                                    value={
                                        activeMisconceptions
                                    }
                                    helper="Unresolved misconceptions"
                                    tone="danger"
                                    colors={
                                        colors
                                    }
                                />

                            </div>


                            <StudentAnalyticsCharts analytics={analytics} />


                            {/* =================================
                                Two-Column Analytics
                            ================================== */}

                            <div
                                className="lm-student-profile-grid"
                                style={{
                                    display: 'grid',
                                    gap: '18px',
                                    alignItems: 'stretch',
                                    marginBottom: '22px'
                                }}
                            >

                                {/* =============================
                                    Learner Profile
                                ============================== */}

                                <section
                                    style={{
                                        ...cardStyle,

                                        padding:
                                            '23px'
                                    }}
                                >

                                    <SectionHeader
                                        eyebrow="Profile"
                                        title="Learner Overview"
                                        subtitle="Longitudinal learner characteristics and current state."
                                        colors={
                                            colors
                                        }
                                    />


                                    <div
                                        style={{
                                            display:
                                                'grid',

                                            gridTemplateColumns:
                                                'repeat(2, minmax(0, 1fr))',

                                            gap:
                                                '12px'
                                        }}
                                    >

                                        <InfoCard
                                            label="Name"
                                            value={
                                                analytics
                                                    .student
                                                    .name
                                            }
                                            colors={
                                                colors
                                            }
                                        />

                                        <InfoCard
                                            label="Personality"
                                            value={
                                                analytics
                                                    .profile
                                                    .personality
                                                ||
                                                'Unknown'
                                            }
                                            colors={
                                                colors
                                            }
                                        />

                                        <InfoCard
                                            label="Learning Preference"
                                            value={
                                                analytics
                                                    .profile
                                                    .learning_preference
                                                ||
                                                'Unknown'
                                            }
                                            colors={
                                                colors
                                            }
                                        />

                                        <InfoCard
                                            label="Engagement"
                                            value={
                                                engagement.toFixed(
                                                    2
                                                )
                                            }
                                            colors={
                                                colors
                                            }
                                        />

                                    </div>


                                    <div
                                        style={{
                                            marginTop:
                                                '18px',

                                            padding:
                                                '16px',

                                            borderRadius:
                                                '13px',

                                            backgroundColor:
                                                colors.indigoSoft,

                                            border:
                                                '1px solid #DDE1FF'
                                        }}
                                    >

                                        <div
                                            style={{
                                                fontSize:
                                                    '12px',

                                                fontWeight:
                                                    700,

                                                color:
                                                    colors.indigo,

                                                textTransform:
                                                    'uppercase',

                                                letterSpacing:
                                                    '0.06em'
                                            }}
                                        >
                                            Current Learning State
                                        </div>

                                        <div
                                            style={{
                                                display:
                                                    'grid',

                                                gridTemplateColumns:
                                                    '1fr 1fr',

                                                gap:
                                                    '18px',

                                                marginTop:
                                                    '12px'
                                            }}
                                        >

                                            <StateBar
                                                label="Confusion"
                                                value={
                                                    confusion
                                                }
                                                colors={
                                                    colors
                                                }
                                                fill={
                                                    colors.amber
                                                }
                                            />

                                            <StateBar
                                                label="Engagement"
                                                value={
                                                    engagement
                                                }
                                                colors={
                                                    colors
                                                }
                                                fill={
                                                    colors.green
                                                }
                                            />

                                        </div>

                                    </div>

                                </section>


                                <LearnerRadarChart analytics={analytics} />

                            </div>


                            {/* =================================
                                Misconceptions
                            ================================== */}

                            <section
                                style={{
                                    ...cardStyle,

                                    padding:
                                        '23px',

                                    marginBottom:
                                        '22px'
                                }}
                            >

                                <SectionHeader
                                    eyebrow="Diagnostic Memory"
                                    title="Misconception History"
                                    subtitle="Recurring learner difficulties detected across tutoring interactions."
                                    colors={
                                        colors
                                    }
                                />


                                {
                                    analytics
                                        .misconceptions
                                        .length
                                    ===
                                    0
                                    ?
                                    (
                                        <EmptyState
                                            text="No misconception records."
                                            colors={
                                                colors
                                            }
                                        />
                                    )
                                    :
                                    (
                                        <div
                                            style={{
                                                display:
                                                    'grid',

                                                gridTemplateColumns:
                                                    'repeat(auto-fit, minmax(260px, 1fr))',

                                                gap:
                                                    '13px'
                                            }}
                                        >

                                            {
                                                analytics
                                                    .misconceptions
                                                    .map(
                                                        (
                                                            item,
                                                            index
                                                        ) => (

                                                            <MisconceptionCard
                                                                key={
                                                                    index
                                                                }

                                                                item={
                                                                    item
                                                                }

                                                                colors={
                                                                    colors
                                                                }
                                                            />
                                                        )
                                                    )
                                            }

                                        </div>
                                    )
                                }

                            </section>


                            {/* =================================
                                Submissions
                            ================================== */}

                            <section
                                style={{
                                    ...cardStyle,

                                    padding:
                                        '23px'
                                }}
                            >

                                <SectionHeader
                                    eyebrow="Work History"
                                    title="Student Submissions"
                                    subtitle="Review submitted code and recent assignment activity."
                                    colors={
                                        colors
                                    }                                    
                                />


                                {
                                    analytics
                                        .submissions
                                        .length
                                    ===
                                    0
                                    ?
                                    (
                                        <EmptyState
                                            text="No submissions yet."
                                            colors={
                                                colors
                                            }
                                        />
                                    )
                                    :
                                    (
                                        <div
                                            style={{
                                                display:
                                                    'flex',

                                                flexDirection:
                                                    'column',

                                                gap:
                                                    '12px'
                                            }}
                                        >

                                            {
                                                analytics
                                                    .submissions
                                                    .map(
                                                        submission => (

                                                            <SubmissionCard
                                                                key={
                                                                    submission.id
                                                                }
                                                                submission={
                                                                    submission
                                                                }
                                                                colors={
                                                                    colors
                                                                }
                                                                onGraded={
                                                                    handleSubmissionGraded
                                                                }
                                                                t={
                                                                    t
                                                                }
                                                            />
                                                        )
                                                    )
                                            }

                                        </div>
                                    )
                                }

                            </section>

                        </>
                    )
                }

            </div>

        </div>
    );
}


// =========================================================
// Section Header
// =========================================================

function SectionHeader({
    eyebrow,
    title,
    subtitle,
    colors
}) {

    return (

        <div
            style={{
                marginBottom:
                    '18px'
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

                    textTransform:
                        'uppercase',

                    letterSpacing:
                        '0.08em',

                    marginBottom:
                        '5px'
                }}
            >
                {eyebrow}
            </div>

            <h2
                style={{
                    margin:
                        0,

                    fontSize:
                        '19px',

                    color:
                        colors.navyDark
                }}
            >
                {title}
            </h2>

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

        </div>
    );
}


// =========================================================
// Metric Card
// =========================================================

function MetricCard({
    label,
    value,
    helper,
    tone,
    colors
}) {

    const toneMap = {

        indigo: {
            background:
                colors.indigoSoft,
            foreground:
                colors.indigo
        },

        green: {
            background:
                colors.greenSoft,
            foreground:
                colors.green
        },

        amber: {
            background:
                colors.amberSoft,
            foreground:
                colors.amber
        },

        danger: {
            background:
                colors.dangerSoft,
            foreground:
                colors.danger
        }
    };


    const selectedTone =
        toneMap[tone]
        ||
        toneMap.indigo;


    return (

        <div
            style={{
                padding:
                    '17px 18px',

                borderRadius:
                    '15px',

                border:
                    `1px solid ${colors.border}`,

                backgroundColor:
                    colors.surface,

                boxShadow:
                    '0 5px 20px rgba(23, 32, 51, 0.04)'
            }}
        >

            <div
                style={{
                    display:
                        'flex',

                    justifyContent:
                        'space-between',

                    alignItems:
                        'center'
                }}
            >

                <span
                    style={{
                        color:
                            colors.textSecondary,

                        fontSize:
                            '13px',

                        fontWeight:
                            650
                    }}
                >
                    {label}
                </span>

                <span
                    style={{
                        width:
                            '9px',

                        height:
                            '9px',

                        borderRadius:
                            '50%',

                        backgroundColor:
                            selectedTone.foreground
                    }}
                />

            </div>


            <div
                style={{
                    fontSize:
                        '26px',

                    lineHeight:
                        1,

                    fontWeight:
                        760,

                    color:
                        colors.navyDark,

                    marginTop:
                        '12px'
                }}
            >
                {value}
            </div>


            <div
                style={{
                    display:
                        'inline-block',

                    marginTop:
                        '10px',

                    padding:
                        '4px 7px',

                    borderRadius:
                        '999px',

                    backgroundColor:
                        selectedTone.background,

                    color:
                        selectedTone.foreground,

                    fontSize:
                        '11px',

                    fontWeight:
                        650
                }}
            >
                {helper}
            </div>

        </div>
    );
}


// =========================================================
// Info Card
// =========================================================

function InfoCard({
    label,
    value,
    colors
}) {

    return (

        <div
            style={{
                padding:
                    '15px',

                backgroundColor:
                    colors.surfaceSoft,

                border:
                    `1px solid ${colors.border}`,

                borderRadius:
                    '12px'
            }}
        >

            <div
                style={{
                    color:
                        colors.textMuted,

                    fontSize:
                        '11px',

                    fontWeight:
                        700,

                    letterSpacing:
                        '0.05em',

                    textTransform:
                        'uppercase',

                    marginBottom:
                        '7px'
                }}
            >
                {label}
            </div>

            <div
                style={{
                    fontWeight:
                        700,

                    fontSize:
                        '15px',

                    color:
                        colors.text
                }}
            >
                {value}
            </div>

        </div>
    );
}


// =========================================================
// State Bar
// =========================================================

function StateBar({
    label,
    value,
    colors,
    fill
}) {

    const safeValue =
        Math.max(
            0,
            Math.min(
                1,
                Number(value)
                ||
                0
            )
        );


    return (

        <div>

            <div
                style={{
                    display:
                        'flex',

                    justifyContent:
                        'space-between',

                    gap:
                        '10px',

                    fontSize:
                        '12px',

                    marginBottom:
                        '7px'
                }}
            >

                <span
                    style={{
                        fontWeight:
                            650,

                        color:
                            colors.textSecondary
                    }}
                >
                    {label}
                </span>

                <span
                    style={{
                        color:
                            colors.text
                    }}
                >
                    {
                        (
                            safeValue
                            *
                            100
                        ).toFixed(
                            0
                        )
                    }%
                </span>

            </div>


            <div
                style={{
                    height:
                        '7px',

                    borderRadius:
                        '999px',

                    backgroundColor:
                        '#FFFFFF',

                    overflow:
                        'hidden'
                }}
            >

                <div
                    style={{
                        width:
                            `${safeValue * 100}%`,

                        height:
                            '100%',

                        backgroundColor:
                            fill,

                        borderRadius:
                            '999px'
                    }}
                />

            </div>

        </div>
    );
}


// =========================================================
// Mastery Row
// =========================================================

function MasteryRow({
    concept,
    score,
    colors
}) {

    const safeScore =
        Math.max(
            0,
            Math.min(
                1,
                Number(
                    score
                )
                ||
                0
            )
        );


    return (

        <div>

            <div
                style={{
                    display:
                        'flex',

                    justifyContent:
                        'space-between',

                    alignItems:
                        'center',

                    marginBottom:
                        '7px',

                    gap:
                        '14px'
                }}
            >

                <strong
                    style={{
                        fontSize:
                            '13px',

                        color:
                            colors.text
                    }}
                >
                    {
                        concept
                    }
                </strong>

                <span
                    style={{
                        color:
                            colors.indigo,

                        fontWeight:
                            700,

                        fontSize:
                            '13px'
                    }}
                >
                    {
                        (
                            safeScore
                            *
                            100
                        ).toFixed(
                            0
                        )
                    }%
                </span>

            </div>


            <div
                style={{
                    height:
                        '9px',

                    backgroundColor:
                        colors.surfaceSoft,

                    borderRadius:
                        '999px',

                    overflow:
                        'hidden',

                    border:
                        `1px solid ${colors.border}`
                }}
            >

                <div
                    style={{
                        width:
                            `${safeScore * 100}%`,

                        height:
                            '100%',

                        backgroundColor:
                            colors.indigo,

                        borderRadius:
                            '999px'
                    }}
                />

            </div>

        </div>
    );
}


// =========================================================
// Misconception Card
// =========================================================

function MisconceptionCard({
    item,
    colors
}) {

    const resolved =
        Boolean(
            item.resolved
        );


    return (

        <article
            style={{
                padding:
                    '16px',

                border:
                    `1px solid ${
                        resolved
                            ? '#CCE7DF'
                            : '#F1DDB7'
                    }`,

                borderRadius:
                    '13px',

                backgroundColor:
                    resolved
                        ? colors.greenSoft
                        : colors.amberSoft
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
                        '12px'
                }}
            >

                <strong
                    style={{
                        fontSize:
                            '14px',

                        color:
                            colors.navyDark,

                        wordBreak:
                            'break-word'
                    }}
                >
                    {
                        item
                            .misconception
                    }
                </strong>


                <span
                    style={{
                        flexShrink:
                            0,

                        padding:
                            '4px 7px',

                        borderRadius:
                            '999px',

                        backgroundColor:
                            '#FFFFFF',

                        color:
                            resolved
                                ? colors.green
                                : colors.amber,

                        fontSize:
                            '11px',

                        fontWeight:
                            700
                    }}
                >
                    {
                        resolved
                            ? 'Resolved'
                            : 'Active'
                    }
                </span>

            </div>


            <div
                style={{
                    marginTop:
                        '12px',

                    color:
                        colors.textSecondary,

                    fontSize:
                        '12px'
                }}
            >
                Occurrences:{' '}
                <strong>
                    {
                        item
                            .occurrence_count
                    }
                </strong>
            </div>

        </article>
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

                border:
                    `1px dashed ${colors.border}`,

                borderRadius:
                    '13px',

                backgroundColor:
                    colors.surfaceSoft,

                color:
                    colors.textMuted,

                textAlign:
                    'center',

                fontSize:
                    '13px'
            }}
        >
            {text}
        </div>
    );
}


// =========================================================
// Submission Card
// =========================================================

function SubmissionCard({
    submission,
    colors,
    onGraded,
    t
}) {
    const [expanded, setExpanded] = useState(false);
    const [score, setScore] = useState(submission.score ?? '');
    const [feedback, setFeedback] = useState(submission.teacher_feedback ?? '');
    const [saving, setSaving] = useState(false);
    const [gradeMessage, setGradeMessage] = useState('');

    useEffect(() => {
        setScore(submission.score ?? '');
        setFeedback(submission.teacher_feedback ?? '');
    }, [submission.score, submission.teacher_feedback]);

    let dateText = t('Unknown time');
    if (submission.created_at) {
        try {
            dateText = new Date(submission.created_at).toLocaleString();
        } catch {
            dateText = String(submission.created_at);
        }
    }

    const saveGrade = async () => {
        const numericScore = Number(score);

        if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
            setGradeMessage(t('Score must be between 0 and 100.'));
            return;
        }

        try {
            setSaving(true);
            setGradeMessage('');

            const response = await fetch(
                `/teacher/submissions/${submission.id}/grade`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        score: numericScore,
                        teacher_feedback: feedback.trim() || null
                    })
                }
            );

            if (!response.ok) {
                let detail = t('Failed to save grading.');
                try {
                    const data = await response.json();
                    detail = data.detail || detail;
                } catch {
                    // Keep translated fallback.
                }
                throw new Error(detail);
            }

            const updated = await response.json();
            onGraded(updated);
            setGradeMessage(t('Grading saved.'));
        } catch (error) {
            console.error(error);
            setGradeMessage(error.message || t('Failed to save grading.'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <article
            style={{
                border: `1px solid ${colors.border}`,
                borderRadius: '12px',
                backgroundColor: colors.surfaceSoft,
                overflow: 'hidden'
            }}
        >
            <div
                style={{
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '14px',
                    flexWrap: 'wrap'
                }}
            >
                <div
                    style={{
                        minWidth: 0,
                        flex: '1 1 260px'
                    }}
                >
                    <div
                        style={{
                            fontWeight: 700,
                            fontSize: '16px',
                            overflowWrap: 'anywhere'
                        }}
                    >
                        📝 {submission.assignment_title || `${t('Assignment')} #${submission.assignment_id}`}
                    </div>

                    <div
                        style={{
                            marginTop: '6px',
                            color: colors.textMuted,
                            fontSize: '12px',
                            lineHeight: 1.5,
                            overflowWrap: 'anywhere'
                        }}
                    >
                        {t('Submission')} #{submission.id} {' • '} {dateText} {' • '}
                        {t('Status')}: {submission.status === 'graded' ? t('Graded') : t('Submitted')}
                    </div>

                    {submission.score !== null && submission.score !== undefined && (
                        <div
                            style={{
                                marginTop: '6px',
                                color: colors.green,
                                fontWeight: 700
                            }}
                        >
                            {t('Score')}: {submission.score} / 100
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setExpanded(previous => !previous)}
                    style={{
                        padding: '8px 12px',
                        border: `1px solid ${colors.border}`,
                        borderRadius: '8px',
                        backgroundColor: colors.surface,
                        color: colors.text,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                    }}
                >
                    {expanded ? t('Hide details') : t('Review / Grade')}
                </button>
            </div>

            {expanded && (
                <div style={{ padding: '0 16px 16px' }}>
                    <pre
                        style={{
                            margin: '0 0 16px',
                            padding: '14px',
                            borderRadius: '10px',
                            backgroundColor: colors.navyDark,
                            color: '#FFFFFF',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                            overflowX: 'auto',
                            maxHeight: '360px',
                            overflowY: 'auto'
                        }}
                    >
                        {submission.code || '# No submission content'}
                    </pre>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'minmax(120px, 180px) minmax(0, 1fr)',
                            gap: '14px',
                            alignItems: 'start'
                        }}
                    >
                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    marginBottom: '6px',
                                    fontWeight: 700,
                                    fontSize: '13px'
                                }}
                            >
                                {t('Score (0-100)')}
                            </label>

                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                value={score}
                                onChange={event => setScore(event.target.value)}
                                style={{
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    padding: '10px',
                                    border: `1px solid ${colors.border}`,
                                    borderRadius: '8px'
                                }}
                            />
                        </div>

                        <div style={{ minWidth: 0 }}>
                            <label
                                style={{
                                    display: 'block',
                                    marginBottom: '6px',
                                    fontWeight: 700,
                                    fontSize: '13px'
                                }}
                            >
                                {t('Teacher feedback')}
                            </label>

                            <textarea
                                rows={4}
                                value={feedback}
                                onChange={event => setFeedback(event.target.value)}
                                placeholder={t('Write feedback for the student...')}
                                style={{
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    resize: 'vertical',
                                    padding: '10px',
                                    border: `1px solid ${colors.border}`,
                                    borderRadius: '8px',
                                    lineHeight: 1.5,
                                    overflowWrap: 'anywhere'
                                }}
                            />
                        </div>
                    </div>

                    <div
                        style={{
                            marginTop: '12px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '12px',
                            alignItems: 'center',
                            flexWrap: 'wrap'
                        }}
                    >
                        <span
                            style={{
                                color: colors.textSecondary,
                                fontSize: '13px',
                                overflowWrap: 'anywhere'
                            }}
                        >
                            {gradeMessage}
                        </span>

                        <button
                            type="button"
                            onClick={saveGrade}
                            disabled={saving}
                            style={{
                                padding: '10px 15px',
                                border: 'none',
                                borderRadius: '9px',
                                backgroundColor: colors.navy,
                                color: '#FFFFFF',
                                fontWeight: 700,
                                cursor: saving ? 'not-allowed' : 'pointer',
                                opacity: saving ? 0.6 : 1,
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {saving ? t('Saving grading...') : t('Save grading')}
                        </button>
                    </div>
                </div>
            )}
        </article>
    );
}


// =========================================================
// PropTypes
// =========================================================

StudentAnalytics.propTypes = {

    onBack:
        PropTypes.func.isRequired
};


SectionHeader.propTypes = {

    eyebrow:
        PropTypes.string.isRequired,

    title:
        PropTypes.string.isRequired,

    subtitle:
        PropTypes.string.isRequired,

    colors:
        PropTypes.object.isRequired
};


MetricCard.propTypes = {

    label:
        PropTypes.string.isRequired,

    value:
        PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.number
        ]).isRequired,

    helper:
        PropTypes.string.isRequired,

    tone:
        PropTypes.string.isRequired,

    colors:
        PropTypes.object.isRequired
};


InfoCard.propTypes = {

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


StateBar.propTypes = {

    label:
        PropTypes.string.isRequired,

    value:
        PropTypes.number.isRequired,

    colors:
        PropTypes.object.isRequired,

    fill:
        PropTypes.string.isRequired
};


MasteryRow.propTypes = {

    concept:
        PropTypes.string.isRequired,

    score:
        PropTypes.number.isRequired,

    colors:
        PropTypes.object.isRequired
};


MisconceptionCard.propTypes = {

    item:
        PropTypes.shape({

            misconception:
                PropTypes.string,

            occurrence_count:
                PropTypes.number,

            resolved:
                PropTypes.bool
        }).isRequired,

    colors:
        PropTypes.object.isRequired
};


EmptyState.propTypes = {

    text:
        PropTypes.string.isRequired,

    colors:
        PropTypes.object.isRequired
};


SubmissionCard.propTypes = {
    submission: PropTypes.object.isRequired,
    colors: PropTypes.object.isRequired,
    onGraded: PropTypes.func.isRequired,
    t: PropTypes.func.isRequired
};


export default StudentAnalytics;