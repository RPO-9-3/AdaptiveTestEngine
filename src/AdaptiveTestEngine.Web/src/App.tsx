import { useState, useEffect } from 'react';
import {
  getQuestions,
  addQuestion,
  deleteQuestion,
  getTests,
  getTestResults,
} from './services/api';
import type { Question, TestSession, TestResult } from './services/api';
import './App.css';

function App() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [tests, setTests] = useState<TestSession[]>([]);
  const [selectedTest, setSelectedTest] = useState<TestResult | null>(null);
  const [text, setText] = useState('');
  const [difficulty, setDifficulty] = useState(2);
  const [variants, setVariants] = useState<string[]>(['', '']);
  const [correctIdx, setCorrectIdx] = useState(0);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'questions' | 'tests'>('questions');

  useEffect(() => {
    loadQuestions();
    loadTests();
  }, []);

  const loadQuestions = async () => {
    try {
      setQuestions(await getQuestions());
    } catch (e) {
      console.error('Не удалось загрузить вопросы:', e);
    }
  };

  const loadTests = async () => {
    try {
      setTests(await getTests());
    } catch (e) {
      console.error('Не удалось загрузить тесты:', e);
    }
  };

  const addVariant = () => setVariants([...variants, '']);
  const removeVariant = (i: number) =>
    setVariants(variants.filter((_, idx) => idx !== i));
  const setVariant = (i: number, val: string) =>
    setVariants(variants.map((v, idx) => (idx === i ? val : v)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const filled = variants.map(v => v.trim()).filter(Boolean);
    if (!text.trim()) return setError('Введите текст вопроса');
    if (filled.length < 2) return setError('Минимум 2 варианта ответа');
    if (!filled.includes(variants[correctIdx].trim()))
      return setError('Отмеченный правильный ответ пуст');

    await addQuestion({
      text: text.trim(),
      difficulty,
      options: filled,
      correctAnswer: variants[correctIdx].trim(),
    });

    setText('');
    setVariants(['', '']);
    setCorrectIdx(0);
    loadQuestions();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Удалить вопрос?')) return;
    await deleteQuestion(id);
    loadQuestions();
  };

  const handleViewResults = async (testId: number) => {
    try {
      const results = await getTestResults(testId);
      setSelectedTest(results);
    } catch (e) {
      console.error('Не удалось загрузить результаты:', e);
    }
  };

  const handleCloseResults = () => setSelectedTest(null);

  return (
    <div className="container">
      <h1>AdaptiveTestEngine — Панель преподавателя</h1>

      <div className="tabs">
        <button
          className={activeTab === 'questions' ? 'active' : ''}
          onClick={() => setActiveTab('questions')}
        >
          Вопросы ({questions.length})
        </button>
        <button
          className={activeTab === 'tests' ? 'active' : ''}
          onClick={() => setActiveTab('tests')}
        >
          Результаты тестов ({tests.length})
        </button>
      </div>

      {activeTab === 'questions' && (
        <>
          <section className="card">
            <h2>Добавить вопрос</h2>
            <form onSubmit={handleSubmit} className="form">
              <label className="field">
                <span>Текст вопроса</span>
                <input
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Например: Что такое ООП?"
                />
              </label>

              <label className="field">
                <span>Сложность</span>
                <select
                  value={difficulty}
                  onChange={e => setDifficulty(+e.target.value)}
                >
                  {[1, 2, 3, 4, 5].map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field">
                <span>
                  Варианты ответов <em>(отметь правильный)</em>
                </span>
                <div className="variants">
                  {variants.map((v, i) => (
                    <div className="variant-row" key={i}>
                      <input
                        type="radio"
                        name="correct"
                        checked={correctIdx === i}
                        onChange={() => setCorrectIdx(i)}
                        title="Правильный ответ"
                      />
                      <input
                        value={v}
                        onChange={e => setVariant(i, e.target.value)}
                        placeholder={`Вариант ${i + 1}`}
                      />
                      {variants.length > 2 && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => removeVariant(i)}
                          title="Удалить вариант"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={addVariant}
                  >
                    + Добавить вариант
                  </button>
                </div>
              </div>

              {error && <p className="error">{error}</p>}
              <button type="submit" className="primary">
                Добавить вопрос
              </button>
            </form>
          </section>

          <section className="card">
            <h2>Банк вопросов ({questions.length})</h2>
            {questions.length === 0 ? (
              <div className="empty-hint">
                <p>Банк вопросов пуст</p>
                <p>
                  Добавьте первый вопрос через форму выше, затем студент сможет
                  пройти тест.
                </p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Вопрос</th>
                    <th>Сложность</th>
                    <th>Правильный ответ</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map(q => (
                    <tr key={q.id}>
                      <td>{q.id}</td>
                      <td>{q.text}</td>
                      <td>
                        <span className={`badge d${q.difficulty}`}>
                          {q.difficulty}
                        </span>
                      </td>
                      <td>{q.correctAnswer}</td>
                      <td>
                        <button
                          className="icon-btn danger"
                          onClick={() => handleDelete(q.id)}
                          title="Удалить"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}

      {activeTab === 'tests' && (
        <section className="card">
          <h2>Пройденные тесты</h2>
          {tests.length === 0 ? (
            <div className="empty-hint">
              <p>Тестов ещё не было</p>
              <p>
                Студенты смогут пройти тест после того, как вы добавите вопросы.
              </p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Студент</th>
                  <th>Дата</th>
                  <th>Вопросов</th>
                  <th>Правильно</th>
                  <th>Точность</th>
                  <th>Уровень</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tests.map(t => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td>{t.studentName}</td>
                    <td>{new Date(t.startedAt).toLocaleString('ru-RU')}</td>
                    <td>{t.totalAnswers ?? 0}</td>
                    <td>{t.correctAnswers ?? 0}</td>
                    <td>
                      <span
                        className={`badge ${
                          ((t.correctAnswers ?? 0) / (t.totalAnswers ?? 1)) *
                            100 >=
                          70
                            ? 'd1'
                            : ((t.correctAnswers ?? 0) / (t.totalAnswers ?? 1)) *
                                100 >=
                              50
                            ? 'd3'
                            : 'd4'
                        }`}
                      >
                        {(
                          ((t.correctAnswers ?? 0) / (t.totalAnswers ?? 1)) *
                          100
                        ).toFixed(0)}
                        %
                      </span>
                    </td>
                    <td>
                      <span className="badge d2">{t.currentLevel.toFixed(1)}</span>
                    </td>
                    <td>
                      <button
                        className="icon-btn"
                        onClick={() => handleViewResults(t.id)}
                        title="Посмотреть детали"
                      >
                        👁
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {selectedTest && (
        <div className="modal-overlay" onClick={handleCloseResults}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Результаты: {selectedTest.studentName}</h2>
              <button className="icon-btn" onClick={handleCloseResults}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="stats">
                <div className="stat">
                  <div className="stat-value">{selectedTest.totalQuestions}</div>
                  <div className="stat-label">Вопросов</div>
                </div>
                <div className="stat">
                  <div className="stat-value">{selectedTest.correctAnswers}</div>
                  <div className="stat-label">Правильно</div>
                </div>
                <div className="stat">
                  <div className="stat-value">{selectedTest.accuracy}%</div>
                  <div className="stat-label">Точность</div>
                </div>
                <div className="stat">
                  <div className="stat-value">
                    {selectedTest.finalLevel.toFixed(1)}
                  </div>
                  <div className="stat-label">Уровень</div>
                </div>
              </div>
              <h3>История ответов</h3>
              <div className="answers-list">
                {selectedTest.answers.map((a, i) => (
                  <div
                    key={i}
                    className={`answer-item ${a.isCorrect ? 'correct' : 'incorrect'}`}
                  >
                    <div className="answer-header">
                      <span className="answer-question">{a.questionText}</span>
                      <span className={`badge d${a.difficulty}`}>
                        Сложность: {a.difficulty}
                      </span>
                      <span className={`answer-status ${a.isCorrect ? 'correct' : 'incorrect'}`}>
                        {a.isCorrect ? 'Верно' : 'Неверно'}
                      </span>
                    </div>
                    <div className="answer-compare">
                      <div className="answer-line">
                        <span className="answer-label">Ваш ответ:</span>
                        <span
                          className={`answer-value ${a.isCorrect ? 'ok' : 'bad'}`}
                        >
                          {a.selectedAnswer}
                        </span>
                      </div>
                      <div className="answer-line">
                        <span className="answer-label">Правильный ответ:</span>
                        <span className="answer-value ok">{a.correctAnswer}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;