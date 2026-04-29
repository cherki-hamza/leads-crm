"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

interface PaginationProps {
  // Cursor Pagination Props
  onNext?: () => void;
  onPrev?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
  
  // Offset Pagination Props (Legacy)
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  
  // Common
  totalResults?: number;
  pageSize?: number;
}

export function Pagination(props: PaginationProps) {
  const isCursor = props.onNext !== undefined || props.onPrev !== undefined;
  const limit = props.pageSize || 12;
  const current = props.currentPage || 1;

  if (isCursor) {
    if (!props.hasNext && !props.hasPrev && !props.totalResults) return null;

    const start = props.totalResults === 0 ? 0 : ((current - 1) * limit) + 1;
    const end = props.totalResults ? Math.min(current * limit, props.totalResults) : (current * limit);

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-3 bg-white border-t border-[#e6e9ef]">
        <div className="text-[13px] font-medium text-[#676879]">
          {props.totalResults !== undefined ? `Total Records: ${props.totalResults.toLocaleString()}` : "Showing results"}
        </div>

        <div className="flex items-center gap-4 text-[#323338]">
          <div className="text-[13px] font-medium">
            {start} <span className="text-[#a1a1b5] font-normal mx-1">to</span> {end}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={props.onPrev}
              disabled={!props.hasPrev}
              className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              onClick={props.onNext}
              disabled={!props.hasNext}
              className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Legacy Offset Pagination
  const { currentPage = 1, totalPages = 1, onPageChange, totalResults } = props;

  if (totalPages <= 1) return null;

  const start = totalResults === 0 ? 0 : ((currentPage - 1) * limit) + 1;
  const end = totalResults ? Math.min(currentPage * limit, totalResults) : (currentPage * limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-3 bg-white border-t border-[#e6e9ef]">
      <div className="text-[13px] font-medium text-[#676879]">
        {totalResults !== undefined ? `Total Records: ${totalResults.toLocaleString()}` : "Showing results"}
      </div>

      <div className="flex items-center gap-4 text-[#323338]">
        <div className="text-[13px] font-medium">
          {start} <span className="text-[#a1a1b5] font-normal mx-1">to</span> {end}
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange?.(1)}
            disabled={currentPage === 1}
            className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>

          <button
            onClick={() => onPageChange?.(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            onClick={() => onPageChange?.(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all ml-2"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            onClick={() => onPageChange?.(totalPages)}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded text-[#676879] hover:bg-[#f6f7fb] hover:text-[#6161ff] disabled:opacity-30 disabled:hover:bg-transparent transition-all"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
