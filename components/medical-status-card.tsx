"use client"

import { useMemo, useState } from "react"
import { Download, HeartPulse, Search, ShieldAlert, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import * as XLSX from "xlsx"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { localDateString } from "@/lib/attendance"
import { medicalRecord, medicalStatus, type MedicalStatus } from "@/lib/medical"
import { cn } from "@/lib/utils"

/** The worker fields this card reads; dashboards pass their active workers. */
export interface MedicalWorker {
  id: string
  emp_id?: string | null
  name: string
  phone?: string | null
  designation?: string | null
  department?: string | null
  contractor_name?: string | null
  date_of_joining?: string | null
  mdcl?: string | null
}

// Portal colours, written out as complete class names so Tailwind picks them up
const THEMES = {
  hr: {
    icon: "bg-slate-100 text-[#3a8bfd]",
    title: "text-slate-800",
    muted: "text-slate-500",
    button: "border-slate-200 text-[#3a8bfd] hover:bg-slate-50",
    primary: "bg-[#3a8bfd] hover:bg-[#2c68d3]",
    focusRing: "focus-visible:ring-[#3a8bfd]",
  },
  contractor: {
    icon: "bg-[#fee0b6] text-[#d9822e]",
    title: "text-stone-800",
    muted: "text-stone-500",
    button: "border-[#fdd9aa] text-[#d9822e] hover:bg-orange-50",
    primary: "bg-orange-700 hover:bg-orange-800",
    focusRing: "focus-visible:ring-[#f8a24a]",
  },
}

const GROUPS: Record<MedicalStatus, { label: string; tile: string; count: string; badge: string; icon: typeof ShieldCheck }> = {
  Done: {
    label: "Medical Done",
    tile: "border-emerald-100 bg-emerald-50 hover:border-emerald-300",
    count: "text-emerald-700",
    badge: "bg-emerald-100 text-emerald-800",
    icon: ShieldCheck,
  },
  "Not done": {
    label: "Medical Not Done",
    tile: "border-red-100 bg-red-50 hover:border-red-300",
    count: "text-red-700",
    badge: "bg-red-100 text-red-800",
    icon: ShieldAlert,
  },
}

const byName = (a: MedicalWorker, b: MedicalWorker) => a.name.localeCompare(b.name)
const orDash = (value?: string | null) => value?.trim() || "—"

/** One spreadsheet row; keys are the column headers. */
function toSheetRow(w: MedicalWorker, showContractor: boolean) {
  return {
    "Emp ID": orDash(w.emp_id),
    "Name": w.name,
    ...(showContractor ? { "Contractor": orDash(w.contractor_name) } : {}),
    "Department": orDash(w.department),
    "Designation": orDash(w.designation),
    "Phone": orDash(w.phone),
    "Date of Joining": orDash(w.date_of_joining?.slice(0, 10)),
    "Medical Status": medicalStatus(w.mdcl),
    "Medical Record": medicalRecord(w.mdcl),
  }
}

function downloadWorkbook(workers: MedicalWorker[], showContractor: boolean, fileName: string) {
  if (workers.length === 0) {
    toast.error("Nothing to download", { description: "There are no workers in this list." })
    return
  }
  const rows = workers.map((w) => toSheetRow(w, showContractor))
  const sheet = XLSX.utils.json_to_sheet(rows)
  // Column widths: the longest of the header and its values, within reason
  sheet["!cols"] = Object.keys(rows[0]).map((key) => ({
    wch: Math.min(40, Math.max(key.length, ...rows.map((r) => String(r[key as keyof typeof r] ?? "").length)) + 2),
  }))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, "Medical Status")
  XLSX.writeFile(book, `${fileName}_${localDateString()}.xlsx`)
  toast.success(`Downloaded ${workers.length.toLocaleString()} workers`)
}

/**
 * Medical done / not done counts for the active workforce. Clicking a count
 * opens the list of those workers, which can be searched and downloaded.
 * Shared by the HR and contractor dashboards; `variant` only changes colours,
 * and the HR one adds a Contractor column.
 */
export function MedicalStatusCard({
  workers,
  variant,
  className,
}: {
  workers: MedicalWorker[]
  variant: keyof typeof THEMES
  className?: string
}) {
  const theme = THEMES[variant]
  const showContractor = variant === "hr"
  const [openGroup, setOpenGroup] = useState<MedicalStatus | null>(null)
  const [search, setSearch] = useState("")

  const groups = useMemo(() => {
    const split: Record<MedicalStatus, MedicalWorker[]> = { Done: [], "Not done": [] }
    for (const w of workers) split[medicalStatus(w.mdcl)].push(w)
    split.Done.sort(byName)
    split["Not done"].sort(byName)
    return split
  }, [workers])

  const total = workers.length
  const donePercent = total ? Math.round((groups.Done.length / total) * 100) : 0

  const listed = useMemo(() => {
    if (!openGroup) return []
    const term = search.trim().toLowerCase()
    const list = groups[openGroup]
    if (!term) return list
    return list.filter((w) =>
      [w.name, w.emp_id, w.designation, w.department, w.contractor_name, w.phone].some((v) =>
        v?.toLowerCase().includes(term),
      ),
    )
  }, [groups, openGroup, search])

  const openList = (group: MedicalStatus) => {
    setSearch("")
    setOpenGroup(group)
  }

  const downloadAll = () => {
    // Not done first: that is the list someone has to act on
    downloadWorkbook([...groups["Not done"], ...groups.Done], showContractor, "medical_status_all")
  }

  return (
    <>
      <Card className={cn("rounded-3xl border-none bg-white shadow-xl", className)}>
        <CardHeader className="flex flex-row items-start justify-between gap-3 px-6 pb-0 pt-6 sm:px-8 sm:pt-8">
          <div className="flex items-start gap-3">
            <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", theme.icon)}>
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className={cn("text-lg font-semibold", theme.title)}>Medical Status</CardTitle>
              <p className={cn("text-sm", theme.muted)}>Active workers · click a count to see the list</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className={cn("shrink-0 gap-2 bg-white", theme.button)}
            onClick={downloadAll}
            title="Download all active workers with their medical status"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">All</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-5 px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(GROUPS) as MedicalStatus[]).map((group) => {
              const g = GROUPS[group]
              const Icon = g.icon
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => openList(group)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition focus:outline-none focus-visible:ring-2",
                    g.tile,
                    theme.focusRing,
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={cn("h-4 w-4", g.count)} />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.label}</p>
                  </div>
                  <p className={cn("mt-2 text-3xl font-semibold", g.count)}>{groups[group].length}</p>
                  <p className="mt-1 text-xs text-slate-500">View list →</p>
                </button>
              )
            })}
          </div>

          <div>
            <div className={cn("mb-2 flex justify-between text-xs font-medium", theme.muted)}>
              <span>{donePercent}% done</span>
              <span>{total} active workers</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-red-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${donePercent}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={openGroup !== null} onOpenChange={(open) => !open && setOpenGroup(null)}>
        <DialogContent className="flex max-h-[85vh] max-w-5xl flex-col gap-4 p-4 sm:p-6">
          {openGroup && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {GROUPS[openGroup].label}
                  <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-semibold", GROUPS[openGroup].badge)}>
                    {groups[openGroup].length}
                  </span>
                </DialogTitle>
                <DialogDescription>
                  Active workers whose medical is {openGroup === "Done" ? "done" : "not done"}. Medical Record shows
                  the date, or the note as it was typed in older records.
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, Emp ID, department…"
                    className="pl-9"
                  />
                </div>
                <Button
                  className={cn("gap-2 text-white", theme.primary)}
                  onClick={() =>
                    downloadWorkbook(
                      listed,
                      showContractor,
                      openGroup === "Done" ? "medical_done" : "medical_not_done",
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Download Excel{search.trim() ? ` (${listed.length})` : ""}
                </Button>
              </div>

              <div className="min-h-0 flex-1 overflow-auto rounded-xl border">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-slate-50">
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>Emp ID</TableHead>
                      <TableHead>Name</TableHead>
                      {showContractor && <TableHead>Contractor</TableHead>}
                      <TableHead>Department</TableHead>
                      <TableHead>Designation</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Medical Record</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listed.map((w, i) => (
                      <TableRow key={w.id}>
                        <TableCell className="text-slate-400">{i + 1}</TableCell>
                        <TableCell className="whitespace-nowrap font-medium">{orDash(w.emp_id)}</TableCell>
                        <TableCell className="whitespace-nowrap">{w.name}</TableCell>
                        {showContractor && <TableCell className="whitespace-nowrap">{orDash(w.contractor_name)}</TableCell>}
                        <TableCell>{orDash(w.department)}</TableCell>
                        <TableCell>{orDash(w.designation)}</TableCell>
                        <TableCell className="whitespace-nowrap">{orDash(w.phone)}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", GROUPS[openGroup].badge)}>
                            {medicalRecord(w.mdcl)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                    {listed.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={showContractor ? 8 : 7} className="py-10 text-center text-slate-500">
                          {search.trim() ? "No workers match your search." : "No workers in this list."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
