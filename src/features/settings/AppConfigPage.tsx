import { useState, useEffect } from "react";
import { AlertTriangle, Save } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useAppConfig, useUpdateAppConfig } from "./useSettings";

export function AppConfigPage() {
  const { data, isLoading } = useAppConfig();
  const updateMutation = useUpdateAppConfig();

  const [form, setForm] = useState({
    latest_version: "", force_update: false, update_url: "",
    min_supported_version: "", maintenance_mode: false,
  });
  const [maintenanceConfirm, setMaintenanceConfirm] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        latest_version: data.latest_version || "",
        force_update: data.force_update,
        update_url: data.update_url || "",
        min_supported_version: data.min_supported_version || "",
        maintenance_mode: data.maintenance_mode,
      });
    }
  }, [data]);

  const handleSave = () => {
    if (form.maintenance_mode && !data?.maintenance_mode) {
      setMaintenanceConfirm(true);
      return;
    }
    updateMutation.mutate(form);
  };

  const confirmMaintenance = () => {
    updateMutation.mutate(form);
    setMaintenanceConfirm(false);
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <PageHeader title="App Config" description="Platform-wide configuration — changes affect all live users" />

      <div className="max-w-xl space-y-6">
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <h3 className="font-semibold">Version Control</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Latest Version</Label><Input value={form.latest_version} onChange={(e) => setForm((f) => ({ ...f, latest_version: e.target.value }))} placeholder="1.2.0" /></div>
            <div className="space-y-2"><Label>Min Supported Version</Label><Input value={form.min_supported_version} onChange={(e) => setForm((f) => ({ ...f, min_supported_version: e.target.value }))} placeholder="1.0.0" /></div>
          </div>
          <div className="space-y-2"><Label>Update URL</Label><Input value={form.update_url} onChange={(e) => setForm((f) => ({ ...f, update_url: e.target.value }))} placeholder="https://play.google.com/store/apps/..." /></div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="force_update" checked={form.force_update} onChange={(e) => setForm((f) => ({ ...f, force_update: e.target.checked }))} className="h-4 w-4 rounded border" />
            <Label htmlFor="force_update">Force Update — users must update before using the app</Label>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 space-y-4">
          <h3 className="font-semibold">Maintenance Mode</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Current status: <span className={form.maintenance_mode ? "font-bold text-red-600 dark:text-red-400" : "font-bold text-green-600 dark:text-green-400"}>{form.maintenance_mode ? "ON" : "OFF"}</span></p>
              <p className="text-xs text-muted-foreground mt-1">When ON, the mobile app shows a maintenance screen to all users.</p>
            </div>
            <Button
              variant={form.maintenance_mode ? "destructive" : "outline"}
              size="sm"
              onClick={() => setForm((f) => ({ ...f, maintenance_mode: !f.maintenance_mode }))}
            >
              {form.maintenance_mode ? "Turn OFF" : "Turn ON"}
            </Button>
          </div>
          {form.maintenance_mode && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 text-sm text-red-700 dark:text-red-400">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <p>Maintenance mode is <strong>enabled</strong>. All users will see a maintenance screen.</p>
            </div>
          )}
        </div>

        <Button onClick={handleSave} disabled={updateMutation.isPending} className="gap-2">
          <Save className="h-4 w-4" /> {updateMutation.isPending ? "Saving..." : "Save Configuration"}
        </Button>
      </div>

      <ConfirmDialog
        open={maintenanceConfirm} onOpenChange={setMaintenanceConfirm}
        title="Enable Maintenance Mode?" description="This will immediately show a maintenance screen to ALL live users. The entire app becomes unusable until you turn it off."
        confirmLabel="Enable Maintenance" variant="destructive" typeToConfirm="MAINTENANCE"
        onConfirm={confirmMaintenance} loading={updateMutation.isPending}
      />
    </div>
  );
}
