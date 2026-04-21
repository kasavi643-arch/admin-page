import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/domain";

const STEPS: { key: RequestStatus; label: string }[] = [
  { key: "pending_hod", label: "HOD" },
  { key: "pending_dean", label: "Dean" },
  { key: "pending_warden_gatepass", label: "Warden & GatePass" },
  { key: "pending_security", label: "Security" },
  { key: "approved", label: "Approved" },
  { key: "exited", label: "Exited" },
  { key: "arrived", label: "Arrived" },
  { key: "not_arrived", label: "Not Arrived" },
  { key: "rejected", label: "Rejected" },
];

export function StatusStepper({ status }: { status: RequestStatus }) {
  const currentIdx = STEPS.findIndex((s) => s.key === status);
  return (
    <div className="flex items-center gap-2 py-2 overflow-x-auto">
      {STEPS.map((step, idx) => {
        const isActive = idx === currentIdx;
        const isCompleted = idx < currentIdx;
        const isRejected = status === "rejected" && step.key === "rejected";
        return (
          <div key={step.key} className="flex items-center gap-2">
            <div
              className={cn(
                "rounded-full w-7 h-7 flex items-center justify-center border-2 text-xs font-bold",
                isRejected
                  ? "border-destructive bg-destructive/20 text-destructive"
                  : isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : isCompleted
                  ? "border-success bg-success/20 text-success"
                  : "border-muted bg-muted text-muted-foreground"
              )}
            >
              {idx + 1}
            </div>
            <span className={cn("text-xs", isActive && "font-semibold text-primary", isRejected && "text-destructive")}>{step.label}</span>
            {idx < STEPS.length - 1 && <div className="w-8 h-0.5 bg-border" />}
          </div>
        );
      })}
    </div>
  );
}
