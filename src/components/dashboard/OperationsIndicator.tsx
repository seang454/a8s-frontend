"use client";

import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { LoaderCircle, CheckCircle2, AlertCircle, X, ChevronRight } from "lucide-react";
import { removeOperation, clearCompletedOperations } from "@/store/slices/operations-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function OperationsIndicator() {
  const operations = useAppSelector((state) => state.operations.activeOperations);
  const dispatch = useAppDispatch();
  
  const opList = Object.values(operations).sort((a, b) => b.startTime - a.startTime);
  
  if (opList.length === 0) return null;

  const activeCount = opList.filter(op => op.status === "RUNNING" || op.status === "PENDING").length;

  return (
    <div 
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-80 max-w-[calc(100vw-48px)]"
    >
      {activeCount > 0 && (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-primary text-primary-foreground shadow-2xl animate-in slide-in-from-right fade-in">
          <LoaderCircle className="w-5 h-5 animate-spin" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate">{activeCount} background task{activeCount > 1 ? 's' : ''} running</p>
          </div>
        </div>
      )}

      <div className="grid gap-2 max-h-[400px] overflow-y-auto p-1">
        {opList.map((op) => (
          <div 
            key={op.id}
            className="group relative flex items-center gap-3 p-3 rounded-xl border border-(--dashboard-border) bg-panel shadow-lg animate-in slide-in-from-right fade-in"
          >
            <div className="flex-shrink-0">
              {op.status === "RUNNING" && <LoaderCircle className="w-5 h-5 text-primary animate-spin" />}
              {op.status === "COMPLETED" && <CheckCircle2 className="w-5 h-5 text-green-500" />}
              {op.status === "FAILED" && <AlertCircle className="w-5 h-5 text-red-500" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-foreground truncate uppercase tracking-wider">{op.type}</p>
                <button 
                  onClick={() => dispatch(removeOperation(op.id))}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded"
                >
                  <X className="w-3 h-3 text-muted-foreground" />
                </button>
              </div>
              <p className="text-sm text-foreground font-medium truncate">{op.projectName}</p>
              {op.message && <p className="text-xs text-muted-foreground truncate mt-0.5">{op.message}</p>}
            </div>
          </div>
        ))}
      </div>

      {opList.some(op => op.status === "COMPLETED" || op.status === "FAILED") && (
        <button 
          onClick={() => dispatch(clearCompletedOperations())}
          className="self-end text-xs font-bold text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
        >
          Clear completed
        </button>
      )}
    </div>
  );
}
