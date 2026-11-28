import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft,
  CheckCircle,
  ChevronRight,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getDatasetForModule } from '../lib/resourcesData';

export function ModuleViewer() {
  const { courseId, moduleId } = useParams();
  const { courses, user, enrollments, updateProgress } = useApp();

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setQuizAnswers({});
    setShowResults(false);
    setValidationError(null);
  }, [courseId, moduleId]);

  const course = courses.find((c) => c.id === courseId);
  const module = course?.modules.find((m) => m.id === moduleId);
  const enrollment = enrollments.find((e) => e.courseId === courseId && e.userId === user?.id);

  if (!course || !module) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <p className="text-slate-600 mb-4">Module not available.</p>
        <Link to="/curriculum" className="text-blue-600 font-semibold hover:underline">
          Return to Roadmap
        </Link>
      </div>
    );
  }

  const isCompleted = enrollment?.completedModules.includes(module.id) || false;
  const quiz = module.quiz;
  const moduleDataset = getDatasetForModule(module.id);

  const calculateScore = () => {
    let correct = 0;
    quiz.questions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct++;
    });
    return Math.round((correct / quiz.questions.length) * 100);
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allAnswered = quiz.questions.every((q) => quizAnswers[q.id] !== undefined);
    if (!allAnswered) {
      setValidationError('Please answer all questions before submitting your assessment.');
      return;
    }

    setValidationError(null);
    const score = calculateScore();
    setShowResults(true);

    if (score >= quiz.passMarkPercentage && user) {
      updateProgress(course.id, module.id, true);
    }
  };

  const downloadFile = (fileName: string, content: string, mimeType: string = 'text/plain') => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadNotes = () => {
    const reviewQuestions = quiz.questions
      .map(
        (q, i) =>
          `${i + 1}. **${q.text}**\n` +
          q.options.map((opt, idx) => `   - ${idx === q.correctIndex ? '[Correct] ' : ''}${opt}`).join('\n')
      )
      .join('\n\n');

    const markdownNotes = `# ${course.title}
## ${module.title}

${module.content.trim()}

---

## Knowledge Check Study Guide (${quiz.title})

${reviewQuestions}

---
*Datalabs Analytics Academy — Data-to-Dollars Accelerator*
`;

    downloadFile(`${module.id}_Lecture_Notes.md`, markdownNotes, 'text/markdown');
  };

  const handleDownloadDataset = () => {
    downloadFile(moduleDataset.filename, moduleDataset.content, 'text/csv');
  };

  const currentModuleIndex = course.modules.findIndex((m) => m.id === module.id);
  const nextModule =
    currentModuleIndex >= 0 && currentModuleIndex < course.modules.length - 1
      ? course.modules[currentModuleIndex + 1]
      : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 w-full">
      <Link
        to={`/course/${course.id}`}
        className="text-sm text-blue-600 hover:underline inline-flex items-center mb-6 print:hidden"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to {course.title}
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-8 print:border-none">
        <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-wrap gap-3 justify-between items-center">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">{course.title}</p>
            <h1 className="text-2xl font-bold text-slate-900">{module.title}</h1>
          </div>
          {isCompleted && (
            <span className="inline-flex items-center text-sm font-semibold text-green-700 print:hidden">
              <CheckCircle className="w-4 h-4 mr-1.5" /> Completed
            </span>
          )}
        </div>

        <div className="p-8 prose prose-slate prose-headings:text-slate-900 prose-a:text-blue-600 max-w-none text-slate-700 border-b border-slate-200">
          <ReactMarkdown>{module.content}</ReactMarkdown>
        </div>

        <div className="bg-slate-50 p-6 print:hidden">
          <h3 className="font-bold text-slate-900 mb-4 text-sm">Module Lab Files & Offline Notes</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleDownloadDataset}
              className="flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold py-2.5 px-4 rounded-xl transition text-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-green-600 shrink-0" />
              <span className="truncate">Dataset (.csv)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadNotes}
              className="flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold py-2.5 px-4 rounded-xl transition text-sm"
            >
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Notes (.md)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold py-2.5 px-4 rounded-xl transition text-sm"
            >
              <Printer className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="truncate">Save as PDF</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-3 font-mono">
            Included lab file: {moduleDataset.filename}
          </p>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 text-white print:hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <h2 className="text-xl font-bold">{quiz.title}</h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {quiz.questions.length} Questions · Pass mark {quiz.passMarkPercentage}%
          </span>
        </div>

        <form onSubmit={handleQuizSubmit}>
          <div className="space-y-6">
            {quiz.questions.map((q, qIndex) => (
              <div key={q.id} className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                <p className="font-semibold text-white mb-4">
                  {qIndex + 1}. {q.text}
                </p>
                <div className="space-y-2.5">
                  {q.options.map((opt, oIndex) => {
                    const isSelected = quizAnswers[q.id] === oIndex;
                    const isCorrect = oIndex === q.correctIndex;

                    let bgClass = 'bg-slate-900 hover:bg-slate-700';
                    let borderClass = isSelected
                      ? 'border-blue-500 ring-1 ring-blue-500'
                      : 'border-slate-700';

                    if (showResults) {
                      if (isCorrect) {
                        bgClass = 'bg-green-900/40';
                        borderClass = 'border-green-500 ring-1 ring-green-500';
                      } else if (isSelected && !isCorrect) {
                        bgClass = 'bg-red-900/40';
                        borderClass = 'border-red-500 ring-1 ring-red-500';
                      }
                    }

                    return (
                      <label
                        key={oIndex}
                        className={`flex items-center p-3.5 border rounded-xl cursor-pointer transition ${bgClass} ${borderClass}`}
                      >
                        <input
                          type="radio"
                          name={`question_${q.id}`}
                          value={oIndex}
                          checked={isSelected}
                          onChange={() => {
                            if (!showResults) {
                              setValidationError(null);
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: oIndex }));
                            }
                          }}
                          disabled={showResults}
                          className="h-4 w-4 text-blue-500 focus:ring-blue-500 border-slate-500 bg-slate-800 shrink-0"
                        />
                        <span className="ml-3 text-sm text-slate-200">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {validationError && (
            <div className="mt-6 p-4 rounded-xl bg-amber-900/40 border border-amber-500/50 text-amber-200 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {!showResults ? (
            <div className="mt-8">
              <button
                type="submit"
                className="bg-white text-slate-900 font-bold py-3 px-8 rounded-xl hover:bg-slate-100 transition w-full sm:w-auto"
              >
                Submit Answers
              </button>
            </div>
          ) : (
            <div
              className={`mt-8 p-6 rounded-xl border ${
                calculateScore() >= quiz.passMarkPercentage
                  ? 'bg-green-900/30 border-green-500/50'
                  : 'bg-red-900/30 border-red-500/50'
              }`}
            >
              <h3
                className={`font-bold text-lg mb-2 ${
                  calculateScore() >= quiz.passMarkPercentage ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {calculateScore() >= quiz.passMarkPercentage ? 'Quiz Passed' : 'Quiz Not Passed'}
              </h3>
              <p className="mb-4 text-slate-300 tabular-nums">
                You scored {calculateScore()}% (Required: {quiz.passMarkPercentage}%)
              </p>

              {!user && calculateScore() >= quiz.passMarkPercentage && (
                <div className="bg-orange-900/30 border border-orange-500/50 p-4 rounded-xl mb-4">
                  <p className="text-orange-300 text-sm mb-2">
                    <AlertCircle className="w-4 h-4 inline mr-1" /> Progress is not saved while browsing
                    anonymously.
                  </p>
                  <Link
                    to="/login"
                    className="text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded-lg inline-block"
                  >
                    Log in to save progress
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {calculateScore() < quiz.passMarkPercentage && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowResults(false);
                      setQuizAnswers({});
                      setValidationError(null);
                    }}
                    className="bg-slate-800 border border-slate-600 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-slate-700 transition"
                  >
                    Retry Quiz
                  </button>
                )}
                {calculateScore() >= quiz.passMarkPercentage && nextModule && (
                  <Link
                    to={`/course/${course.id}/module/${nextModule.id}`}
                    className="bg-blue-600 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-blue-700 inline-flex items-center transition"
                  >
                    Next: {nextModule.title} <ChevronRight className="w-4 h-4 ml-1" />
                  </Link>
                )}
                {calculateScore() >= quiz.passMarkPercentage && !nextModule && (
                  <Link
                    to={`/course/${course.id}`}
                    className="bg-blue-600 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-blue-700 inline-flex items-center transition"
                  >
                    Return to Course <ChevronRight className="w-4 h-4 ml-1" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
