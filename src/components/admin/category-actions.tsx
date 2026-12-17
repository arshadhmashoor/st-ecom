"use client"

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type Parent = { slug: string; name: string }

export function CategoryDialog({
  parents,
  category,
}: {
  parents: Parent[]
  /** Editing an existing category; omit to add one. */
  category?: { name: string; slug: string; parent?: string; description?: string }
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(category?.name ?? "")
  const [parent, setParent] = useState(category?.parent ?? "none")
  const [error, setError] = useState("")
  const slug = name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setName(category?.name ?? "")
          setParent(category?.parent ?? "none")
          setError("")
        }
      }}
    >
      <DialogTrigger asChild>
        {category ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${category.name}`}>
            <PencilIcon />
          </Button>
        ) : (
          <Button>
            <PlusIcon data-icon="inline-start" />
            Add category
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim().length < 2) {
              setError("Give it a name")
              return
            }
            setOpen(false)
            toast.success(category ? `Saved “${name.trim()}”` : `Added “${name.trim()}”`, { description: "Demo only: nothing was stored." })
          }}
        >
          <DialogHeader>
            <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription>Categories organise the shop menu, filters and URLs.</DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="category-name">Name</FieldLabel>
            <Input id="category-name" value={name} onChange={(e) => (setName(e.target.value), setError(""))} aria-invalid={!!error} className="h-10" />
            {error ? <FieldError>{error}</FieldError> : <FieldDescription>URL: /category/{slug || "…"}</FieldDescription>}
          </Field>
          <Field>
            <FieldLabel htmlFor="category-parent">Parent</FieldLabel>
            <Select value={parent} onValueChange={setParent}>
              <SelectTrigger id="category-parent" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None: a top-level department</SelectItem>
                {parents.map((p) => (
                  <SelectItem key={p.slug} value={p.slug}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="category-description">Description (optional)</FieldLabel>
            <Textarea id="category-description" rows={3} defaultValue={category?.description} />
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit">{category ? "Save" : "Add category"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteCategoryButton({ name, productCount }: { name: string; productCount: number }) {
  const blocked = productCount > 0
  const button = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Delete ${name}`}
      aria-disabled={blocked}
      className={blocked ? "cursor-not-allowed opacity-40 hover:bg-transparent" : "hover:text-destructive"}
      onClick={() => {
        if (blocked) return
        toast(`Deleted “${name}”`, { description: "Demo only: nothing was removed." })
      }}
    >
      <Trash2Icon />
    </Button>
  )
  if (!blocked) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>
        Move its {productCount} {productCount === 1 ? "product" : "products"} first
      </TooltipContent>
    </Tooltip>
  )
}
