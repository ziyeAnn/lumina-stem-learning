const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const AUTH_TOKEN_KEY =
    'agenticTutorAuthToken';

const AUTH_USER_KEY =
    'agenticTutorAuthUser';


export function getAuthToken() {
    return window.localStorage.getItem(
        AUTH_TOKEN_KEY
    );
}


export function getStoredAuthUser() {
    const raw =
        window.localStorage.getItem(
            AUTH_USER_KEY
        );

    if (!raw) {
        return null;
    }

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}


export function saveAuthSession(
    authResult
) {
    if (
        !authResult?.access_token
        ||
        !authResult?.user
    ) {
        throw new Error(
            'Invalid authentication response'
        );
    }

    window.localStorage.setItem(
        AUTH_TOKEN_KEY,
        authResult.access_token
    );

    window.localStorage.setItem(
        AUTH_USER_KEY,
        JSON.stringify(
            authResult.user
        )
    );
}


export function clearAuthSession() {
    window.localStorage.removeItem(
        AUTH_TOKEN_KEY
    );

    window.localStorage.removeItem(
        AUTH_USER_KEY
    );
}


async function readApiError(
    response,
    fallback
) {
    try {
        const data =
            await response.json();

        const detail =
            data?.detail;

        if (
            typeof detail
            ===
            'string'
        ) {
            return detail;
        }

        if (
            detail
            &&
            typeof detail
            ===
            'object'
        ) {
            if (
                typeof detail.message
                ===
                'string'
            ) {
                const errors =
                    Array.isArray(
                        detail.errors
                    )
                    ? detail.errors.join(
                        '; '
                    )
                    : '';

                return errors
                    ? `${detail.message} ${errors}`
                    : detail.message;
            }

            return JSON.stringify(
                detail
            );
        }

    } catch {
        // Use fallback.
    }

    return fallback;
}


export async function authFetch(
    input,
    options = {}
) {
    const token =
        getAuthToken();

    const headers =
        new Headers(
            options.headers
            ||
            (
                input instanceof Request
                    ? input.headers
                    : undefined
            )
        );

    if (
        token
        &&
        !headers.has(
            'Authorization'
        )
    ) {
        headers.set(
            'Authorization',
            `Bearer ${token}`
        );
    }

    return window.__agenticOriginalFetch(
        input,
        {
            ...options,
            headers
        }
    );
}


// Existing components still contain a few direct fetch() calls.
// Install one small wrapper so those requests receive the same
// Bearer token without forcing a rewrite of every page at once.
export function installAuthFetchInterceptor() {
    if (
        window
            .__agenticAuthFetchInstalled
    ) {
        return;
    }

    window
        .__agenticOriginalFetch =
        window.fetch.bind(
            window
        );

    window.fetch =
        async (
            input,
            options = {}
        ) => {
            const url =
                typeof input
                ===
                'string'
                    ? input
                    : input.url;

            const target = new URL(url, window.location.href);
            const base = new URL(API_BASE_URL || window.location.origin, window.location.href);
            const apiPath = /^\/(auth|student|tutor|teacher|analytics|profile|question-bank|health)(\/|$)/;
            if (target.origin === window.location.origin && apiPath.test(target.pathname) && API_BASE_URL && target.origin !== base.origin && typeof input === 'string') {
                return authFetch(`${API_BASE_URL}${target.pathname}${target.search}`, options);
            }
            if (target.origin === base.origin && apiPath.test(target.pathname)) return authFetch(input, options);

            return window
                .__agenticOriginalFetch(
                    input,
                    options
                );
        };

    window
        .__agenticAuthFetchInstalled =
        true;
}


installAuthFetchInterceptor();


// ==========================================
// Authentication
// ==========================================

async function authRequest(
    path,
    data
) {
    const response =
        await window
            .__agenticOriginalFetch(
                `${API_BASE_URL}${path}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type':
                            'application/json'
                    },
                    body:
                        JSON.stringify(
                            data
                        )
                }
            );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Authentication failed'
            )
        );
    }

    const result =
        await response.json();

    saveAuthSession(
        result
    );

    return result;
}


export async function studentLogin(
    data
) {
    return authRequest(
        '/auth/student/login',
        data
    );
}


export async function studentRegister(
    data
) {
    return authRequest(
        '/auth/student/register',
        data
    );
}


export async function teacherLogin(
    data
) {
    return authRequest(
        '/auth/teacher/login',
        data
    );
}


export async function teacherRegister(
    data
) {
    return authRequest(
        '/auth/teacher/register',
        data
    );
}


export async function getCurrentUser() {
    const token =
        getAuthToken();

    if (!token) {
        return null;
    }

    const response =
        await authFetch(
            `${API_BASE_URL}/auth/me`
        );

    if (!response.ok) {
        clearAuthSession();
        return null;
    }

    const user =
        await response.json();

    window.localStorage.setItem(
        AUTH_USER_KEY,
        JSON.stringify(
            user
        )
    );

    return user;
}


export async function logoutUser() {
    const token =
        getAuthToken();

    if (token) {
        try {
            await authFetch(
                `${API_BASE_URL}/auth/logout`,
                {
                    method: 'POST'
                }
            );
        } catch {
            // Local logout should still succeed.
        }
    }

    clearAuthSession();
}


// ==========================================
// Tutor
// ==========================================

export async function getTutorPlan(
    data
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/tutor/plan`,
            {
                method: 'POST',
                headers: {
                    'Content-Type':
                        'application/json'
                },
                body:
                    JSON.stringify(
                        data
                    )
            }
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to get tutor response'
            )
        );
    }

    return response.json();
}


// ==========================================
// Student Courses
// ==========================================

export async function getStudentCourses() {
    const response =
        await authFetch(
            `${API_BASE_URL}/student/courses`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load courses'
            )
        );
    }

    return response.json();
}


// ==========================================
// Student Assignments
// ==========================================

export async function getStudentAssignments(
    courseId
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/student/courses/${courseId}/assignments`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load assignments'
            )
        );
    }

    return response.json();
}


// ==========================================
// Student Submissions
// ==========================================

export async function submitAssignment(
    data
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/student/submissions`,
            {
                method: 'POST',
                headers: {
                    'Content-Type':
                        'application/json'
                },
                body:
                    JSON.stringify(
                        data
                    )
            }
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to submit assignment'
            )
        );
    }

    return response.json();
}


export async function getStudentSubmissions(
    studentId
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/student/${studentId}/submissions`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load student submissions'
            )
        );
    }

    return response.json();
}


// ==========================================
// Teacher Courses
// ==========================================

export async function getTeacherCourses() {
    const response =
        await authFetch(
            `${API_BASE_URL}/teacher/courses`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load teacher courses'
            )
        );
    }

    return response.json();
}


// ==========================================
// Question Bank
// ==========================================

export async function getQuestionBank(
    filters = {}
) {
    const params =
        new URLSearchParams();

    Object.entries(
        filters
    ).forEach(
        ([key, value]) => {
            if (
                value !== undefined
                &&
                value !== null
                &&
                value !== ''
            ) {
                params.set(
                    key,
                    String(value)
                );
            }
        }
    );

    const query =
        params.toString();

    const response =
        await authFetch(
            `${API_BASE_URL}/question-bank${
                query
                    ? `?${query}`
                    : ''
            }`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load question bank'
            )
        );
    }

    return response.json();
}


export async function getQuestionBankItem(
    questionId
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/question-bank/${questionId}`
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to load question'
            )
        );
    }

    return response.json();
}


export async function createQuestionBankItem(
    data
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/question-bank`,
            {
                method: 'POST',
                headers: {
                    'Content-Type':
                        'application/json'
                },
                body:
                    JSON.stringify(
                        data
                    )
            }
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to create question'
            )
        );
    }

    return response.json();
}


export async function updateQuestionBankItem(
    questionId,
    data
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/question-bank/${questionId}`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type':
                        'application/json'
                },
                body:
                    JSON.stringify(
                        data
                    )
            }
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to update question'
            )
        );
    }

    return response.json();
}


export async function publishQuestionBankItem(
    questionId,
    data
) {
    const response =
        await authFetch(
            `${API_BASE_URL}/question-bank/${questionId}/publish`,
            {
                method: 'POST',
                headers: {
                    'Content-Type':
                        'application/json'
                },
                body:
                    JSON.stringify(
                        data
                    )
            }
        );

    if (!response.ok) {
        throw new Error(
            await readApiError(
                response,
                'Failed to publish question'
            )
        );
    }

    return response.json();
}
