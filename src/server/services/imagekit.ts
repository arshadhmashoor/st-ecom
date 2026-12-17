import "server-only"

/**
 * ImageKit, where admin uploads are stored. Uploads go straight from the browser to ImageKit with
 * a short-lived signature from uploadSignature(); the server only deletes files.
 */

export function imagekitConfig() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY
  const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT
  if (!privateKey || !publicKey || !urlEndpoint) return null
  return { privateKey, publicKey, urlEndpoint: urlEndpoint.replace(/\/+$/, "") }
}

/** Media may point at the bundled sample photos or at files in this store's ImageKit account. */
export function isAllowedMediaUrl(url: string) {
  if (/^\/images\/[a-z0-9/_-]+\.(webp|jpe?g|png|avif)$/i.test(url)) return true
  const config = imagekitConfig()
  return !!config && url.startsWith(`${config.urlEndpoint}/`)
}

/** Deletes uploaded files; a failure is logged, never shown (the file is only orphaned). */
export async function deleteImagekitFiles(fileIds: string[]) {
  const config = imagekitConfig()
  if (!config || fileIds.length === 0) return
  const auth = `Basic ${Buffer.from(`${config.privateKey}:`).toString("base64")}`
  await Promise.all(
    fileIds.map(async (id) => {
      try {
        const res = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: { Authorization: auth },
        })
        if (!res.ok && res.status !== 404) console.error(`[imagekit] delete ${id} failed: ${res.status}`)
      } catch (error) {
        console.error(`[imagekit] delete ${id} failed`, error)
      }
    })
  )
}
