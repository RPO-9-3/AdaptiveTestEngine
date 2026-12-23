const API_BASE = '';

export interface Question {
  id: number;
  text: string;
  difficulty: number;
  correctAnswer: string;
  options: string;
}

export interface TestSession {
  id: number;
  studentName: string;
  currentLevel: number;
  startedAt: string;
  isCompleted: boolean;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

export const getQuestions = () => request<Question[]>('/api/questions');

export const addQuestion = (data: {
  text: string;
  difficulty: number;
  options: string[];
  correctAnswer: string;
}) =>
  request('/api/questions', {
    method: 'POST',
    body: JSON.stringify({
      text: data.text,
      difficulty: data.difficulty,
      options: JSON.stringify(data.options),
      correctAnswer: data.correctAnswer,
    }),
  });

export const deleteQuestion = (id: number) =>
  fetch(`${API_BASE}/api/questions/${id}`, { method: 'DELETE' });

export const startTest = (studentName: string) =>
  request<TestSession>('/api/tests/start', {
    method: 'POST',
    body: JSON.stringify({ studentName }),
  });

export const submitAnswer = (
  sessionId: number,
  questionId: number,
  selectedAnswer: string,
) =>
  request(`/api/tests/${sessionId}/answer`, {
    method: 'POST',
    body: JSON.stringify({ questionId, selectedAnswer }),
  });

export interface TestSession {
  id: number;
  studentName: string;
  currentLevel: number;
  startedAt: string;
  isCompleted: boolean;
  totalAnswers?: number;
  correctAnswers?: number;
}

export interface TestResult {
  sessionId: number;
  studentName: string;
  startedAt: string;
  finalLevel: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  answers: Array<{
    questionId: number;
    questionText: string;
    selectedAnswer: string;
    correctAnswer: string;
    difficulty: number;
    isCorrect: boolean;
  }>;
}

export const getTests = () => request<TestSession[]>('/api/tests');

export const getTestResults = (id: number) =>
  request<TestResult>(`/api/tests/${id}/results`);

export const completeTest = (id: number) =>
  request(`/api/tests/${id}/complete`, { method: 'PATCH' });