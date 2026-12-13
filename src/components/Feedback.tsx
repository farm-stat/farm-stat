export function ErrorNotice({
  title = "Không tải được dữ liệu",
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-rose-700">{message}</p>
      <p className="mt-2 text-xs text-rose-600">
        Kiểm tra kết nối tới API hoặc thử lại sau.
      </p>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}
