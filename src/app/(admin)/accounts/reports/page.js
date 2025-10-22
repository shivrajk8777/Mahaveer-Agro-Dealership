"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AccountsReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
      if (!token) {
        router.replace("/login");
        return;
      }

      const params = new URLSearchParams();
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);

      const res = await fetch(`/api/transactions/stats?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
      } else {
        console.error("Failed to fetch statistics:", data.message);
      }
    } catch (err) {
      console.error("Error fetching statistics:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const handleDateChange = (key, value) => {
    setDateRange(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">Loading reports...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  const { summary, categoryBreakdown, paymentMethodBreakdown, monthlyTrend } = stats;

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div className="flex items-center">
            <button
              onClick={() => router.back()}
              className="mr-4 text-gray-600 hover:text-gray-900"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Financial Reports</h1>
              <p className="text-gray-600 mt-1">Detailed analysis of your transactions</p>
            </div>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => handleDateChange('endDate', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <div className="text-green-600 text-sm font-medium mb-1">Total Income</div>
            <div className="text-2xl font-bold text-green-700">{formatCurrency(summary.totalIncome)}</div>
            <div className="text-xs text-green-600 mt-1">{summary.incomeCount} transactions</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="text-red-600 text-sm font-medium mb-1">Total Expense</div>
            <div className="text-2xl font-bold text-red-700">{formatCurrency(summary.totalExpense)}</div>
            <div className="text-xs text-red-600 mt-1">{summary.expenseCount} transactions</div>
          </div>
          <div className={`${summary.balance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'} border rounded-lg p-6`}>
            <div className={`${summary.balance >= 0 ? 'text-blue-600' : 'text-orange-600'} text-sm font-medium mb-1`}>Net Balance</div>
            <div className={`text-2xl font-bold ${summary.balance >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{formatCurrency(summary.balance)}</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
            <div className="text-purple-600 text-sm font-medium mb-1">Total Transactions</div>
            <div className="text-2xl font-bold text-purple-700">{summary.incomeCount + summary.expenseCount}</div>
          </div>
        </div>

        {/* Monthly Trend */}
        {monthlyTrend && monthlyTrend.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Monthly Trend (Last 6 Months)</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Month</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Income</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expense</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {monthlyTrend.map((item) => (
                    <tr key={item.month}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.month}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">{formatCurrency(item.income)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">{formatCurrency(item.expense)}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${item.net >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                        {formatCurrency(item.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Category Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Income Categories */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Income by Category</h2>
            {categoryBreakdown.income.length === 0 ? (
              <p className="text-gray-500">No income transactions</p>
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.income.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-green-50 rounded">
                    <div>
                      <div className="font-medium text-gray-800">{item.category}</div>
                      <div className="text-xs text-gray-600">{item.count} transactions</div>
                    </div>
                    <div className="text-green-700 font-bold">{formatCurrency(item.total)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expense Categories */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Expenses by Category</h2>
            {categoryBreakdown.expense.length === 0 ? (
              <p className="text-gray-500">No expense transactions</p>
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.expense.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-red-50 rounded">
                    <div>
                      <div className="font-medium text-gray-800">{item.category}</div>
                      <div className="text-xs text-gray-600">{item.count} transactions</div>
                    </div>
                    <div className="text-red-700 font-bold">{formatCurrency(item.total)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Payment Method Breakdown */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Payment Method Breakdown</h2>
          {paymentMethodBreakdown.length === 0 ? (
            <p className="text-gray-500">No transactions</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {paymentMethodBreakdown.map((item, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-gray-600 text-sm font-medium mb-1 capitalize">
                    {item.method.replace('_', ' ')}
                  </div>
                  <div className="text-xl font-bold text-gray-800">{formatCurrency(item.total)}</div>
                  <div className="text-xs text-gray-600 mt-1">{item.count} transactions</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


