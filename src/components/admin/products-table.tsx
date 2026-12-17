"use client"

import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  CopyIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SearchIcon,
  ArchiveIcon,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import { ProductStatusBadge, StockLevel } from "@/components/admin/status-badges"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { categoryTree } from "@/config/categories"
import { categoryName } from "@/lib/categories"
import { formatDate } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import type { ProductStatus } from "@/lib/types"
import { archiveProduct, duplicateProduct } from "@/server/actions/admin-products"
import type { AdminProductRow } from "@/server/queries/admin"

function SortHeader({ label, dir, onClick, className }: { label: string; dir: false | "asc" | "desc"; onClick: () => void; className?: string }) {
  const Icon = dir === "asc" ? ArrowUpIcon : dir === "desc" ? ArrowDownIcon : ArrowUpDownIcon
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 hover:text-foreground ${className ?? ""}`}>
      {label}
      <Icon className={`size-3.5 ${dir ? "" : "opacity-40"}`} aria-hidden />
      <span className="sr-only">{dir === "asc" ? "sorted ascending" : dir === "desc" ? "sorted descending" : "sortable"}</span>
    </button>
  )
}

function RowActions({ product }: { product: AdminProductRow }) {
  const router = useRouter()
  const [pending, start] = useTransition()

  const run = (work: () => Promise<void>) =>
    start(async () => {
      try {
        await work()
      } catch {
        toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
      }
    })

  const duplicate = () =>
    run(async () => {
      const res = await duplicateProduct({ id: product.id })
      if (!res.ok) return void toast.error("Couldn't duplicate the product", { description: res.error })
      toast.success(`Duplicated “${product.name}” as a draft`, { description: "Its variants start with no stock." })
      router.push(`/admin/products/${res.data.id}`)
    })

  const archive = () =>
    run(async () => {
      const res = await archiveProduct({ id: product.id })
      if (!res.ok) return void toast.error("Couldn't archive the product", { description: res.error })
      toast.success(`Archived “${product.name}”`, { description: "It's hidden from the store. Set it active again from its page." })
    })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Actions for ${product.name}`}>
          {pending ? <Spinner /> : <MoreHorizontalIcon />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/admin/products/${product.id}`}>
            <PencilIcon />
            Edit
          </Link>
        </DropdownMenuItem>
        {product.status === "active" && (
          <DropdownMenuItem asChild>
            <Link href={`/products/${product.slug}`} target="_blank">
              <ExternalLinkIcon />
              View in store
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={duplicate}>
          <CopyIcon />
          Duplicate
        </DropdownMenuItem>
        {product.status !== "archived" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={archive}>
              <ArchiveIcon />
              Archive
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Table v9: features and columns live at module scope so their identity is stable between renders.
const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { text: sortFn_text, basic: sortFn_basic },
})
const helper = createColumnHelper<typeof features, AdminProductRow>()

const columns = helper.columns([
  helper.accessor("name", {
    sortFn: "text",
    header: ({ column }) => (
      <SortHeader label="Product" dir={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />
    ),
    cell: ({ row }) => (
      <Link href={`/admin/products/${row.original.id}`} className="group flex items-center gap-3">
        <Image src={row.original.image} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg bg-muted object-cover" />
        <span className="min-w-0">
          <span className="block max-w-72 truncate font-medium group-hover:underline">{row.original.name}</span>
          <span className="block text-xs text-muted-foreground">{row.original.brand}</span>
        </span>
      </Link>
    ),
    filterFn: (row, _id, value: string) => {
      const q = value.toLowerCase()
      return `${row.original.name} ${row.original.brand} ${row.original.slug}`.toLowerCase().includes(q)
    },
  }),
  helper.accessor("status", {
    header: "Status",
    cell: ({ row }) => <ProductStatusBadge status={row.original.status} />,
    filterFn: (row, _id, value: string) => value === "all" || row.original.status === value,
  }),
  helper.accessor("department", {
    header: "Category",
    cell: ({ row }) => <span className="text-sm text-muted-foreground">{categoryName(row.original.categorySlug)}</span>,
    filterFn: (row, _id, value: string) => value === "all" || row.original.department === value,
  }),
  helper.accessor("priceCents", {
    sortFn: "basic",
    header: ({ column }) => (
      <SortHeader label="Price" className="ml-auto" dir={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />
    ),
    cell: ({ row }) => <div className="text-right tabular-nums">{formatPrice(row.original.priceCents)}</div>,
  }),
  helper.accessor("stock", {
    sortFn: "basic",
    header: ({ column }) => (
      <SortHeader label="Stock" className="ml-auto" dir={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />
    ),
    cell: ({ row }) => (
      <div className="text-right">
        <StockLevel stock={row.original.stock} />
        <p className="text-xs text-muted-foreground">
          {row.original.variantCount} {row.original.variantCount === 1 ? "variant" : "variants"}
        </p>
      </div>
    ),
  }),
  helper.accessor("updatedAt", {
    sortFn: "text",
    header: ({ column }) => (
      <SortHeader label="Added" dir={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />
    ),
    cell: ({ row }) => <span className="text-sm whitespace-nowrap text-muted-foreground">{formatDate(row.original.updatedAt)}</span>,
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActions product={row.original} />,
  }),
])

export function ProductsTable({ rows }: { rows: AdminProductRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "updatedAt", desc: true }])
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [query, setQueryState] = useState("")
  const [status, setStatusState] = useState<ProductStatus | "all">("all")
  const [department, setDepartmentState] = useState("all")
  // Any filter change goes back to the first page.
  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }))
  const setQuery = (v: string) => (setQueryState(v), firstPage())
  const setStatus = (v: ProductStatus | "all") => (setStatusState(v), firstPage())
  const setDepartment = (v: string) => (setDepartmentState(v), firstPage())

  const columnFilters = useMemo(
    () => [
      { id: "name", value: query },
      { id: "status", value: status },
      { id: "department", value: department },
    ],
    [query, status, department]
  )

  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (row) => row.id,
    state: { sorting, columnFilters, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  const count = (s: ProductStatus | "all") => (s === "all" ? rows.length : rows.filter((r) => r.status === s).length)
  const { pageIndex, pageSize } = pagination
  const filtered = table.getFilteredRowModel().rows.length

  return (
    <div className="space-y-4">
      <Tabs value={status} onValueChange={(v) => setStatus(v as ProductStatus | "all")}>
        <TabsList>
          {(["all", "active", "draft", "archived"] as const).map((s) => (
            <TabsTrigger key={s} value={s} className="capitalize">
              {s} <span className="text-muted-foreground tabular-nums">{count(s)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 sm:flex-row">
        <InputGroup className="h-10 sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, brand or slug"
            aria-label="Search products"
          />
        </InputGroup>
        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger className="h-10 w-full sm:w-52" aria-label="Filter by department">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {categoryTree.map((d) => (
              <SelectItem key={d.slug} value={d.slug}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((h) => (
                  <TableHead
                    key={h.id}
                    className={
                      h.column.id === "priceCents" || h.column.id === "stock"
                        ? "text-right"
                        : h.column.id === "department" || h.column.id === "updatedAt"
                          ? "hidden lg:table-cell"
                          : undefined
                    }
                  >
                    {h.isPlaceholder ? null : <table.FlexRender header={h} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cell.column.id === "department" || cell.column.id === "updatedAt" ? "hidden lg:table-cell" : undefined}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filtered === 0 && (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyTitle>No products match</EmptyTitle>
              <EmptyDescription>Try another search, status or department.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {filtered === 0
            ? "0 products"
            : `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, filtered)} of ${filtered} products`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
