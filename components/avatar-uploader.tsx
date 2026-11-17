"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"           
import { toast } from "sonner"
import { uploadAvatar } from "@/lib/actions"
import { Camera } from "lucide-react"
import { UserAvatar } from "@/components/user-avatar"

const MAX_FILE_SIZE_BYTES = 300 * 1024 

export function AvatarUploader({
  currentAvatarUrl,
  displayName,
}: {
  currentAvatarUrl?: string | null
  displayName?: string
}) {
  const router = useRouter()   
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
                       


  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Solo imágenes")
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("La imagen es demasiado grande (máx 300 KB).")
      return
    }

    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const { error } = await uploadAvatar(fd)
      if (error) {
        toast.error(error)
        return
      }
      toast.success("Foto actualizada")
      router.refresh()
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  function openFilePicker() {
    if (uploading) return
    fileInputRef.current?.click()
  }

  return (
    <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
      <UserAvatar name={displayName} src={currentAvatarUrl} className="h-full w-full text-xl" />
      <button
        type="button"
        onClick={openFilePicker}
        className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-0"
        aria-label="Cambiar foto de perfil"
      >
        <span className="text-xs font-medium text-white">{uploading ? "Subiendo…" : "Cambiar"}</span>
      </button>
      <button
        type="button"
        onClick={openFilePicker}
        className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-md transition-colors hover:text-foreground"
        aria-label="Cambiar foto de perfil"
      >
        <Camera className="h-4 w-4" />
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleUpload}
        className="hidden"
      />
    </div>
  )
}
