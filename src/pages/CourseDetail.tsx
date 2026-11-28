import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Award, CheckCircle, FileText } from 'lucide-react';

export function CourseDetail() {
  const { id } = useParams();
  const { courses, activeLearnerId, enrollments, enrollCourse } = useApp();

  const course = courses.find((c) => c.id === id);
  const enrollment = enrollments.find(
    (e) => e.courseId === id && e.userId === activeLearnerId
  );

  if (!course) return <div className="p-8 max-w-7xl mx-auto">Course not found.</div>;

  const handleEnroll = () => {
    enrollCourse(course.id);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 w-full">
      <Link
        to="/curriculum"
        className="text-sm text-blue-600 hover:underline inline-flex items-center mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Curriculum Roadmap
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-8 mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-3">{course.title}</h1>
        <p className="text-slate-600 text-base mb-8 max-w-2xl leading-relaxed">
          {course.description}
        </p>

        {!enrollment ? (
          <button
            type="button"
            onClick={handleEnroll}
            className="bg-blue-600 text-white font-semibold py-3 px-7 rounded-xl hover:bg-blue-700 transition text-sm"
          >
            Enroll in Course (Free)
          </button>
        ) : (
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
              <h3 className="font-semibold text-blue-900">Your Progress</h3>
              <span className="font-bold text-blue-900 tabular-nums">{enrollment.progress}%</span>
            </div>
            <div className="w-full bg-white rounded-full h-2.5 border border-blue-100">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all"
                style={{ width: `${enrollment.progress}%` }}
              />
            </div>
            {enrollment.progress === 100 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-green-700 font-semibold">
                  Course completed! You can claim your certificate.
                </p>
                <Link
                  to={`/certificate/${course.id}`}
                  className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                >
                  <Award className="w-4 h-4" />
                  Claim Certificate
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mb-6">Course Modules</h2>
      <div className="space-y-4">
        {course.modules.map((module, idx) => {
          const isCompleted = enrollment?.completedModules.includes(module.id);

          return (
            <div
              key={module.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between gap-4"
            >
              <div className="flex items-center space-x-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    isCompleted ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isCompleted ? <CheckCircle className="w-5 h-5" /> : idx + 1}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{module.title}</h3>
                  <div className="text-xs text-slate-500 flex items-center mt-1">
                    <FileText className="w-3 h-3 mr-1" /> Lesson &amp; Knowledge Check
                  </div>
                </div>
              </div>

              <Link
                to={`/course/${course.id}/module/${module.id}`}
                className="bg-white border border-slate-300 text-slate-800 font-semibold px-5 py-2 rounded-xl hover:bg-slate-50 text-sm transition shrink-0"
              >
                {isCompleted ? 'Review' : 'Start'}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
