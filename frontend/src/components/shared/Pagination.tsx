import { Button } from "@/components/ui/button";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  pageSize: number;
  recordLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, totalRecords, pageSize, recordLabel = "records", onPageChange }: PaginationProps) {
  if (totalRecords === 0) return null;
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalRecords);
  return <nav aria-label={`${recordLabel} pagination`} className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Showing {start}–{end} of {totalRecords} {recordLabel}</p><div className="flex items-center gap-3"><span className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</span><Button variant="outline" size="sm" disabled={currentPage<=1} onClick={()=>onPageChange(currentPage-1)}>Previous</Button><Button variant="outline" size="sm" disabled={currentPage>=totalPages} onClick={()=>onPageChange(currentPage+1)}>Next</Button></div></nav>;
}
