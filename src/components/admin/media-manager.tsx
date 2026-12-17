"use client"

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon, ImagePlusIcon, XIcon } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export type MediaItem = { id: string; url: string; alt: string; progress?: number }

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"]

function SortableTile({ item, index, onRemove }: { item: MediaItem; index: number; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })
  const uploading = item.progress !== undefined && item.progress < 100

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted",
        index === 0 && "col-span-2 row-span-2",
        isDragging && "z-10 shadow-xl ring-2 ring-ring"
      )}
    >
      <Image
        src={item.url}
        alt={item.alt}
        fill
        sizes="(min-width: 1024px) 240px, 40vw"
        className={cn("object-cover", uploading && "opacity-50")}
      />
      {index === 0 && (
        <span className="absolute bottom-2 left-2 rounded-full bg-primary/85 px-2 py-0.5 text-[0.7rem] font-medium text-primary-foreground">
          Cover
        </span>
      )}
      {uploading ? (
        <div className="absolute inset-x-2 bottom-2">
          <Progress value={item.progress} className="h-1.5" aria-label={`Uploading ${item.alt}`} />
        </div>
      ) : (
        <>
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder image ${index + 1}`}
            className="absolute top-2 left-2 grid size-7 cursor-grab place-items-center rounded-md bg-card/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing max-md:opacity-100"
          >
            <GripVerticalIcon className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove image ${index + 1}`}
            className="absolute top-2 right-2 grid size-7 place-items-center rounded-md bg-card/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100 max-md:opacity-100"
          >
            <XIcon className="size-4" />
          </button>
        </>
      )}
    </li>
  )
}

/**
 * Product images: drag to reorder (the first is the cover), remove, and upload.
 * Uploads are simulated with a progress bar; the real build sends files straight to ImageKit.
 */
export function MediaManager({ items, onChange, productName }: { items: MediaItem[]; onChange: (items: MediaItem[]) => void; productName: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const latest = useRef(items)
  useEffect(() => {
    latest.current = items
  }, [items])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = items.findIndex((i) => i.id === active.id)
    const to = items.findIndex((i) => i.id === over.id)
    onChange(arrayMove(items, from, to))
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return
    const accepted: MediaItem[] = []
    for (const file of Array.from(files)) {
      if (!ACCEPTED.includes(file.type)) {
        toast.error(`${file.name} isn't a JPEG, PNG, WebP or AVIF image`)
        continue
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is over 10 MB`)
        continue
      }
      accepted.push({
        id: `upload-${file.name}-${file.lastModified}-${file.size}`,
        url: URL.createObjectURL(file),
        alt: productName || file.name,
        progress: 0,
      })
    }
    if (!accepted.length) return
    onChange([...latest.current, ...accepted])
    const ids = new Set(accepted.map((a) => a.id))
    const timer = setInterval(() => {
      const next = latest.current.map((m) =>
        ids.has(m.id) && m.progress !== undefined ? { ...m, progress: Math.min(100, m.progress + 12) } : m
      )
      onChange(next)
      if (next.filter((m) => ids.has(m.id)).every((m) => (m.progress ?? 100) >= 100)) {
        clearInterval(timer)
        toast.success(accepted.length === 1 ? "Image uploaded" : `${accepted.length} images uploaded`, {
          description: "Demo only: kept in this browser tab.",
        })
      }
    }, 120)
  }

  function remove(id: string) {
    const item = items.find((i) => i.id === id)
    if (item?.url.startsWith("blob:")) URL.revokeObjectURL(item.url)
    onChange(items.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-3">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {items.map((item, index) => (
              <SortableTile key={item.id} item={item} index={index} onRemove={() => remove(item.id)} />
            ))}
            <li className={cn(items.length === 0 && "col-span-3 sm:col-span-4")}>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  addFiles(e.dataTransfer.files)
                }}
                className={cn(
                  "flex size-full min-h-28 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-input p-3 text-center text-xs text-muted-foreground transition-colors hover:border-ring hover:bg-muted/60",
                  items.length > 0 && "aspect-square",
                  dragOver && "border-ring bg-muted"
                )}
              >
                <ImagePlusIcon className="size-5" aria-hidden />
                <span className="font-medium text-foreground">Add images</span>
                <span className="hidden sm:block">or drop them here</span>
              </button>
            </li>
          </ul>
        </SortableContext>
      </DndContext>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ""
        }}
      />
      <p className="text-xs text-muted-foreground">
        Drag to reorder; the first image is the cover. JPEG, PNG, WebP or AVIF up to 10 MB.
      </p>
    </div>
  )
}
