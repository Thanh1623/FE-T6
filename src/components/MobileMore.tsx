"use client";

import { useState, type ReactNode } from "react";

// Điện thoại: gom phần ít dùng sau một nút bấm mới hiện (không mất chức năng). Màn hình lớn (≥ lg): hiện bình thường, không có nút.
// Nội dung vẫn được dựng sẵn, chỉ ẩn bằng CSS → bấm mở là có ngay, không tải thêm.
export default function MobileMore({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink-2 lg:hidden">
        <span className="truncate">{label}</span>
        <span aria-hidden className={`flex-none transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      <div className={`${open ? "max-lg:mt-2" : "max-lg:hidden"} space-y-3`}>{children}</div>
    </div>
  );
}
