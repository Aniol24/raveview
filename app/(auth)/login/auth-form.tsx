"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { login, register } from "@/lib/actions"

import type React from "react"
import Image from "next/image"
import Link from "next/link"
import { Logo } from "@/components/logo"
import { PasskeyButton } from "@/components/passkey-button"
import wallpaper from "@/public/img/wallpaper.jpg"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
})

const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
  confirm_password: z.string().min(8, "Mínimo 8 caracteres"),
  display_name: z.string().min(2, "Mínimo 2 caracteres"),
}).refine((data) => data.password === data.confirm_password, {
  message: "Las contraseñas no coinciden",
  path: ["confirm_password"],
})

function nextPath() {
  const r = new URLSearchParams(window.location.search).get("redirectedFrom")
  return r && r.startsWith("/") && !r.startsWith("//") ? r : "/"
}

export function AuthForm({ googleEnabled, initialError, next }: { googleEnabled: boolean; initialError: string | null; next: string }) {
  const router = useRouter()
  const [tab, setTab] = useState<"login" | "register">("login")
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(initialError)

  const fLogin = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const fReg = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirm_password: "", display_name: "" },
  })

  const onLogin = (v: z.infer<typeof loginSchema>) =>
    startTransition(async () => {
      setErr(null)
      const { error } = await login(v.email, v.password)
      if (error) {
        setErr(error)
        return
      }
      router.push(nextPath())
      router.refresh()
    })

  const onRegister = (v: z.infer<typeof registerSchema>) =>
    startTransition(async () => {
      setErr(null)
      const { error } = await register(v.email, v.password, v.display_name)
      if (error) {
        setErr(error)
        return
      }
      router.push(nextPath())
      router.refresh()
    })

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="relative hidden overflow-hidden border-r border-border lg:block">
        <Image src={wallpaper} alt="" fill priority sizes="50vw" className="object-cover grayscale contrast-125" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/85 via-background/30 to-background" />
        <div className="absolute inset-0 flex flex-col justify-between p-10">
          <Link href="/" aria-label="Raveview, inicio">
            <Logo />
          </Link>
          <div>
            <p className="max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.035em]">
              Los sets que te han marcado, en un solo sitio.
            </p>
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-white/70">
              Puntúa del 1 al 10, apunta si estabas en la pista y descubre qué escuchan tus amigos.
            </p>
          </div>
        </div>
      </div>

      {/* Formulario */}
      <div className="flex flex-col px-[clamp(20px,6vw,64px)] py-8">
        <Link href="/" className="lg:hidden" aria-label="Raveview, inicio">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {tab === "login" ? "Entra en tu cuenta" : "Crea tu cuenta"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {tab === "login" ? "¿Aún no tienes cuenta? " : "¿Ya tienes cuenta? "}
            <button
              type="button"
              onClick={() => {
                setErr(null)
                setTab(tab === "login" ? "register" : "login")
              }}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {tab === "login" ? "Regístrate" : "Entra"}
            </button>
          </p>

          <div className="mt-8 space-y-2.5">
            {googleEnabled ? (
              <a
                href={`/api/auth/google?next=${encodeURIComponent(next)}`}
                className="flex h-11 w-full items-center justify-center gap-3 rounded-lg bg-white text-[15px] font-medium text-[#1f1f1f] transition hover:bg-white/90 active:translate-y-px"
              >
                <GoogleIcon /> Continuar con Google
              </a>
            ) : null}
            <PasskeyButton onError={setErr} onSuccess={() => { router.push(nextPath()); router.refresh() }} />
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-ash">
            <span className="h-px flex-1 bg-border" /> o con tu email <span className="h-px flex-1 bg-border" />
          </div>

          <Tabs value={tab} onValueChange={(v) => { setErr(null); setTab(v as any) }} >
            <TabsList className="grid h-10 w-full grid-cols-2 rounded-lg bg-card p-1">
              <TabsTrigger value="login" className="rounded-md">Entrar</TabsTrigger>
              <TabsTrigger value="register" className="rounded-md">Crear cuenta</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-6">
              <form className="space-y-5" onSubmit={fLogin.handleSubmit(onLogin)} noValidate>
                <Field id="email" label="Email" error={fLogin.formState.errors.email?.message}>
                  <Input id="email" type="email" autoComplete="email" placeholder="tu@email.com" className={inputCls} {...fLogin.register("email")} />
                </Field>
                <Field id="password" label="Contraseña" error={fLogin.formState.errors.password?.message}>
                  <Input id="password" type="password" autoComplete="current-password" className={inputCls} {...fLogin.register("password")} />
                </Field>
                {err && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
                <Button className="h-11 w-full rounded-lg text-[15px]" type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Entrar
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register" className="mt-6">
              <form className="space-y-5" onSubmit={fReg.handleSubmit(onRegister)} noValidate>
                <Field id="display_name" label="Nombre público" hint="Así te verán los demás." error={fReg.formState.errors.display_name?.message}>
                  <Input id="display_name" autoComplete="nickname" className={inputCls} {...fReg.register("display_name")} />
                </Field>
                <Field id="email_reg" label="Email" error={fReg.formState.errors.email?.message}>
                  <Input id="email_reg" type="email" autoComplete="email" placeholder="tu@email.com" className={inputCls} {...fReg.register("email")} />
                </Field>
                <Field id="password_reg" label="Contraseña" hint="Mínimo 8 caracteres." error={fReg.formState.errors.password?.message}>
                  <Input id="password_reg" type="password" autoComplete="new-password" className={inputCls} {...fReg.register("password")} />
                </Field>
                <Field id="confirm_password_reg" label="Repite la contraseña" error={fReg.formState.errors.confirm_password?.message}>
                  <Input id="confirm_password_reg" type="password" autoComplete="new-password" className={inputCls} {...fReg.register("confirm_password")} />
                </Field>
                {err && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
                <Button className="h-11 w-full rounded-lg text-[15px]" type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Crear cuenta
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

const inputCls = "h-11 rounded-lg bg-card text-[15px]"

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-normal text-muted-foreground">{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : hint ? <p className="text-xs text-ash">{hint}</p> : null}
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}
