import { AlertTriangle, Check, Flag } from "lucide-react";
import { type Transaction } from "@/lib/transactions";
import { cn } from "@/lib/utils";

interface TransactionFeedProps {
  transactions: Transaction[];
  onFlag: (id: string) => void;
}

function getProbColor(prob: number) {
  if (prob > 0.7) return "fraud-high";
  if (prob > 0.4) return "fraud-medium";
  return "fraud-low";
}

function getProbBg(prob: number) {
  if (prob > 0.7) return "bg-fraud-high/10";
  if (prob > 0.4) return "bg-fraud-medium/10";
  return "bg-fraud-low/10";
}

export function TransactionFeed({ transactions, onFlag }: TransactionFeedProps) {
  return (
    <div className="bg-card rounded-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="p-4 border-b flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-fraud-high animate-pulse-dot" />
        <h3 className="font-semibold text-sm">Live Transaction Feed</h3>
      </div>
      <div className="divide-y max-h-[480px] overflow-y-auto">
        {transactions.slice(0, 20).map((transaction) => (
          <div key={transaction.id} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors duration-150 group">
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", getProbBg(transaction.fraudProbability))}>
              {transaction.fraudProbability > 0.5 ? (
                <AlertTriangle className={cn("w-4 h-4", getProbColor(transaction.fraudProbability))} />
              ) : (
                <Check className="w-4 h-4 fraud-low" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">{transaction.id}</span>
                {(transaction.isFlagged || transaction.isManuallyFlagged) && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-fraud-high/10 fraud-high">
                    Flagged
                  </span>
                )}
              </div>
              <p className="text-sm truncate">
                <span className="font-medium">{transaction.senderUpi}</span>
                <span className="text-muted-foreground mx-1">to</span>
                <span>{transaction.receiverUpi}</span>
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {transaction.merchant} in {transaction.city}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-semibold text-sm tabular-nums">
                INR {transaction.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
              <p className={cn("text-xs font-mono font-medium tabular-nums", getProbColor(transaction.fraudProbability))}>
                {(transaction.fraudProbability * 100).toFixed(1)}%
              </p>
            </div>
            <button
              onClick={() => onFlag(transaction.id)}
              className={cn(
                "p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-all duration-150 active:scale-95",
                transaction.isManuallyFlagged ? "bg-fraud-high/10 fraud-high" : "hover:bg-muted text-muted-foreground",
              )}
              title={transaction.isManuallyFlagged ? "Unflag" : "Flag as fraud"}
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
