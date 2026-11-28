import React from 'react';
import { useApp } from '../context/AppContext';
import { Navigate } from 'react-router-dom';
import { Users, BookOpen, Award, CheckCircle } from 'lucide-react';

export function AdminDashboard() {
  const { user, isAdmin, courses, users, enrollments, payments, certificates } = useApp();

  if (!user || !isAdmin) return <Navigate to="/dashboard" replace />;

  const uniqueUsersEnrolled = new Set(enrollments.map((e) => e.userId)).size;
  const usdRevenue = payments
    .filter((p) => p.currency === 'USD')
    .reduce((sum, p) => sum + p.amount, 0);
  const ugxRevenue = payments
    .filter((p) => p.currency === 'UGX')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-600 mt-1">
            Live student enrollments, verified payments, and issued certificates.
          </p>
        </div>
        <div className="text-sm font-semibold text-green-700 bg-green-50 border border-green-200 px-4 py-2 rounded-xl tabular-nums">
          Verified Revenue: ${usdRevenue.toFixed(2)} USD
          {ugxRevenue > 0 ? ` · UGX ${ugxRevenue.toLocaleString()}` : ''}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center space-x-4">
          <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Active Students</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">{uniqueUsersEnrolled}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center space-x-4">
          <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Enrollments</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">{enrollments.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center space-x-4">
          <div className="p-3.5 bg-green-50 text-green-600 rounded-xl">
            <CheckCircle className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Completions</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">
              {enrollments.filter((e) => e.isCompleted).length}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center space-x-4">
          <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Certificates</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">{certificates.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-900">Student Enrollments & Payments</h2>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {users.length} Registered Accounts
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Student</th>
                <th className="py-3.5 px-6">Course</th>
                <th className="py-3.5 px-6">Progress</th>
                <th className="py-3.5 px-6">Payment</th>
                <th className="py-3.5 px-6">Certificate</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {enrollments
                .slice()
                .sort((a, b) => b.enrolledAt - a.enrolledAt)
                .map((e, idx) => {
                  const student = users.find((u) => u.id === e.userId);
                  const c = courses.find((cr) => cr.id === e.courseId);
                  const cert = certificates.find(
                    (item) => item.userId === e.userId && item.courseId === e.courseId
                  );
                  const payment = payments.find(
                    (p) => p.userId === e.userId && p.courseId === e.courseId
                  );

                  return (
                    <tr key={e.id || idx} className="hover:bg-slate-50">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-slate-900">
                          {student?.name || 'Student'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {student?.email || e.userId}
                        </div>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-900">
                        {c?.title || e.courseId}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-slate-200 rounded-full h-1.5">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full"
                              style={{ width: `${e.progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-600 tabular-nums">{e.progress}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-xs">
                        {payment ? (
                          <div>
                            <span className="font-semibold text-green-700 capitalize">
                              {payment.provider}
                            </span>
                            <div className="text-slate-500 font-mono tabular-nums">
                              {payment.currency} {payment.amount.toLocaleString()}
                            </div>
                          </div>
                        ) : e.isPaidForCertificate ? (
                          <span className="font-semibold text-green-700">Verified</span>
                        ) : (
                          <span className="text-slate-400">Unpaid</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6">
                        {cert ? (
                          <span className="text-amber-700 font-semibold text-xs inline-flex items-center gap-1">
                            <Award className="w-3.5 h-3.5" /> {cert.id}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">Not issued</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              {enrollments.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No enrollments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
