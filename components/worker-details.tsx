"use client"

import { useState } from "react"
import Image from "next/image"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  Building,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  IdCard,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
  Shirt,
  User,
  X,
} from "lucide-react"
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { getWorkerSections, type SectionKey, type WorkerRecord } from "@/lib/worker-fields"

const SECTION_ICONS: Record<SectionKey, React.ReactNode> = {
  personal: <User className="w-4 h-4" />,
  emergency: <Phone className="w-4 h-4" />,
  work: <Building className="w-4 h-4" />,
  government: <IdCard className="w-4 h-4" />,
  address: <MapPin className="w-4 h-4" />,
  banking: <Building className="w-4 h-4" />,
  additional: <Shirt className="w-4 h-4" />,
  status: <ShieldCheck className="w-4 h-4" />,
}

// Long free-text sections read better one field per row.
const SINGLE_COLUMN_SECTIONS: SectionKey[] = ["address"]

export function WorkerDetails({ worker }: { worker: WorkerRecord }) {
  const sections = getWorkerSections(worker)
  const documents = [
    { label: "Passport Photo", url: worker.passport_photo_url, aspect: "aspect-3/4" },
    { label: "Aadhaar Document", url: worker.aadhaar_photo_url, aspect: "aspect-3/2" },
    { label: "PAN Document", url: worker.pan_photo_url, aspect: "aspect-3/2" },
  ].filter((doc) => doc.url)

  // Index into `documents` of the photo shown full screen, or null when the viewer is closed.
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const activeDoc = previewIndex !== null ? documents[previewIndex] : undefined

  const showAdjacent = (step: number) => {
    setPreviewIndex((current) =>
      current === null ? current : (current + step + documents.length) % documents.length
    )
  }

  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <div key={section.key} className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            {SECTION_ICONS[section.key]}
            {section.title}
          </h3>
          <div
            className={
              SINGLE_COLUMN_SECTIONS.includes(section.key)
                ? "grid grid-cols-1 gap-4"
                : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            }
          >
            {section.fields.map((field) => (
              <div key={field.label}>
                <Label className="text-muted-foreground">{field.label}</Label>
                <p
                  className={
                    field.empty
                      ? "text-sm italic text-muted-foreground"
                      : `font-medium break-words ${field.mono ? "font-mono" : ""}`
                  }
                >
                  {field.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}

      {documents.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Document Photos
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {documents.map((doc, index) => (
              <div key={doc.label} className="space-y-2">
                <Label className="text-muted-foreground">{doc.label}</Label>
                <button
                  type="button"
                  onClick={() => setPreviewIndex(index)}
                  aria-label={`View ${doc.label} full screen`}
                  className={`group relative block w-full ${doc.aspect} border rounded-lg overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  <Image
                    src={doc.url!}
                    alt={doc.label}
                    fill
                    className="object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                    <Maximize2 className="w-6 h-6 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={activeDoc !== undefined} onOpenChange={(open) => !open && setPreviewIndex(null)}>
        <DialogPortal>
          <DialogOverlay className="bg-black/90" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") showAdjacent(-1)
              if (e.key === "ArrowRight") showAdjacent(1)
            }}
            className="fixed inset-0 z-50 flex flex-col focus:outline-none"
          >
            {activeDoc && (
              <>
                <div className="flex items-center justify-between gap-4 p-4 text-white">
                  <DialogTitle className="text-base font-medium">
                    {activeDoc.label}
                    {documents.length > 1 && (
                      <span className="ml-2 text-white/60">
                        {previewIndex! + 1} / {documents.length}
                      </span>
                    )}
                  </DialogTitle>
                  <div className="flex items-center gap-1">
                    <a
                      href={activeDoc.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full p-2 hover:bg-white/10"
                    >
                      <ExternalLink className="w-5 h-5" />
                      <span className="sr-only">Open original in new tab</span>
                    </a>
                    <DialogClose className="rounded-full p-2 hover:bg-white/10">
                      <X className="w-5 h-5" />
                      <span className="sr-only">Close</span>
                    </DialogClose>
                  </div>
                </div>

                <div className="relative flex-1 mx-4 mb-4">
                  {/* unoptimized: show the original upload so small print on IDs stays readable */}
                  <Image
                    src={activeDoc.url!}
                    alt={activeDoc.label}
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>

                {documents.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => showAdjacent(-1)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
                    >
                      <ChevronLeft className="w-6 h-6" />
                      <span className="sr-only">Previous document</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showAdjacent(1)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
                    >
                      <ChevronRight className="w-6 h-6" />
                      <span className="sr-only">Next document</span>
                    </button>
                  </>
                )}
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </div>
  )
}
