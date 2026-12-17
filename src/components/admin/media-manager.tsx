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
import { ImageKitAbortError, upload } from "@imagekit/next"
import Image from "next/image"
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import { toast } from "sonner"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { getUploadSignature } from "@/server/actions/admin-products"

/** A gallery image. `progress` is set only while it uploads; `fileId` is its ImageKit file. */
export type MediaItem = { id: string; url: string; alt: string; fileId?: string; progress?: number }

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGES = 12
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"]

function SortableTile({ item, index, onRemove }: { item: MediaItem; index: number; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })
  const uploading = item.progress !== undefined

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
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={uploading ? `Cancel upload of image ${index + 1}` : `Remove image ${index + 1}`}
        className="absolute top-2 right-2 grid size-7 place-items-center rounded-md bg-card/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100 max-md:opacity-100"
      >
        <XIcon className="size-4" />
      </button>
    </li>
  )
}

/**
 * Product images: drag to reorder (the first is the cover), remove, and upload. Each file goes
 * straight from the browser to ImageKit with its own short-lived signature from the server, so
 * the image bytes never pass through the app. The gallery is saved with the product.
 */
export function MediaManager({
  items,
  onChange,
  productName,
  invalid = false,
}: {
  items: MediaItem[]
  onChange: Dispatch<SetStateAction<MediaItem[]>>
  productName: string
  /** Marks the drop zone when a required image is missing. */
  invalid?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const uploads = useRef(new Map<string, AbortController>())

  // Leaving the page cancels uploads still in flight.
  useEffect(() => {
    const inFlight = uploads.current
    return () => inFlight.forEach((c) => c.abort())
  }, [])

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

  const patch = (id: string, change: Partial<MediaItem>) =>
    onChange((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)))

  async function uploadOne(item: MediaItem, file: File) {
    const controller = new AbortController()
    uploads.current.set(item.id, controller)
    try {
      const auth = await getUploadSignature()
      if (!auth.ok) throw new Error(auth.error)
      const res = await upload({
        file,
        fileName: file.name,
        ...auth.data,
        folder: "/products",
        useUniqueFileName: true,
        checks: '"file.size" < "10mb"',
        abortSignal: controller.signal,
        onProgress: (e) => {
          if (e.lengthComputable) patch(item.id, { progress: Math.min(99, Math.round((e.loaded / e.total) * 100)) })
        },
      })
      if (!res.url || !res.fileId) throw new Error("ImageKit didn't return the uploaded file")
      patch(item.id, { url: res.url, fileId: res.fileId, progress: undefined })
      URL.revokeObjectURL(item.url)
      return true
    } catch (error) {
      if (error instanceof ImageKitAbortError) return false
      onChange((list) => list.filter((m) => m.id !== item.id))
      URL.revokeObjectURL(item.url)
      toast.error(`${file.name} didn't upload`, {
        description: error instanceof Error ? error.message : "Check your connection and try again.",
      })
      return false
    } finally {
      uploads.current.delete(item.id)
    }
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return
    const room = MAX_IMAGES - items.length
    if (room <= 0) {
      toast.error(`A product can have up to ${MAX_IMAGES} images`)
      return
    }
    const accepted: { item: MediaItem; file: File }[] = []
    for (const file of Array.from(files)) {
      if (accepted.length === room) {
        toast.error(`Only the first ${room} fit: a product can have up to ${MAX_IMAGES} images`)
        break
      }
      if (!ACCEPTED.includes(file.type)) {
        toast.error(`${file.name} isn't a JPEG, PNG, WebP or AVIF image`)
        continue
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is over 10 MB`)
        continue
      }
      accepted.push({
        file,
        item: {
          id: `upload-${crypto.randomUUID()}`,
          url: URL.createObjectURL(file),
          alt: productName.trim() || file.name.replace(/\.[a-z0-9]+$/i, ""),
          progress: 0,
        },
      })
    }
    if (!accepted.length) return
    onChange((list) => [...list, ...accepted.map((a) => a.item)])
    void Promise.all(accepted.map((a) => uploadOne(a.item, a.file))).then((results) => {
      const n = results.filter(Boolean).length
      if (n) toast.success(n === 1 ? "Image uploaded" : `${n} images uploaded`, { description: "Save the product to keep them." })
    })
  }

  function remove(id: string) {
    const item = items.find((i) => i.id === id)
    uploads.current.get(id)?.abort()
    if (item?.url.startsWith("blob:")) URL.revokeObjectURL(item.url)
    onChange((list) => list.filter((i) => i.id !== id))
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
                  invalid && "border-destructive",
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
        Drag to reorder; the first image is the cover. Up to {MAX_IMAGES} JPEG, PNG, WebP or AVIF images, 10 MB each.
      </p>
    </div>
  )
}
