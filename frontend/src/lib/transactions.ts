import Papa from "papaparse";

export interface Transaction {
  id: string;
  timestamp: Date;
  senderUpi: string;
  receiverUpi: string;
  account: string;
  user: string;
  amount: number;
  city: string;
  merchant: string;
  deviceId: string;
  fraudProbability: number;
  fraudType: string | null;
  fraudFlag: boolean;
  isFlagged: boolean;
  isManuallyFlagged: boolean;
}

interface RawCsvRow {
  [key: string]: string | undefined;
}

interface CsvLoadOptions {
  signal?: AbortSignal;
}

const BASE_TIMESTAMP_MS = Date.UTC(2024, 0, 1, 0, 0, 0);
const BANK_HANDLES = ["oksbi", "okhdfcbank", "okicici", "okaxis", "ibl", "ybl"];
const MERCHANTS = [
  "FreshMart",
  "FuelStation",
  "MediCare",
  "MetroPass",
  "QuickServe",
  "SmartBazaar",
  "UtilityDesk",
  "TravelHub",
];
const CITIES = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Jaipur", "Ahmedabad"];
const FRAUD_TYPES = ["Velocity Abuse", "High Amount Anomaly", "Account Takeover", "Mule Account", "Device Risk"];

function normalizeColumnName(key: string): string {
  return key.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function normalizeRow(row: RawCsvRow): Record<string, string> {
  return Object.entries(row).reduce<Record<string, string>>((accumulator, [key, value]) => {
    accumulator[normalizeColumnName(key)] = String(value ?? "").trim();
    return accumulator;
  }, {});
}

function getFirstValue(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value) {
      return value;
    }
  }

  return "";
}

function parseNumeric(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function hashString(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return hash;
}

function pickFromSeed(values: string[], seed: number): string {
  return values[seed % values.length];
}

function toUpiId(seed: number, label: string): string {
  const suffix = pickFromSeed(BANK_HANDLES, seed);
  return `${label.toLowerCase()}${(seed % 9000) + 1000}@${suffix}`;
}

function inferTimestamp(row: Record<string, string>, index: number): Date {
  const rawTimestamp = getFirstValue(row, ["timestamp", "trans_date_trans_time", "date", "datetime"]);

  if (rawTimestamp) {
    const parsed = new Date(rawTimestamp);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const rawSeconds = getFirstValue(row, ["time", "step"]);
  const seconds = parseNumeric(rawSeconds);
  return new Date(BASE_TIMESTAMP_MS + (Number.isFinite(seconds) ? seconds : index) * 1000);
}

function inferFraudFlag(row: Record<string, string>): boolean {
  const rawValue = getFirstValue(row, ["fraud_flag", "class", "is_fraud", "fraud", "label"]);
  const normalized = rawValue.toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "fraud";
}

function inferFraudProbability(amount: number, fraudFlag: boolean, seed: number): number {
  if (fraudFlag) {
    return 0.7 + ((seed % 30) / 100);
  }

  const amountFactor = Math.min(amount / 5000, 0.18);
  return Math.max(0.02, Math.min(0.42, 0.04 + amountFactor + ((seed % 8) / 100)));
}

function inferFraudType(fraudFlag: boolean, amount: number, seed: number): string | null {
  if (!fraudFlag) {
    return null;
  }

  if (amount > 2000) {
    return "High Amount Anomaly";
  }

  return pickFromSeed(FRAUD_TYPES, seed);
}

function mapCsvRowToTransaction(row: Record<string, string>, index: number): Transaction | null {
  const amount = parseNumeric(getFirstValue(row, ["amount", "amt", "transaction_amount"]));
  const timestamp = inferTimestamp(row, index);
  const fraudFlag = inferFraudFlag(row);

  if (!Number.isFinite(amount) || Number.isNaN(timestamp.getTime())) {
    return null;
  }

  const fingerprint = `${getFirstValue(row, ["time", "step"])}-${amount}-${getFirstValue(row, ["class", "fraud_flag", "is_fraud"])}-${index}`;
  const seed = hashString(fingerprint);
  const senderLabel = `user${(seed % 500) + 1}`;
  const receiverLabel = `merchant${(Math.floor(seed / 7) % 500) + 1}`;
  const senderUpi = toUpiId(seed, senderLabel);
  const receiverUpi = toUpiId(seed >>> 3, receiverLabel);

  return {
    id: getFirstValue(row, ["id", "transaction_id"]) || `TXN-${index + 1}`,
    timestamp,
    senderUpi,
    receiverUpi,
    account: senderUpi,
    user: senderLabel,
    amount,
    city: pickFromSeed(CITIES, seed >>> 2),
    merchant: pickFromSeed(MERCHANTS, seed >>> 4),
    deviceId: `DEV-${((seed >>> 5) % 900000 + 100000).toString(36).toUpperCase()}`,
    fraudProbability: inferFraudProbability(amount, fraudFlag, seed),
    fraudType: inferFraudType(fraudFlag, amount, seed),
    fraudFlag,
    isFlagged: fraudFlag,
    isManuallyFlagged: false,
  };
}

export async function loadTransactionsFromCsv(options: CsvLoadOptions = {}): Promise<Transaction[]> {
  const response = await fetch("/data/transactions.csv", { signal: options.signal });
  if (!response.ok) {
    throw new Error(`Failed to load CSV: ${response.status}`);
  }

  const csvText = await response.text();

  return new Promise<Transaction[]>((resolve, reject) => {
    Papa.parse<RawCsvRow>(csvText, {
      header: true,
      skipEmptyLines: true,
      worker: true,
      complete: ({ data }) => {
        const transactions = data
          .map(normalizeRow)
          .map((row, index) => mapCsvRowToTransaction(row, index))
          .filter((transaction): transaction is Transaction => transaction !== null);

        resolve(transactions);
      },
      error: (error) => {
        reject(error);
      },
    });
  });
}

export function prepareStreamDataset(source: Transaction[]): Transaction[] {
  const flagged = source.filter((transaction) => transaction.fraudFlag);
  const normal = source.filter((transaction) => !transaction.fraudFlag);

  if (flagged.length === 0 || normal.length === 0) {
    return source;
  }

  const prepared: Transaction[] = [];
  let flaggedIndex = 0;
  let normalIndex = 0;

  while (normalIndex < normal.length || flaggedIndex < flagged.length) {
    for (let count = 0; count < 6 && normalIndex < normal.length; count += 1) {
      prepared.push(normal[normalIndex]);
      normalIndex += 1;
    }

    if (flaggedIndex < flagged.length) {
      prepared.push(flagged[flaggedIndex]);
      flaggedIndex += 1;
    }
  }

  return prepared;
}

export function getNextStreamBatch(
  source: Transaction[],
  pointer: number,
  size: number,
): { batch: Transaction[]; nextPointer: number; looped: boolean } {
  if (source.length === 0) {
    return { batch: [], nextPointer: 0, looped: false };
  }

  const batch: Transaction[] = [];
  let nextPointer = pointer;
  let looped = false;

  for (let index = 0; index < size; index += 1) {
    batch.push({
      ...source[nextPointer],
      isManuallyFlagged: false,
    });

    nextPointer += 1;
    if (nextPointer >= source.length) {
      nextPointer = 0;
      looped = true;
    }
  }

  return { batch, nextPointer, looped };
}

export function applyIncomingTransactions(current: Transaction[], incoming: Transaction[], maxSize = 100): Transaction[] {
  return [...incoming].reverse().concat(current).slice(0, maxSize);
}

export function getTrendData(transactions: Transaction[]) {
  if (transactions.length === 0) {
    return [];
  }

  const latestTimestamp = Math.max(...transactions.map((transaction) => transaction.timestamp.getTime()));
  const latestHour = new Date(latestTimestamp);
  latestHour.setMinutes(0, 0, 0);

  const buckets = Array.from({ length: 24 }, (_, offset) => {
    const bucketDate = new Date(latestHour);
    bucketDate.setHours(latestHour.getHours() - (23 - offset));

    return {
      key: bucketDate.getTime(),
      hour: bucketDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      total: 0,
      flagged: 0,
      rate: 0,
    };
  });

  const bucketLookup = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  transactions.forEach((transaction) => {
    const bucketDate = new Date(transaction.timestamp);
    bucketDate.setMinutes(0, 0, 0);
    const bucket = bucketLookup.get(bucketDate.getTime());

    if (!bucket) {
      return;
    }

    bucket.total += 1;
    if (transaction.isFlagged || transaction.isManuallyFlagged) {
      bucket.flagged += 1;
    }
  });

  return buckets.map((bucket) => ({
    hour: bucket.hour,
    total: bucket.total,
    flagged: bucket.flagged,
    rate: bucket.total > 0 ? Number(((bucket.flagged / bucket.total) * 100).toFixed(1)) : 0,
  }));
}

export function getTopFlaggedAccounts(transactions: Transaction[]) {
  const counts = new Map<string, number>();

  transactions.forEach((transaction) => {
    if (!(transaction.isFlagged || transaction.isManuallyFlagged)) {
      return;
    }

    counts.set(transaction.account, (counts.get(transaction.account) ?? 0) + 1);
  });

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 6)
    .map(([account, count]) => ({ account, count }));
}

export function getFraudTypeDistribution(transactions: Transaction[]) {
  const counts = new Map<string, number>();

  transactions.forEach((transaction) => {
    if (!transaction.fraudType) {
      return;
    }

    counts.set(transaction.fraudType, (counts.get(transaction.fraudType) ?? 0) + 1);
  });

  return [...counts.entries()].map(([type, value]) => ({ type, value }));
}

function escapeCsvValue(value: string | number | boolean): string {
  const normalized = String(value);
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, "\"\"")}"`;
  }
  return normalized;
}

export function exportTransactionsToCsv(transactions: Transaction[]) {
  const headers = ["id", "amount", "timestamp", "account", "user", "fraud_flag", "fraud_probability"];
  const rows = transactions.map((transaction) => [
    transaction.id,
    transaction.amount.toFixed(2),
    transaction.timestamp.toISOString(),
    transaction.account,
    transaction.user,
    transaction.isFlagged || transaction.isManuallyFlagged,
    transaction.fraudProbability.toFixed(3),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map((value) => escapeCsvValue(value)).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `upi-fraud-detections-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
