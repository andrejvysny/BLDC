import type { GuideSnapshot } from "@/types/guide-types";

interface SnapshotPanelProps {
  snapshots: GuideSnapshot[];
  overlayIds: string[];
  onSave: () => void;
  onDelete: (id: string) => void;
  onToggleOverlay: (id: string) => void;
}

function relativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffS = Math.floor(diffMs / 1000);
  if (diffS < 60) return `${diffS}s ago`;
  const diffM = Math.floor(diffS / 60);
  if (diffM < 60) return `${diffM}m ago`;
  const diffH = Math.floor(diffM / 60);
  if (diffH < 24) return `${diffH}h ago`;
  return `${Math.floor(diffH / 24)}d ago`;
}

const MAX_OVERLAYS = 3;

export function SnapshotPanel({
  snapshots,
  overlayIds,
  onSave,
  onDelete,
  onToggleOverlay,
}: SnapshotPanelProps) {
  return (
    <div className="flex flex-col gap-2 bg-slate-800/50 rounded p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Snapshots
        </span>
        <button
          onClick={onSave}
          className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded transition-colors"
          aria-label="Save snapshot"
        >
          Save
        </button>
      </div>

      <div className="flex flex-col gap-1 overflow-y-auto max-h-48">
        {snapshots.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-2 text-center">
            No snapshots saved
          </p>
        ) : (
          snapshots.map((snap) => {
            const isOverlaid = overlayIds.includes(snap.id);
            const overlayFull =
              overlayIds.length >= MAX_OVERLAYS && !isOverlaid;

            return (
              <div
                key={snap.id}
                className="flex items-center gap-2 py-1 px-1 rounded hover:bg-slate-700/50 transition-colors"
              >
                <input
                  type="checkbox"
                  id={`overlay-${snap.id}`}
                  checked={isOverlaid}
                  disabled={overlayFull}
                  onChange={() => onToggleOverlay(snap.id)}
                  className="accent-blue-500 shrink-0"
                  aria-label={`Overlay ${snap.name}`}
                  title={
                    overlayFull ? `Max ${MAX_OVERLAYS} overlays` : undefined
                  }
                />
                <label
                  htmlFor={`overlay-${snap.id}`}
                  className="flex-1 min-w-0 cursor-pointer"
                >
                  <span className="block text-xs text-slate-200 truncate">
                    {snap.name}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {relativeTime(snap.timestamp)}
                  </span>
                </label>
                <button
                  onClick={() => onDelete(snap.id)}
                  className="text-slate-500 hover:text-red-400 transition-colors shrink-0 text-xs px-1"
                  aria-label={`Delete snapshot ${snap.name}`}
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
