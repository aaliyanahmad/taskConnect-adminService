import { format, parseISO } from "date-fns";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import type { DateRange } from "@/components/DateRangePicker";
import { useVerificationAnalytics } from "../useReports";

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return <div className="rounded-lg border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold mt-1">{value}</p>{sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}</div>;
}

export function VerificationReports({ dateRange }: { dateRange: DateRange }) {
  const { data, isLoading } = useVerificationAnalytics(dateRange);
  if (isLoading) return <LoadingSkeleton variant="cards" />;
  if (!data) return null;
  const o = data.overview;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Submitted" value={o.submitted} />
        <Stat label="Approved" value={o.approved} />
        <Stat label="Rejected" value={o.rejected} />
        <Stat label="Pending" value={o.pending} />
        <Stat label="Approval Rate" value={`${o.approval_rate}%`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {data.daily.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Daily Submissions</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.daily.map((d) => ({ ...d, label: format(parseISO(d.day), "MMM d") }))}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip /><Line type="monotone" dataKey="submitted" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        {data.rejection_reasons.length > 0 && (
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Rejection Reasons</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.rejection_reasons} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" /><XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} /><YAxis dataKey="reason" type="category" tick={{ fontSize: 10 }} width={140} />
                <Tooltip /><Bar dataKey="cnt" fill="#ef4444" radius={[0, 4, 4, 0]} name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
