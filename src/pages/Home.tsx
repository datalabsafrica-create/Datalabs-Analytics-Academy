import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ArrowRight, BookOpen, Presentation } from 'lucide-react';
import { Course } from '../types';

export function Home() {
  const { courses, user, enrollments } = useApp();

  const flagshipCourses = courses.filter((c) => c.id.startsWith('c_phase'));
  const pbiCourses = courses.filter((c) => c.id.startsWith('c_pbi_'));

  const renderCourseGrid = (list: Course[]) => (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
      {list.map((course) => {
        const isEnrolled = user && enrollments.some((e) => e.courseId === course.id && e.userId === user.id);
        return (
          <div
            key={course.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
          >
            <div className="p-6 flex-grow">
              <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-5">
                {course.id.startsWith('c_pbi_') ? (
                  <Presentation className="w-5 h-5" />
                ) : (
                  <BookOpen className="w-5 h-5" />
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2 leading-snug">{course.title}</h3>
              <p className="text-slate-600 text-sm line-clamp-3 leading-relaxed">{course.description}</p>
            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 mt-auto flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {course.modules.length} Modules
              </span>
              <Link
                to={`/course/${course.id}`}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>{isEnrolled ? 'Continue' : user ? 'View Course' : 'Explore'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div>
      <section className="bg-slate-900 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm font-medium text-blue-300 mb-4">
            Data-to-Dollars Accelerator · 24-Week Consulting Track
          </p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 text-balance">
            Master Excel, SQL, and Power BI for Real Business Impact
          </h1>
          <p className="text-lg text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            Bridge the gap between technical mastery and high-ticket consulting revenue. Learn how to
            clean messy data, build SQL pipelines, design executive Power BI hubs, and pitch retainers.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {!user ? (
              <Link
                to="/register"
                className="bg-blue-600 text-white font-semibold py-3.5 px-8 rounded-xl hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Start Learning for Free
              </Link>
            ) : (
              <Link
                to="/dashboard"
                className="bg-blue-600 text-white font-semibold py-3.5 px-8 rounded-xl hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Go to Dashboard
              </Link>
            )}
            <Link
              to="/curriculum"
              className="border border-slate-600 text-slate-100 font-semibold py-3.5 px-8 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              View 24-Week Roadmap
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16 space-y-16">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">24-Week Flagship Accelerator</h2>
              <p className="text-slate-600 text-sm mt-1">
                Four sequential phases taking you from spreadsheet foundations to paid consulting retainers.
              </p>
            </div>
            <Link to="/curriculum" className="text-sm font-semibold text-blue-600 hover:underline whitespace-nowrap">
              Full syllabus &rarr;
            </Link>
          </div>
          {renderCourseGrid(flagshipCourses)}
        </div>

        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Power BI Specialization Track</h2>
              <p className="text-slate-600 text-sm mt-1">
                Focused 8-week deep dive into Star Schema modeling, DAX Time Intelligence, RLS, and BI retainers.
              </p>
            </div>
            <Link
              to="/curriculum/power-bi"
              className="text-sm font-semibold text-blue-600 hover:underline whitespace-nowrap"
            >
              Power BI syllabus &rarr;
            </Link>
          </div>
          {renderCourseGrid(pbiCourses)}
        </div>
      </section>
    </div>
  );
}
