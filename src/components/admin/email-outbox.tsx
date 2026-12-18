"use client"

import { CircleCheckIcon, CircleXIcon, FileTextIcon, RotateCwIcon, SearchIcon } from "lucide-react"
import Link from "next/link"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDateTime } from "@/lib/format"
import type { EmailLogEntry, EmailTemplate } from "@/lib/types"
import { retryEmail } from "@/server/actions/admin-emails"

const PAGE = 15
const templateLabel: Record<EmailTemplate, string> = {
  "order-confirmation": "Order confirmation",
  "order-shipped": "Shipped",
  "order-delivered": "Delivered",
  "order-refunded": "Refund",
  "password-reset": "Password reset",
}
const statusInfo = {
  sent: { label: "Delivered", icon: CircleCheckIcon, className: "text-success" },
  logged: { label: "Logged", icon: FileTextIcon, className: "text-muted-foreground" },
  failed: { label: "Failed", icon: CircleXIcon, className: "text-destructive" },
} as const

function EmailPreview({ email }: { email: EmailLogEntry }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[oklch(0.985_0.004_85)]">
      <div className="dark bg-background px-6 py-5 text-center">
        <p className="text-gold font-display text-lg font-semibold tracking-[0.1em] uppercase">Ceylon Royal</p>
        <p className="text-[0.6rem] tracking-[0.42em] text-foreground/70 uppercase">Mobile</p>
      </div>
      <div className="space-y-4 px-6 py-6 text-sm leading-relaxed">
        <p className="font-serif text-xl">{email.subject}</p>
        <p className="text-muted-foreground">{email.preview}</p>
        {email.orderNumber && (
          <p>
            <span className="inline-block rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
              View order {email.orderNumber}
            </span>
          </p>
        )}
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          Ceylon Royal Mobile · Phones &amp; accessories · This is a demo store; no real orders are placed.
        </p>
      </div>
    </div>
  )
}

function RetryButton({ email }: { email: EmailLogEntry }) {
  const [pending, start] = useTransition()
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          try {
            const res = await retryEmail({ id: email.id })
            if (res.ok)
              toast.success(res.data.sent ? `Sent again to ${email.to}` : `Queued again for ${email.to}`, {
                description: res.data.sent ? "Check that inbox; it's also at the top of the outbox." : "It's at the top of the outbox.",
              })
            else toast.error("Couldn't retry the email", { description: res.error })
          } catch {
            toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
          }
        })
      }
    >
      {pending ? <Spinner data-icon="inline-start" /> : <RotateCwIcon data-icon="inline-start" />}
      Retry
    </Button>
  )
}

export function EmailOutbox({ emails }: { emails: EmailLogEntry[] }) {
  const [status, setStatus] = useState<"all" | EmailLogEntry["status"]>("all")
  const [template, setTemplate] = useState<"all" | EmailTemplate>("all")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<EmailLogEntry | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return emails.filter(
      (e) =>
        (status === "all" || e.status === status) &&
        (template === "all" || e.template === template) &&
        (!q || `${e.to} ${e.subject} ${e.orderNumber ?? ""}`.toLowerCase().includes(q))
    )
  }, [emails, status, template, query])

  const count = (s: "all" | EmailLogEntry["status"]) => (s === "all" ? emails.length : emails.filter((e) => e.status === s).length)
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE))
  const current = Math.min(page, pageCount - 1)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={status} onValueChange={(v) => (setStatus(v as typeof status), setPage(0))}>
          <TabsList>
            {(["all", "sent", "logged", "failed"] as const).map((s) => (
              <TabsTrigger key={s} value={s}>
                {s === "all" ? "All" : statusInfo[s].label} <span className="text-muted-foreground tabular-nums">{count(s)}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <InputGroup className="h-10 lg:w-72">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => (setQuery(e.target.value), setPage(0))}
              placeholder="Recipient, subject or order"
              aria-label="Search emails"
            />
          </InputGroup>
          <Select value={template} onValueChange={(v) => (setTemplate(v as typeof template), setPage(0))}>
            <SelectTrigger className="h-10 w-44" aria-label="Filter by template">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All templates</SelectItem>
              {Object.entries(templateLabel).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Email</TableHead>
              <TableHead className="hidden md:table-cell">Template</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Sent</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.slice(current * PAGE, (current + 1) * PAGE).map((e) => {
              const s = statusInfo[e.status]
              return (
                <TableRow key={e.id}>
                  <TableCell>
                    <p className="max-w-80 truncate text-sm font-medium">{e.subject}</p>
                    <p className="max-w-80 truncate text-xs text-muted-foreground">
                      To {e.to}
                      {e.orderNumber && (
                        <>
                          {" · "}
                          <Link href={`/admin/orders?q=${e.orderNumber}`} className="hover:text-foreground hover:underline">
                            {e.orderNumber}
                          </Link>
                        </>
                      )}
                    </p>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{templateLabel[e.template]}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center gap-1 text-sm font-medium ${s.className}`}>
                      <s.icon className="size-3.5" aria-hidden />
                      {s.label}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-sm whitespace-nowrap text-muted-foreground lg:table-cell">
                    {formatDateTime(e.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {e.status === "failed" && <RetryButton email={e} />}
                      <Button variant="outline" size="sm" onClick={() => setOpen(e)}>
                        Preview
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {visible.length === 0 && (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyTitle>No emails match</EmptyTitle>
              <EmptyDescription>Try another status, template or search.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {visible.length} {visible.length === 1 ? "email" : "emails"}
          {pageCount > 1 && ` · page ${current + 1} of ${pageCount}`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
            Next
          </Button>
        </div>
      </div>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-lg">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-sans text-base">{templateLabel[open.template]} email</DialogTitle>
                <DialogDescription>
                  To {open.to} · {formatDateTime(open.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <EmailPreview email={open} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
