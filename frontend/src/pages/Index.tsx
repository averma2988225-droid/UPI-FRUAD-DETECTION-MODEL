import { useCallback, useMemo } from "react";
import { Activity, AlertTriangle, BarChart3, TrendingUp } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { FraudTypePie } from "@/components/dashboard/FraudTypePie";
import { StatCard } from "@/components/dashboard/StatCard";
import { TopAccountsChart } from "@/components/dashboard/TopAccountsChart";
import { TransactionFeed } from "@/components/dashboard/TransactionFeed";
import { TrendChart } from "@/components/dashboard/TrendChart";
import { useTransactionStream } from "@/hooks/useTransactionStream";
import {
  exportTransactionsToCsv,
  getFraudTypeDistribution,
  getTopFlaggedAccounts,
  getTrendData,
} from "@/lib/transactions";

export default function Index() {
  const { transactions, loading, error, datasetSize, handleFlag } = useTransactionStream();

  const stats = useMemo(() => {
    const total = transactions.length;
    const flagged = transactions.filter((transaction) => transaction.isFlagged || transaction.isManuallyFlagged).length;
    const rate = total > 0 ? ((flagged / total) * 100).toFixed(1) : "0";
    const avgAmount =
      total > 0 ? Math.round(transactions.reduce((sum, transaction) => sum + transaction.amount, 0) / total) : 0;

    return { total, flagged, rate, avgAmount };
  }, [transactions]);

  const trendData = useMemo(() => getTrendData(transactions), [transactions]);
  const topAccounts = useMemo(() => getTopFlaggedAccounts(transactions), [transactions]);
  const fraudTypes = useMemo(() => getFraudTypeDistribution(transactions), [transactions]);

  const handleExport = useCallback(() => {
    exportTransactionsToCsv(transactions);
  }, [transactions]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <DashboardHeader onExport={handleExport} />

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            Unable to load the Kaggle CSV stream: {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 animate-fade-up">
          <StatCard
            title="Total Transactions"
            value={loading ? "Loading..." : stats.total.toLocaleString()}
            icon={Activity}
            subtitle={loading ? "Parsing Kaggle CSV" : `Streaming window from ${datasetSize.toLocaleString()} CSV rows`}
            className="stagger-1"
          />
          <StatCard
            title="Flagged Frauds"
            value={stats.flagged}
            icon={AlertTriangle}
            variant="danger"
            subtitle="CSV label + manual"
            className="stagger-2"
          />
          <StatCard
            title="Fraud Rate"
            value={`${stats.rate}%`}
            icon={TrendingUp}
            variant="warning"
            subtitle="Live visible window"
            className="stagger-3"
          />
          <StatCard
            title="Avg. Amount"
            value={`INR ${stats.avgAmount.toLocaleString("en-IN")}`}
            icon={BarChart3}
            subtitle="Per streamed transaction"
            className="stagger-4"
          />
        </div>

        <div className="grid lg:grid-cols-5 gap-4 mb-6 animate-fade-up stagger-2">
          <div className="lg:col-span-2">
            <TransactionFeed transactions={transactions} onFlag={handleFlag} />
          </div>
          <div className="lg:col-span-3 space-y-4">
            <TrendChart data={trendData} />
            <div className="grid md:grid-cols-2 gap-4">
              <TopAccountsChart data={topAccounts} />
              <FraudTypePie data={fraudTypes} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
