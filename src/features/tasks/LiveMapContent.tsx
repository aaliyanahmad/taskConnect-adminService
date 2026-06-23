import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { formatCurrency } from "@/lib/utils";
import { useMapTasks, type MapTask } from "./useTasks";

const STATUS_COLORS: Record<string, string> = {
  open: "#0000ff",
  assigned: "#8800cc",
  in_progress: "#ff0000",
};

const DEFAULT_CENTER: [number, number] = [30.3753, 69.3451];

export default function LiveMapContent() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useMapTasks();
  const [filter, setFilter] = useState<string>("");

  const filtered = useMemo(() => {
    if (!data) return [];
    if (!filter) return data;
    return data.filter((t) => t.status === filter);
  }, [data, filter]);

  const center = useMemo<[number, number]>(() => {
    if (!filtered.length) return DEFAULT_CENTER;
    const lat = filtered.reduce((s, t) => s + t.latitude, 0) / filtered.length;
    const lng = filtered.reduce((s, t) => s + t.longitude, 0) / filtered.length;
    return [lat, lng];
  }, [filtered]);

  if (isLoading) return <LoadingSkeleton rows={8} />;

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader title="Live Map" description="Geographic distribution of active tasks." />
        <EmptyState title="Error loading map data" description={error.message} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Live Map" description={`${filtered.length} active tasks on map`} />

      <div className="flex flex-wrap items-center gap-3">
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
        </select>
        <div className="flex gap-3 text-xs">
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <span key={status} className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
              {status.replace("_", " ")}
            </span>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No tasks with location" description="No active tasks have valid coordinates." />
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ height: 600 }}>
          <MapContainer center={center} zoom={6} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {filtered.map((task: MapTask) => (
              <CircleMarker
                key={task.id}
                center={[task.latitude, task.longitude]}
                radius={15}
                pathOptions={{
                  fillColor: task.category_color || STATUS_COLORS[task.status] || "#6b7280",
                  color: "#000",
                  weight: 2,
                  opacity: 1,
                  fillOpacity: 1,
                }}
              >
                <Popup>
                  <div className="space-y-1 min-w-[180px]">
                    <p className="font-semibold text-sm">{task.title}</p>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={task.status} />
                      {task.category_name && <span className="text-xs text-gray-500">{task.category_name}</span>}
                    </div>
                    <p className="text-xs">{formatCurrency(task.budget_amount)}</p>
                    {task.city && <p className="text-xs text-gray-500">{task.city}</p>}
                    <Button size="sm" variant="outline" className="w-full mt-1 text-xs h-7" onClick={() => navigate(`/tasks/${task.id}`)}>
                      View Task
                    </Button>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}
    </div>
  );
}
