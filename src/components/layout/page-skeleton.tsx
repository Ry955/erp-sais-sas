export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="animate-pulse">
      {/* Header */}
      <div className="h-14 bg-white border-b border-gray-200 px-6 flex items-center">
        <div className="h-5 w-48 bg-gray-200 rounded" />
      </div>
      {/* Content */}
      <div className="p-6 flex flex-col gap-4">
        {/* Action bar */}
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 bg-gray-200 rounded" />
          <div className="h-9 w-36 bg-gray-200 rounded-lg" />
        </div>
        {/* Table card */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="h-9 w-64 bg-gray-100 rounded-lg" />
          </div>
          <div className="divide-y divide-gray-100">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="px-4 py-3 flex items-center gap-4">
                <div className="h-4 w-24 bg-gray-100 rounded" />
                <div className="h-4 flex-1 bg-gray-100 rounded" />
                <div className="h-4 w-20 bg-gray-100 rounded" />
                <div className="h-4 w-16 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
