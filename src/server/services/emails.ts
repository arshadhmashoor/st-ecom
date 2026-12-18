import "server-only"

import { and, eq, inArray } from "drizzle-orm"
import { Resend } from "resend"

import { siteConfig } from "@/config/site"
import { db, schema, type Tx } from "@/db"
import { formatPrice } from "@/lib/money"

/**
 * Transactional emails. Every message is written to the outbox (email_log), which customers see on
 * their order page and admins on /admin/emails.
 *
 * Delivery goes through Resend's sandbox sender, which only reaches the Resend account owner's
 * inbox (EMAIL_DEV_RECIPIENT). So mail to that address is sent and marked "sent" (or "failed");
 * mail to anyone else stays "logged". The outbox row is written in the same transaction as the
 * order change, and sending happens right after that commits, in the same request: nothing is lost
 * if a send fails, and the admin can retry it from the outbox.
 */

type OrderRef = { id: string; orderNumber: string; email: string; customerName: string; userId: string | null }

type Message = { template: (typeof schema.emailTemplate.enumValues)[number]; subject: string; preview: string }

const first = (name: string) => name.split(" ")[0] || name

export const orderEmails = {
  confirmation: (o: OrderRef & { totalCents: number }): Message => ({
    template: "order-confirmation",
    subject: `Your order ${o.orderNumber} is confirmed`,
    preview: `Thanks, ${first(o.customerName)}! We've received your payment of ${formatPrice(o.totalCents)} and we're getting your order ready.`,
  }),
  shipped: (o: OrderRef, carrier: string, trackingNumber: string): Message => ({
    template: "order-shipped",
    subject: `Order ${o.orderNumber} is on its way`,
    preview: `Good news, ${first(o.customerName)}: your order shipped with ${carrier}. Tracking number ${trackingNumber}.`,
  }),
  delivered: (o: OrderRef): Message => ({
    template: "order-delivered",
    subject: `Order ${o.orderNumber} was delivered`,
    preview: "Your order was delivered. We hope you love it! Reply to this email if anything isn't right.",
  }),
  refunded: (o: OrderRef, amountCents: number, cancelled = false): Message => ({
    template: "order-refunded",
    subject: cancelled ? `Order ${o.orderNumber} was cancelled` : `Refund for order ${o.orderNumber}`,
    preview: `${cancelled ? "Your order was cancelled and " : "We've refunded "}${
      cancelled ? `${formatPrice(amountCents)} was refunded` : formatPrice(amountCents)
    } to your original payment method. It can take 5–10 days to appear.`,
  }),
}

/** Adds an order email to the outbox, inside the caller's transaction. Returns its id for deliverEmails. */
export async function recordOrderEmail(tx: Tx, order: OrderRef, message: Message): Promise<string> {
  const [row] = await tx
    .insert(schema.emailLog)
    .values({
      toAddress: order.email,
      subject: message.subject,
      template: message.template,
      orderId: order.id,
      userId: order.userId,
      status: "logged",
      preview: message.preview,
    })
    .returning({ id: schema.emailLog.id })
  return row.id
}

/* ---------- Delivery ---------- */

/** Resend settings, or null when any is missing (emails then stay "logged"). */
export function emailDelivery() {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  const owner = process.env.EMAIL_DEV_RECIPIENT?.trim()
  if (!apiKey || !from || !owner) return null
  return { apiKey, from, owner }
}

const sameAddress = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

type Outgoing = { to: string; subject: string; html: string; text: string; idempotencyKey?: string }

/** Sends one email through Resend. Errors come back as values, never thrown. */
export async function sendEmail(mail: Outgoing): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const config = emailDelivery()
  if (!config) return { ok: false, error: "Email isn't set up: add RESEND_API_KEY, EMAIL_FROM and EMAIL_DEV_RECIPIENT." }
  try {
    const { data, error } = await new Resend(config.apiKey).emails.send(
      { from: config.from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text },
      mail.idempotencyKey ? { idempotencyKey: mail.idempotencyKey } : undefined
    )
    if (error || !data) return { ok: false, error: error?.message ?? "Resend didn't accept the email." }
    return { ok: true, id: data.id }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Couldn't reach Resend." }
  }
}

/**
 * Sends the given outbox entries that are still "logged" and addressed to the owner's inbox, and
 * marks each "sent" or "failed". Call it after the transaction that recorded them has committed.
 * Returns how many were sent.
 */
export async function deliverEmails(ids: (string | undefined)[]): Promise<number> {
  const config = emailDelivery()
  const wanted = ids.filter((id): id is string => !!id)
  if (!config || wanted.length === 0) return 0

  const rows = await db()
    .select()
    .from(schema.emailLog)
    .where(and(inArray(schema.emailLog.id, wanted), eq(schema.emailLog.status, "logged")))
  let sent = 0
  for (const row of rows) {
    if (!sameAddress(row.toAddress, config.owner)) continue
    const content = await orderEmailContent(row)
    const res = await sendEmail({ to: row.toAddress, ...content, idempotencyKey: `email-log/${row.id}` })
    if (res.ok) sent++
    else console.error(`[email] ${row.id} to the owner's inbox failed: ${res.error}`)
    await db()
      .update(schema.emailLog)
      .set(res.ok ? { status: "sent", providerMessageId: res.id } : { status: "failed" })
      .where(eq(schema.emailLog.id, row.id))
  }
  return sent
}

/* ---------- Content ---------- */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

const absolute = (path: string) => new URL(path, siteConfig.url).toString()

/** Builds an order email from its outbox entry plus the order's current details. */
async function orderEmailContent(row: typeof schema.emailLog.$inferSelect) {
  const order = row.orderId
    ? await db().query.orders.findFirst({
        where: eq(schema.orders.id, row.orderId),
        with: { items: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
      })
    : undefined
  if (!order) return renderEmail({ heading: row.subject, intro: row.preview })

  const method = siteConfig.shipping.options.find((o) => o.id === order.shippingMethod)?.label
  const shipping = method ? `${method} shipping` : "Shipping"
  return renderEmail({
    heading: row.subject,
    intro: row.preview,
    orderNumber: order.orderNumber,
    items: order.items.map((i) => ({
      name: i.productName,
      variant: i.variantName === "Default" ? "" : i.variantName,
      quantity: i.quantity,
      lineCents: i.unitPriceCents * i.quantity,
    })),
    totals: [
      ["Subtotal", formatPrice(order.subtotalCents)],
      [shipping, order.shippingCents ? formatPrice(order.shippingCents) : "Free"],
      ...(order.taxCents ? [["Tax", formatPrice(order.taxCents)] as [string, string]] : []),
      ["Total", formatPrice(order.totalCents)],
    ],
    tracking: row.template === "order-shipped" && order.trackingUrl ? { label: `Track with ${order.carrier}`, url: order.trackingUrl } : undefined,
    cta: {
      label: "View your order",
      url: absolute(
        order.userId
          ? `/account/orders/${order.orderNumber}`
          : `/orders/${order.orderNumber}?token=${encodeURIComponent(order.accessToken)}`
      ),
    },
  })
}

type EmailContent = {
  heading: string
  intro: string
  orderNumber?: string
  items?: { name: string; variant: string; quantity: number; lineCents: number }[]
  totals?: [string, string][]
  tracking?: { label: string; url: string }
  cta?: { label: string; url: string }
  /** The small print under the card. */
  footer?: string
}

const C = { page: "#f5f1ea", card: "#ffffff", ink: "#1c1917", muted: "#78716c", line: "#e7e2d9", gold: "#a07a3c" }
const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"

/** A plain, table-based layout with inline styles, which email clients render consistently. */
export function renderEmail(c: EmailContent): { subject: string; html: string; text: string } {
  const button = (label: string, url: string, primary: boolean) =>
    `<a href="${esc(url)}" style="${font}display:inline-block;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none;${
      primary ? `background:${C.ink};color:#ffffff;` : `background:${C.card};color:${C.ink};border:1px solid ${C.line};`
    }">${esc(label)}</a>`

  const items = c.items?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;border-top:1px solid ${C.line};">${c.items
        .map(
          (i) => `<tr>
  <td style="${font}padding:12px 0;border-bottom:1px solid ${C.line};font-size:14px;color:${C.ink};">${esc(i.name)}${
    i.variant ? `<div style="font-size:12px;color:${C.muted};margin-top:2px;">${esc(i.variant)}</div>` : ""
  }</td>
  <td style="${font}padding:12px 0 12px 12px;border-bottom:1px solid ${C.line};font-size:13px;color:${C.muted};white-space:nowrap;" align="right">× ${i.quantity}</td>
  <td style="${font}padding:12px 0 12px 16px;border-bottom:1px solid ${C.line};font-size:14px;color:${C.ink};white-space:nowrap;" align="right">${formatPrice(i.lineCents)}</td>
</tr>`
        )
        .join("")}</table>`
    : ""

  const totals = c.totals?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">${c.totals
        .map(([label, value], n, all) => {
          const last = n === all.length - 1
          const style = `${font}padding:4px 0;font-size:${last ? 15 : 13}px;color:${last ? C.ink : C.muted};${last ? "font-weight:600;" : ""}`
          return `<tr><td style="${style}">${esc(label)}</td><td style="${style}" align="right">${esc(value)}</td></tr>`
        })
        .join("")}</table>`
    : ""

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(c.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 4px 20px;${font}font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:${C.gold};font-weight:600;">${esc(siteConfig.name)}</td></tr>
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:16px;padding:32px;">
        <h1 style="${font}margin:0 0 12px;font-size:22px;line-height:1.3;color:${C.ink};font-weight:600;">${esc(c.heading)}</h1>
        <p style="${font}margin:0;font-size:15px;line-height:1.6;color:${C.ink};">${esc(c.intro)}</p>
        ${c.orderNumber ? `<p style="${font}margin:16px 0 0;font-size:13px;color:${C.muted};">Order <strong style="color:${C.ink};">${esc(c.orderNumber)}</strong></p>` : ""}
        ${items}${totals}
        ${c.cta || c.tracking ? `<div style="margin-top:28px;">${c.cta ? button(c.cta.label, c.cta.url, true) : ""}${c.tracking ? `&nbsp;&nbsp;${button(c.tracking.label, c.tracking.url, false)}` : ""}</div>` : ""}
      </td></tr>
      <tr><td style="${font}padding:20px 4px 0;font-size:12px;line-height:1.6;color:${C.muted};">
        ${esc(c.footer ?? `You're getting this email about your order at ${siteConfig.name}.`)} <a href="${esc(siteConfig.url)}" style="color:${C.muted};">${esc(siteConfig.url.replace(/^https?:\/\//, ""))}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`

  const text = [
    c.heading,
    "",
    c.intro,
    c.orderNumber ? `\nOrder ${c.orderNumber}` : "",
    ...(c.items ?? []).map((i) => `- ${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity}: ${formatPrice(i.lineCents)}`),
    ...(c.totals ?? []).map(([label, value]) => `${label}: ${value}`),
    c.tracking ? `\n${c.tracking.label}: ${c.tracking.url}` : "",
    c.cta ? `\n${c.cta.label}: ${c.cta.url}` : "",
    `\n${siteConfig.name} · ${siteConfig.url}`,
  ]
    .filter((line) => line !== "")
    .join("\n")

  return { subject: c.heading, html, text }
}
