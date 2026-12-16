export default function WorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6"
    >
      <span className="sr-only">Memuat data pembukuan dan evaluasi SQL SiagaKur...</span>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left 7-column skeleton: Pembukuan Cepat & Agent HITL */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-8">
            <div className="clearday-shimmer h-6 w-44 rounded-[6px]" />
            <div className="clearday-shimmer mt-2.5 h-4 w-3/4 rounded-[6px]" />

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <div className="clearday-shimmer h-12 flex-1 rounded-[14px]" />
              <div className="clearday-shimmer h-12 w-full rounded-full sm:w-44" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <div className="clearday-shimmer h-11 w-36 rounded-full" />
              <div className="clearday-shimmer h-11 w-48 rounded-full" />
              <div className="clearday-shimmer h-11 w-56 rounded-full" />
            </div>

            <div className="mt-8 space-y-3 border-t border-[#0B1220]/8 pt-6">
              <div className="clearday-shimmer h-11 w-full rounded-[10px]" />
              <div className="clearday-shimmer h-14 w-full rounded-[10px]" />
              <div className="clearday-shimmer h-14 w-full rounded-[10px]" />
              <div className="clearday-shimmer h-14 w-full rounded-[10px]" />
            </div>
          </div>

          <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <div className="space-y-2">
                <div className="clearday-shimmer h-6 w-64 rounded-[6px]" />
                <div className="clearday-shimmer h-4 w-80 max-w-full rounded-[6px]" />
              </div>
              <div className="clearday-shimmer h-12 w-48 rounded-full" />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="clearday-shimmer h-24 rounded-[14px]" />
              <div className="clearday-shimmer h-24 rounded-[14px]" />
              <div className="clearday-shimmer h-24 rounded-[14px]" />
            </div>
          </div>
        </div>

        {/* Right 5-column skeleton: Featured Score Card + Simulator + Dossier Tray */}
        <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <div className="space-y-6">
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div className="clearday-shimmer h-6 w-40 rounded-[6px]" />
                <div className="clearday-shimmer h-7 w-24 rounded-full" />
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div className="clearday-shimmer h-12 w-28 rounded-[10px]" />
                <div className="clearday-shimmer h-10 w-24 rounded-[10px]" />
              </div>
              <div className="clearday-shimmer mt-5 h-2 w-full rounded-full" />
              <div className="clearday-shimmer mt-6 h-12 w-full rounded-full" />
            </div>

            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-6">
              <div className="clearday-shimmer h-5 w-44 rounded-[6px]" />
              <div className="clearday-shimmer mt-5 h-3 w-full rounded-full" />
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="clearday-shimmer h-11 rounded-full" />
                <div className="clearday-shimmer h-11 rounded-full" />
                <div className="clearday-shimmer h-11 rounded-full" />
              </div>
            </div>
          </div>

          <div className="rounded-[28px] bg-[#EEF2F8] p-2">
            <div className="rounded-[20px] border border-[#0B1220]/8 bg-[#FFFFFF] p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <div className="clearday-shimmer h-6 w-44 rounded-[6px]" />
                <div className="clearday-shimmer h-6 w-20 rounded-full" />
              </div>
              <div className="clearday-shimmer mt-5 h-28 w-full rounded-[14px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
