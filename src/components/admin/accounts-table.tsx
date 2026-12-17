import { MailIcon, ShieldIcon } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate, initials } from "@/lib/format"
import type { AccountRow, SignInMethod } from "@/server/queries/accounts"

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-3">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}

const methodLabel: Record<SignInMethod, React.ReactNode> = {
  google: (
    <>
      <GoogleMark /> Google
    </>
  ),
  email: (
    <>
      <MailIcon className="size-3" aria-hidden /> Email
    </>
  ),
}

/** Real accounts from Neon Auth. Read-only for now: orders and spend arrive with checkout. */
export function AccountsTable({ rows }: { rows: AccountRow[] }) {
  if (rows.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed border-border py-12">
        <EmptyHeader>
          <EmptyTitle>No accounts yet</EmptyTitle>
          <EmptyDescription>People who sign up on the store appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Account</TableHead>
            <TableHead>Signs in with</TableHead>
            <TableHead className="hidden md:table-cell">Email</TableHead>
            <TableHead className="hidden sm:table-cell">Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((a) => (
            <TableRow key={a.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="size-9">
                    {a.image && <AvatarImage src={a.image} alt="" referrerPolicy="no-referrer" />}
                    <AvatarFallback className="bg-secondary text-xs">{initials(a.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <span className="max-w-48 truncate">{a.name}</span>
                      {a.role === "admin" && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-brand/10 px-1.5 py-px text-[0.65rem] font-medium text-brand">
                          <ShieldIcon className="size-2.5" aria-hidden />
                          Admin
                        </span>
                      )}
                    </p>
                    <p className="max-w-56 truncate text-xs text-muted-foreground">{a.email}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  {a.signIn.map((m) => (
                    <Badge key={m} variant="outline" className="gap-1 font-normal">
                      {methodLabel[m]}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                {a.emailVerified ? "Verified" : "Not verified"}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{formatDate(a.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
