import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyIncomingTransactions,
  getNextStreamBatch,
  loadTransactionsFromCsv,
  prepareStreamDataset,
  type Transaction,
} from "@/lib/transactions";

const INITIAL_BATCH_SIZE = 24;
const STREAM_INTERVAL_MS = 2500;

interface UseTransactionStreamResult {
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  datasetSize: number;
  handleFlag: (id: string) => void;
}

export function useTransactionStream(): UseTransactionStreamResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dataset, setDataset] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pointerRef = useRef(0);

  useEffect(() => {
    const abortController = new AbortController();

    loadTransactionsFromCsv({ signal: abortController.signal })
      .then((loadedTransactions) => {
        const preparedDataset = prepareStreamDataset(loadedTransactions);
        setDataset(preparedDataset);

        const initialBatch = getNextStreamBatch(preparedDataset, 0, INITIAL_BATCH_SIZE);
        pointerRef.current = initialBatch.nextPointer;
        setTransactions(applyIncomingTransactions([], initialBatch.batch));
        setLoading(false);
      })
      .catch((loadError) => {
        if (abortController.signal.aborted) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : "Unable to load transactions.csv");
        setLoading(false);
      });

    return () => {
      abortController.abort();
    };
  }, []);

  useEffect(() => {
    if (dataset.length === 0) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      const batchSize = (pointerRef.current % 3) + 1;
      const nextBatch = getNextStreamBatch(dataset, pointerRef.current, batchSize);
      pointerRef.current = nextBatch.nextPointer;

      setTransactions((current) =>
        nextBatch.looped ? applyIncomingTransactions([], nextBatch.batch) : applyIncomingTransactions(current, nextBatch.batch),
      );
    }, STREAM_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [dataset]);

  const handleFlag = useCallback((id: string) => {
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.id === id
          ? {
              ...transaction,
              isManuallyFlagged: !transaction.isManuallyFlagged,
              isFlagged: true,
            }
          : transaction,
      ),
    );
  }, []);

  return useMemo(
    () => ({
      transactions,
      loading,
      error,
      datasetSize: dataset.length,
      handleFlag,
    }),
    [dataset.length, error, handleFlag, loading, transactions],
  );
}
