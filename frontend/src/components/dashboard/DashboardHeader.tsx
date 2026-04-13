import { Download, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  onExport: () => void;
}

export function DashboardHeader({ onExport }: DashboardHeaderProps) {
  return (
    <header className="flex items-center justify-between py-5">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary">
          <Shield className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">UPI Fraud Detection</h1>
          <p className="text-xs text-muted-foreground">Real-time ML-powered transaction monitoring</p>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onExport} className="gap-1.5">
        <Download className="w-3.5 h-3.5" />
        Export CSV
      </Button>
    </header>
  );
}
