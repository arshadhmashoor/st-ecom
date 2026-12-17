"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeftIcon, ExternalLinkIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type ReactNode } from "react"
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form"
import { toast } from "sonner"

import { MediaManager, type MediaItem } from "@/components/admin/media-manager"
import { ProductStatusBadge } from "@/components/admin/status-badges"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { categoryTree } from "@/config/categories"
import { productFormSchema, slugify, type ProductFormValues as Values } from "@/lib/product-schema"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"
import { deleteProduct, saveProduct } from "@/server/actions/admin-products"

const toDollars = (cents?: number) => (cents === undefined ? "" : (cents / 100).toFixed(2))

function defaults(p?: Product): Values {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    brand: p?.brand ?? "",
    shortDescription: p?.shortDescription ?? "",
    description: p?.description ?? "",
    status: p?.status ?? "draft",
    categorySlug: p?.categorySlug ?? "",
    featured: p?.featured ?? false,
    tags: p?.tags.join(", ") ?? "",
    price: toDollars(p?.basePriceCents),
    compareAt: toDollars(p?.compareAtPriceCents),
    optionLabel: p?.optionLabel ?? "",
    variants: p?.variants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      colorHex: v.colorHex ?? "",
      price: toDollars(v.priceCents),
      stock: v.stock,
    })) ?? [{ id: "new-1", name: "", sku: "", colorHex: "", price: "", stock: 0 }],
    specs: p?.specs ?? [{ label: "", value: "" }],
  }
}

/** The mark beside a required field's label. Inputs carry aria-required for screen readers. */
function Req() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-destructive">
      *
    </span>
  )
}

function Section({
  title,
  description,
  children,
  action,
  required,
}: {
  title: string
  description?: string
  children: ReactNode
  action?: ReactNode
  required?: boolean
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-sans text-base font-semibold">
            {title}
            {required && <Req />}
          </h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

/**
 * Creates or edits a product. The page remounts this form (keyed by the product's updatedAt) after
 * each save, so new variants pick up their database ids.
 */
export function ProductForm({ product }: { product?: Product & { hasOrders?: boolean } }) {
  const router = useRouter()
  const isNew = !product
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [media, setMedia] = useState<MediaItem[]>(
    product?.media.map((m, i) => ({ id: m.id ?? `m-${i}`, url: m.url, alt: m.alt })) ?? []
  )
  const [devices, setDevices] = useState<string[]>(product?.compatibleWith ?? [])
  const [deviceDraft, setDeviceDraft] = useState("")

  const form = useForm<Values>({ resolver: zodResolver(productFormSchema), defaultValues: defaults(product), mode: "onTouched" })
  const variants = useFieldArray({ control: form.control, name: "variants" })
  const specs = useFieldArray({ control: form.control, name: "specs" })
  const [name, status, short, variantValues] = useWatch({
    control: form.control,
    name: ["name", "status", "shortDescription", "variants"],
  })

  const err = (path: FieldPath<Values>) => form.getFieldState(path, form.formState).error
  const mediaMissing = form.formState.isSubmitted && media.length === 0

  // A render helper rather than a component: a component declared in here would remount (and drop focus) on every keystroke.
  function textInput({
    path,
    label,
    hint,
    required,
    ...props
  }: { path: FieldPath<Values>; label: string; hint?: string; required?: boolean } & React.ComponentProps<typeof Input>) {
    const e = err(path)
    return (
      <Field data-invalid={!!e}>
        <FieldLabel htmlFor={path}>
          <span>
            {label}
            {required && <Req />}
          </span>
        </FieldLabel>
        <Input id={path} aria-invalid={!!e} aria-required={required} className="h-10" {...form.register(path)} {...props} />
        {hint && !e && <FieldDescription>{hint}</FieldDescription>}
        <FieldError errors={[e]} />
      </Field>
    )
  }

  async function onValid(values: Values) {
    if (media.length === 0) {
      toast.error("Add at least one image")
      return
    }
    if (media.some((m) => m.progress !== undefined)) {
      toast.error("Wait for the uploads to finish")
      return
    }
    setSaving(true)
    try {
      const res = await saveProduct({
        id: product?.id,
        values,
        media: media.map((m) => ({ url: m.url, alt: m.alt, fileId: m.fileId })),
        compatibleWith: devices,
      })
      if (!res.ok) {
        toast.error(isNew ? "Couldn't create the product" : "Couldn't save the changes", { description: res.error })
        return
      }
      toast.success(isNew ? "Product created" : "Changes saved", {
        description: values.status === "active" ? "It's live in the store." : "It's hidden from the store until it's active.",
      })
      if (isNew) router.push(`/admin/products/${res.data.id}`)
    } catch {
      toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!product) return
    setDeleting(true)
    try {
      const res = await deleteProduct({ id: product.id })
      if (!res.ok) {
        toast.error("Couldn't delete the product", { description: res.error })
        return
      }
      toast.success(res.data.archived ? "Product archived" : "Product deleted", {
        description: res.data.archived
          ? "It appears on past orders, so it was archived and hidden from the store."
          : "Its images were removed from storage.",
      })
      router.push("/admin/products")
    } catch {
      toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
    } finally {
      setDeleting(false)
    }
  }

  function addDevice() {
    const d = deviceDraft.trim()
    if (d && !devices.some((x) => x.toLowerCase() === d.toLowerCase())) setDevices([...devices, d])
    setDeviceDraft("")
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onValid, () => toast.error("Check the highlighted fields"))}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" />
            Products
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl md:text-4xl">{isNew ? "New product" : name || product.name}</h1>
            {!isNew && <ProductStatusBadge status={status} />}
          </div>
          <p className="text-sm text-muted-foreground">
            Fields marked <span className="text-destructive">*</span> are required. Everything else is optional.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {product?.status === "active" && (
            <Button asChild variant="outline" size="lg">
              <Link href={`/products/${product.slug}`} target="_blank">
                View in store
                <ExternalLinkIcon data-icon="inline-end" />
              </Link>
            </Button>
          )}
          <Button type="submit" size="lg" disabled={saving || deleting}>
            {saving && <Spinner data-icon="inline-start" />}
            {isNew ? "Create product" : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <Section title="Details">
            {textInput({
              path: "name",
              label: "Name",
              required: true,
              placeholder: "e.g. Galaxy A55 5G",
              onBlur: (e) => {
                void form.register("name").onBlur(e)
                if (!form.getValues("slug")) form.setValue("slug", slugify(e.target.value), { shouldValidate: true })
              },
            })}
            <Field data-invalid={!!err("slug")}>
              <FieldLabel htmlFor="slug">URL</FieldLabel>
              <InputGroup className="h-10">
                <InputGroupAddon>
                  <InputGroupText>/products/</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput id="slug" placeholder="galaxy-a55-5g" aria-invalid={!!err("slug")} {...form.register("slug")} />
              </InputGroup>
              {!err("slug") && <FieldDescription>Optional: filled in from the name. Lowercase letters, numbers and dashes.</FieldDescription>}
              <FieldError errors={[err("slug")]} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              {textInput({ path: "brand", label: "Brand", required: true, placeholder: "e.g. Samsung" })}
              {textInput({ path: "tags", label: "Tags", required: true, placeholder: "e.g. 5g, android, unlocked", hint: "Comma separated, used by search" })}
            </div>
            <Field data-invalid={!!err("shortDescription")}>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="shortDescription">
                  <span>
                    Short description
                    <Req />
                  </span>
                </FieldLabel>
                <span className={cn("text-xs tabular-nums text-muted-foreground", short.length > 160 && "text-destructive")}>
                  {short.length}/160
                </span>
              </div>
              <Input
                id="shortDescription"
                className="h-10"
                placeholder="e.g. 6.6-inch AMOLED, 50 MP camera and a 5,000 mAh battery. Unlocked."
                aria-required
                aria-invalid={!!err("shortDescription")}
                {...form.register("shortDescription")}
              />
              {!err("shortDescription") && <FieldDescription>One line, shown on product cards and in search results.</FieldDescription>}
              <FieldError errors={[err("shortDescription")]} />
            </Field>
            <Field data-invalid={!!err("description")}>
              <FieldLabel htmlFor="description">
                <span>
                  Description
                  <Req />
                </span>
              </FieldLabel>
              <Textarea
                id="description"
                rows={6}
                placeholder="e.g. What it is and who it's for, the standout features, what's in the box and the warranty."
                aria-required
                aria-invalid={!!err("description")}
                {...form.register("description")}
              />
              <FieldError errors={[err("description")]} />
            </Field>
          </Section>

          <Section title="Media" required description="Photos for the gallery, cards and search results. Add at least one.">
            <MediaManager items={media} onChange={setMedia} productName={name} invalid={mediaMissing} />
            {mediaMissing && <p className="text-sm text-destructive">Add at least one image</p>}
          </Section>

          <Section
            title="Variants"
            description="One row for each version shoppers can buy, each with its own SKU. Name a row “Black / 128 GB” for a colour and an option, or just “Black”; with a single row the name is optional. An empty price uses the base price, and an empty stock is 0."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  variants.append({ id: `new-${Date.now()}`, name: "", sku: "", colorHex: "", price: "", stock: 0 })
                }
              >
                <PlusIcon data-icon="inline-start" />
                Add variant
              </Button>
            }
          >
            {textInput({
              path: "optionLabel",
              label: "Option name",
              placeholder: "e.g. Storage",
              hint: "What shoppers choose besides colour, like Storage, Model or Length. Leave it empty if they only pick a colour.",
            })}
            <div className="space-y-3">
              <div className="hidden grid-cols-[2.25rem_1fr_9rem_6rem_5rem_2rem] gap-2 px-1 text-xs font-medium text-muted-foreground md:grid">
                <span>Colour</span>
                <span>Variant</span>
                <span>
                  SKU
                  <Req />
                </span>
                <span>Price</span>
                <span>Stock</span>
                <span className="sr-only">Remove</span>
              </div>
              {variants.fields.map((field, i) => {
                const swatch = variantValues[i]?.colorHex
                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-[2.25rem_1fr_2rem] gap-2 rounded-xl border border-border p-3 md:grid-cols-[2.25rem_1fr_9rem_6rem_5rem_2rem] md:border-0 md:p-0"
                  >
                    <label className="relative size-9 cursor-pointer overflow-hidden rounded-full border border-input" title="Pick a colour">
                      <span className="absolute inset-0" style={{ background: swatch || "repeating-linear-gradient(45deg, var(--muted), var(--muted) 4px, var(--card) 4px, var(--card) 8px)" }} />
                      <input type="color" className="sr-only" aria-label={`Colour for variant ${i + 1}`} {...form.register(`variants.${i}.colorHex`)} />
                    </label>
                    <Input placeholder="e.g. Black / 128 GB" aria-label={`Variant ${i + 1} name`} aria-invalid={!!err(`variants.${i}.name`)} className="h-9" {...form.register(`variants.${i}.name`)} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="md:order-last"
                      disabled={variants.fields.length === 1}
                      onClick={() => variants.remove(i)}
                      aria-label={`Remove variant ${i + 1}`}
                    >
                      <Trash2Icon />
                    </Button>
                    <div className="col-span-3 grid grid-cols-[1fr_6rem_5rem] gap-2 md:col-span-1 md:contents">
                      <Input placeholder="SAM-A55-01" aria-label={`Variant ${i + 1} SKU`} aria-required aria-invalid={!!err(`variants.${i}.sku`)} className="h-9 font-mono text-xs uppercase" {...form.register(`variants.${i}.sku`, { setValueAs: (v: string) => v.toUpperCase() })} />
                      <Input placeholder="Base" inputMode="decimal" aria-label={`Variant ${i + 1} price`} aria-invalid={!!err(`variants.${i}.price`)} className="h-9 tabular-nums" {...form.register(`variants.${i}.price`)} />
                      <Input type="number" min={0} aria-label={`Variant ${i + 1} stock`} aria-invalid={!!err(`variants.${i}.stock`)} className="h-9 tabular-nums" {...form.register(`variants.${i}.stock`, { setValueAs: (v: string | number) => (v === "" ? 0 : Number(v)) })} />
                    </div>
                    {(err(`variants.${i}.name`) || err(`variants.${i}.sku`) || err(`variants.${i}.price`) || err(`variants.${i}.stock`)) && (
                      <p className="col-span-full text-xs text-destructive md:order-last">
                        {[err(`variants.${i}.name`), err(`variants.${i}.sku`), err(`variants.${i}.price`), err(`variants.${i}.stock`)]
                          .filter(Boolean)
                          .map((e) => e!.message)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                )
              })}
              {form.formState.errors.variants?.root?.message || form.formState.errors.variants?.message ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.variants?.root?.message ?? form.formState.errors.variants?.message}
                </p>
              ) : null}
            </div>
          </Section>

          <Section
            title="Specifications"
            description="Optional. Shown as a table on the product page; empty rows are skipped."
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => specs.append({ label: "", value: "" })}>
                <PlusIcon data-icon="inline-start" />
                Add row
              </Button>
            }
          >
            <div className="space-y-2">
              {specs.fields.map((field, i) => (
                <div key={field.id} className="grid grid-cols-[minmax(0,10rem)_1fr_2rem] gap-x-2 gap-y-1">
                  <Input placeholder="e.g. Display" aria-label={`Spec ${i + 1} label`} aria-invalid={!!err(`specs.${i}.label`)} className="h-9" {...form.register(`specs.${i}.label`)} />
                  <Input placeholder="e.g. 6.6-inch AMOLED, 120Hz" aria-label={`Spec ${i + 1} value`} aria-invalid={!!err(`specs.${i}.value`)} className="h-9" {...form.register(`specs.${i}.value`)} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => specs.remove(i)} aria-label={`Remove spec ${i + 1}`}>
                    <Trash2Icon />
                  </Button>
                  {(err(`specs.${i}.label`) || err(`specs.${i}.value`)) && (
                    <p className="col-span-full text-xs text-destructive">
                      {(err(`specs.${i}.label`) ?? err(`specs.${i}.value`))!.message}
                    </p>
                  )}
                </div>
              ))}
              {specs.fields.length === 0 && <p className="text-sm text-muted-foreground">No specifications yet.</p>}
            </div>
          </Section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <Section title="Status">
            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="status" className="sr-only">Status</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="status" className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active: visible in the store</SelectItem>
                      <SelectItem value="draft">Draft: hidden</SelectItem>
                      <SelectItem value="archived">Archived: hidden, kept for orders</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="featured"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="featured" className="text-sm">
                    <span className="font-medium">Featured</span>
                    <span className="block text-xs text-muted-foreground">Can appear in home page picks</span>
                  </label>
                  <Switch id="featured" checked={field.value} onCheckedChange={field.onChange} />
                </div>
              )}
            />
          </Section>

          <Section title="Pricing">
            <div className="grid grid-cols-2 gap-3">
              {(["price", "compareAt"] as const).map((path) => (
                <Field key={path} data-invalid={!!err(path)}>
                  <FieldLabel htmlFor={path}>
                    <span>
                      {path === "price" ? "Price" : "Compare at"}
                      {path === "price" && <Req />}
                    </span>
                  </FieldLabel>
                  <InputGroup className="h-10">
                    <InputGroupAddon>
                      <InputGroupText>$</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput id={path} inputMode="decimal" placeholder={path === "compareAt" ? "e.g. 499.00" : "e.g. 449.00"} aria-required={path === "price"} aria-invalid={!!err(path)} className="tabular-nums" {...form.register(path)} />
                  </InputGroup>
                </Field>
              ))}
            </div>
            <FieldError errors={[err("price"), err("compareAt")].filter(Boolean)} />
            <p className="text-xs text-muted-foreground">Compare at is optional: a higher, crossed-out price that shows the product as on sale.</p>
          </Section>

          <Section title="Category" required>
            <Controller
              control={form.control}
              name="categorySlug"
              render={({ field }) => (
                <Field data-invalid={!!err("categorySlug")}>
                  <FieldLabel htmlFor="category" className="sr-only">Category</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="category" className="h-10 w-full" aria-required aria-invalid={!!err("categorySlug")}>
                      <SelectValue placeholder="Pick a category" />
                    </SelectTrigger>
                    <SelectContent className="max-h-80">
                      {categoryTree.map((d) => (
                        <SelectGroup key={d.slug}>
                          <SelectLabel>{d.name}</SelectLabel>
                          {d.children.map((c) => (
                            <SelectItem key={c.slug} value={c.slug}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[err("categorySlug")]} />
                </Field>
              )}
            />
          </Section>

          <Section title="Works with" description="Optional. Devices this fits; shoppers can filter by these.">
            <div className="flex gap-2">
              <Input
                value={deviceDraft}
                onChange={(e) => setDeviceDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addDevice()
                  }
                }}
                placeholder="e.g. iPhone 16 Pro"
                aria-label="Add a compatible device"
                className="h-9"
              />
              <Button type="button" variant="outline" onClick={addDevice} className="h-9">
                Add
              </Button>
            </div>
            {devices.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {devices.map((d) => (
                  <li key={d} className="inline-flex items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-2.5 text-xs">
                    {d}
                    <button
                      type="button"
                      onClick={() => setDevices(devices.filter((x) => x !== d))}
                      aria-label={`Remove ${d}`}
                      className="grid size-4 place-items-center rounded-full hover:bg-foreground/10"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">None listed. Leave empty for products that aren&apos;t device-specific.</p>
            )}
          </Section>

          {!isNew && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={deleting || saving || (product.hasOrders && product.status === "archived")}
                  className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  {deleting ? <Spinner data-icon="inline-start" /> : <Trash2Icon data-icon="inline-start" />}
                  {product.hasOrders ? "Archive product" : "Delete product"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {product.hasOrders ? `Archive “${product.name}”?` : `Delete “${product.name}”?`}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {product.hasOrders
                      ? "It appears on past orders, so it's archived instead of deleted: it leaves the store and order history stays intact."
                      : "This removes the product, its variants and its uploaded images for good."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onDelete}>
                    {product.hasOrders ? "Archive" : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </form>
  )
}
