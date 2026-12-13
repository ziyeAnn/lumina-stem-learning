const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'agenticTutorAuthToken';
const USER_KEY = 'agenticTutorAuthUser';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}, timeout = 30000) {
  const controller = new AbortController();
  let timedOut = false;
  const external = options.signal;
  const abort = () => controller.abort();
  if (external?.aborted) abort();
  else external?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeout);
  const token = localStorage.getItem(TOKEN_KEY);
  try {
    const response = await fetch(`${BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === 'string' ? data.detail : data.detail?.message;
      throw new ApiError(detail || `Request failed (${response.status})`, response.status);
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError' && timedOut) {
      throw new ApiError('The server took too long to respond. Please retry.', 408);
    }
    if (error instanceof TypeError) throw new ApiError('Cannot connect to the server. Please check the backend.', 0);
    throw error;
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', abort);
  }
}

const post = (path, body, options = {}, timeout) => request(path, {
  method: 'POST', body: JSON.stringify(body), ...options,
}, timeout);

export const api = {
  captcha: () => request('/auth/captcha', { cache: 'no-store' }),
  login: (role, data) => post(`/auth/${role}/login`, data),
  register: (role, data) => post(`/auth/${role}/register`, data),
  me: () => request('/auth/me'),
  logout: () => post('/auth/logout', {}),
  courses: () => request('/student/courses'),
  assignments: courseId => request(`/student/courses/${courseId}/assignments`),
  assignment: id => request(`/student/assignments/${id}`),
  submissions: studentId => request(`/student/${studentId}/submissions`),
  submit: data => post('/student/submissions', data),
  run: (assignmentId, code, signal) => post(`/student/assignments/${assignmentId}/run`, { code }, { signal }, 15000),
  history: assignmentId => request(`/tutor/history/${assignmentId}`),
  tutor: (data, signal) => post('/tutor/plan', data, { signal }, 120000),
};

export function saveSession(result) {
  localStorage.setItem(TOKEN_KEY, result.access_token);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export const accountApi = {
  rename: name => request('/auth/me', {method:'PATCH',body:JSON.stringify({name})}),
  password: data => post('/auth/change-password',data),
  classes: role => request(`/${role}/classrooms`),
  create: (name, description = '') => post('/teacher/classrooms',{name, description}),
  updateClassroom: (id, data) => request(`/teacher/classrooms/${id}`,{method:'PATCH',body:JSON.stringify(data)}),
  renameClass: (id,name) => request(`/teacher/classrooms/${id}`,{method:'PATCH',body:JSON.stringify({name})}),
  archive: id => post(`/teacher/classrooms/${id}/archive`,{}),
  restore: id => post(`/teacher/classrooms/${id}/restore`,{}),
  deleteClassroom: id => request(`/teacher/classrooms/${id}`,{method:'DELETE'}),
  join: invite_code => post('/student/classrooms/join',{invite_code}),
  leave: id => post(`/student/classrooms/${id}/leave`,{}),
  reset: id => post(`/teacher/classrooms/${id}/reset-invite`,{}),
  members: id => request(`/teacher/classrooms/${id}/members`),
  remove: (id,sid) => request(`/teacher/classrooms/${id}/members/${sid}`,{method:'DELETE'}),
  courses: () => request('/teacher/courses'),
  link: (id,course_id) => post(`/teacher/classrooms/${id}/courses`,{course_id}),
  unlink: (id,cid) => request(`/teacher/classrooms/${id}/courses/${cid}`,{method:'DELETE'}),
};
