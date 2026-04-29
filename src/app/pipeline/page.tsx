"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { STATUS_CONFIG, formatCurrency, LOST_REASONS } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { KanbanSquare, List, GripVertical, X } from "lucide-react";
import { LostReasonModal } from "@/components/modals/LostReasonModal";
import { ConvertedModal } from "@/components/modals/ConvertedModal";
import { Pagination } from "@/components/ui/Pagination";

const PIPELINE_STAGES = ["NEW", "CONTACTED", "FOLLOW_UP", "QUOTATION_SENT", "SITE_VISIT", "NEGOTIATION", "CONVERTED", "LOST"];

export default function PipelinePage() {
  const router = useRouter();
  const { isStaff } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ next_cursor: null, prev_cursor: null, has_more: false, total: 0, limit: 12 });
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [isFetchingPage, setIsFetchingPage] = useState(false);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [draggedLead, setDraggedLead] = useState<any>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [lostModalLeadId, setLostModalLeadId] = useState<string | null>(null);
  const [convertedModalLeadId, setConvertedModalLeadId] = useState<string | null>(null);

  const fetchLeads = async (cursor: string | null = null, newPage?: number) => {
    if (!cursor) setLoading(true);
    else setIsFetchingPage(true);

    if (newPage) setCurrentPage(newPage);
    else if (!cursor) setCurrentPage(1);

    try {
      const params: any = { limit: 12 };
      if (cursor) params.cursor = cursor;
      const res = await api.get("/leads", { params });
      setLeads(res.data.data);
      setMeta(res.data.meta);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
      setIsFetchingPage(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const getLeadsByStatus = (status: string) =>
    leads.filter((l: any) => l.status === status);

  const handleDragStart = (e: React.DragEvent, lead: any) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    setDragOverStage(stage);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverStage(null);
    if (!draggedLead || draggedLead.status === newStatus) return;

    // Check if salesperson is trying to move a locked lead
    if (!isStaff && (draggedLead.status === "CONVERTED" || draggedLead.status === "LOST")) {
        setDraggedLead(null);
        return;
    }

    if (newStatus === "LOST") {
      setLostModalLeadId(draggedLead.id);
      return;
    }

    if (newStatus === "CONVERTED") {
      setConvertedModalLeadId(draggedLead.id);
      return;
    }

    try {
      await api.put(`/leads/${draggedLead.id}`, { status: newStatus });
      setLeads((prev) =>
        prev.map((l: any) => (l.id === draggedLead.id ? { ...l, status: newStatus } : l))
      );
    } catch (error) {
      console.error("Error updating status:", error);
    }
    setDraggedLead(null);
  };

  const handleLostSuccess = (leadId: string, reason: string) => {
    setLeads((prev) =>
      prev.map((l: any) =>
        l.id === leadId
          ? { ...l, status: "LOST", lostReason: reason }
          : l
      )
    );
    setDraggedLead(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Pipeline</h1>
            <p className="text-sm text-[#676879] mt-0.5">{leads.length} leads in pipeline</p>
          </div>
          <div className="flex items-center bg-white rounded-lg border border-[#e6e9ef] p-1">
            <button
              onClick={() => setViewMode("kanban")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === "kanban" ? "bg-[#6161ff] text-white" : "text-[#676879] hover:bg-[#f6f7fb]"
              }`}
            >
              <KanbanSquare className="h-4 w-4" /> Kanban
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === "table" ? "bg-[#6161ff] text-white" : "text-[#676879] hover:bg-[#f6f7fb]"
              }`}
            >
              <List className="h-4 w-4" /> Table
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex gap-3 overflow-x-auto pb-4">
            {PIPELINE_STAGES.map((stage) => (
              <div key={stage} className="flex-1 min-w-[180px] rounded-xl bg-white p-4 animate-pulse">
                <div className="h-4 w-24 bg-gray-100 rounded mb-4" />
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-24 bg-gray-50 rounded-lg mb-3" />
                ))}
              </div>
            ))}
          </div>
        ) : viewMode === "kanban" ? (
          /* Kanban View */
          <div className={`flex gap-3 overflow-x-auto pb-4 ${isFetchingPage ? "opacity-50 pointer-events-none transition-opacity" : "transition-opacity"}`} style={{ minHeight: "calc(100vh - 12rem)" }}>
            {PIPELINE_STAGES.map((stage) => {
              const stageLeads = getLeadsByStatus(stage);
              const config = STATUS_CONFIG[stage];

              return (
                <div
                  key={stage}
                  className={`flex-1 min-w-[160px] flex flex-col rounded-xl transition-colors ${
                    dragOverStage === stage ? "ring-2 ring-[#6161ff] bg-[#e8e8ff]/30" : ""
                  }`}
                  style={{ background: "linear-gradient(180deg, #f6f7fb 0%, #fff 100%)" }}
                  onDragOver={(e) => handleDragOver(e, stage)}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => handleDrop(e, stage)}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between px-3 py-3 sticky top-0">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: config.color }} />
                      <span className="text-sm font-semibold text-[#323338]">{config.label}</span>
                    </div>
                    <span
                      className="text-xs font-bold rounded-full px-2 py-0.5"
                      style={{ background: config.bg, color: config.color }}
                    >
                      {stageLeads.length}
                    </span>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 px-2 pb-2 space-y-2 overflow-y-auto">
                    {stageLeads.map((lead: any) => (
                      <div
                        key={lead.id}
                        draggable={!(!isStaff && (lead.status === "CONVERTED" || lead.status === "LOST"))}
                        onDragStart={(e) => handleDragStart(e, lead)}
                        onClick={() => router.push(`/leads/${lead.id}`)}
                        className={`rounded-lg bg-white p-3 shadow-sm border border-[#e6e9ef] transition-all group ${
                          !isStaff && (lead.status === "CONVERTED" || lead.status === "LOST")
                            ? "cursor-default opacity-90"
                            : "cursor-pointer hover:shadow-md hover:border-[#6161ff]/30"
                        }`}
                      >
                        {lead.assignedTo && (
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-[10px] font-bold text-[#6161ff] uppercase tracking-wider">
                              {lead.assignedTo.firstName} {lead.assignedTo.lastName}
                            </span>
                          </div>
                        )}
                        <div className="flex items-start justify-between mb-2">
                          <p className="text-sm font-medium text-[#323338] leading-tight">
                            {lead.customerName}
                          </p>
                          {(!isStaff && (lead.status === "CONVERTED" || lead.status === "LOST")) ? (
                            <div className="h-4 w-4 text-[#e6e9ef] shrink-0" />
                          ) : (
                            <GripVertical className="h-4 w-4 text-[#e6e9ef] group-hover:text-[#a1a1b5] shrink-0 cursor-grab" />
                          )}
                        </div>
                        {lead.projectType && (
                          <p className="text-xs text-[#676879] mb-1.5">{lead.projectType}</p>
                        )}
                        <div className="flex items-center justify-between">
                          {lead.budget && (
                            <span className="text-xs font-semibold text-[#323338]">
                              {formatCurrency(lead.budget)}
                            </span>
                          )}
                          {lead.assignedTo && (
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-[9px] font-bold">
                              {lead.assignedTo.firstName?.charAt(0)}
                            </div>
                          )}
                        </div>
                        {lead.lostReason && (
                          <div className="mt-2 flex flex-col gap-1 items-start">
                            <span className="text-[10px] font-medium text-[#df2f4a] bg-[#fde8ec] rounded-full px-2 py-0.5">
                              {LOST_REASONS[lead.lostReason]}
                            </span>
                            {lead.lostNote && (
                              <p className="text-[10px] text-[#676879] italic line-clamp-2 w-full leading-snug">
                                &quot;{lead.lostNote}&quot;
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {stageLeads.length === 0 && (
                      <div className="text-center py-8 text-[#a1a1b5] text-xs">
                        No leads
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="rounded-xl bg-white border border-[#e6e9ef] overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e6e9ef] bg-[#f6f7fb]">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879]">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879]">Project</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879]">Budget</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879]">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-[#676879]">Assigned</th>
                </tr>
              </thead>
              <tbody className={isFetchingPage ? "opacity-50 pointer-events-none transition-opacity" : "transition-opacity"}>
                {leads.map((lead: any) => (
                  <tr
                    key={lead.id}
                    className="border-b border-[#f6f7fb] table-row-hover cursor-pointer"
                    onClick={() => router.push(`/leads/${lead.id}`)}
                  >
                    <td className="px-4 py-3 text-sm font-medium text-[#323338]">{lead.customerName}</td>
                    <td className="px-4 py-3 text-sm text-[#676879]">{lead.projectType || "-"}</td>
                    <td className="px-4 py-3 text-sm font-medium">{formatCurrency(lead.budget)}</td>
                    <td className="px-4 py-3">
                      <span
                        className="text-xs font-semibold rounded-full px-2.5 py-1"
                        style={{ background: STATUS_CONFIG[lead.status]?.bg, color: STATUS_CONFIG[lead.status]?.color }}
                      >
                        {STATUS_CONFIG[lead.status]?.label}
                      </span>
                      {lead.lostReason && (
                        <div className="mt-1.5 flex flex-col gap-0.5">
                          <span className="text-[10px] font-medium text-[#df2f4a] leading-tight">
                            {LOST_REASONS[lead.lostReason]}
                          </span>
                          {lead.lostNote && (
                            <span className="text-[10px] text-[#676879] italic max-w-[180px] truncate">
                              &quot;{lead.lostNote}&quot;
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#676879]">
                      {lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="bg-white rounded-xl border border-[#e6e9ef] overflow-hidden mt-4">
          <Pagination 
            onNext={() => { if (meta.next_cursor) fetchLeads(meta.next_cursor, currentPage + 1); }}
            onPrev={() => { if (meta.prev_cursor) fetchLeads(meta.prev_cursor, currentPage - 1); }}
            hasNext={!!meta.next_cursor}
            hasPrev={!!meta.prev_cursor}
            currentPage={currentPage}
            totalResults={meta.total}
            pageSize={meta.limit}
          />
        </div>
      </div>

      <LostReasonModal
        leadId={lostModalLeadId || ""}
        isOpen={!!lostModalLeadId}
        onClose={() => {
          setLostModalLeadId(null);
          setDraggedLead(null);
        }}
        onSuccess={(id) => {
          fetchLeads();
        }}
      />

      <ConvertedModal
        leadId={convertedModalLeadId || ""}
        isOpen={!!convertedModalLeadId}
        onClose={() => {
          setConvertedModalLeadId(null);
          setDraggedLead(null);
        }}
        onSuccess={(id) => {
          fetchLeads();
        }}
      />
    </DashboardLayout>
  );
}
