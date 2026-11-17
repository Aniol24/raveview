"use client"

import type React from "react"
import { useState, useTransition } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react"
import { login, register } from "@/lib/actions"
import { Logo } from "@/components/logo"
import { PasskeyButton } from "@/components/passkey-button"
import { Segmented } from "@/components/segmented"
import { cn } from "@/lib/utils"
import wallpaper from "@/public/img/wallpaper.jpg"

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Escribe tu contraseña"),
})

const registerSchema = z
  .object({
    display_name: z.string().trim().min(2, "Mínimo 2 caracteres"),
    email: z.string().email("Email inválido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, { message: "Las contraseñas no coinciden", path: ["confirm_password"] })

type Tab = "login" | "register"

const EASE = [0.22, 1, 0.36, 1] as const

function nextPathFromUrl(fallback: string) {
  const r = new URLSearchParams(window.location.search).get("redirectedFrom")
  return r && r.startsWith("/") && !r.startsWith("//") ? r : fallback
}

export function AuthForm({ googleEnabled, initialError, next }: { googleEnabled: boolean; initialError: string | null; next: string }) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("login")
  const [dir, setDir] = useState(1)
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

  const switchTo = (t: Tab) => {
    if (t === tab) return
    setDir(t === "register" ? 1 : -1)
    setErr(null)
    // Lleva el email escrito de un formulario al otro
    if (t === "register" && fLogin.getValues("email")) fReg.setValue("email", fLogin.getValues("email"))
    if (t === "login" && fReg.getValues("email")) fLogin.setValue("email", fReg.getValues("email"))
    setTab(t)
  }

  const done = () => {
    router.push(nextPathFromUrl(next))
    router.refresh()
  }

  const onLogin = (v: z.infer<typeof loginSchema>) =>
    startTransition(async () => {
      setErr(null)
      const { error } = await login(v.email, v.password)
      if (error) return setErr(error)
      done()
    })

  const onRegister = (v: z.infer<typeof registerSchema>) =>
    startTransition(async () => {
      setErr(null)
      const { error } = await register(v.email, v.password, v.display_name)
      if (error) return setErr(error)
      done()
    })

  const regPassword = fReg.watch("password")

  return (
    <div className="grid min-h-[100dvh] items-start lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="relative hidden h-[100dvh] overflow-hidden border-r border-border lg:sticky lg:top-0 lg:block">
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
        >
          <Image src={wallpaper} alt="" fill priority sizes="50vw" className="object-cover grayscale contrast-125" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-background/85 via-background/30 to-background" />
        <div className="absolute inset-0 flex flex-col justify-between p-10">
          <Link href="/" aria-label="Raveview, inicio" className="w-fit">
            <Logo />
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          >
            <p className="max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.035em]">
              Los sets que te han marcado, en un solo sitio.
            </p>
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-white/70">
              Puntúa del 1 al 10, apunta si estabas en la pista y descubre qué escuchan tus amigos.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Formulario */}
      <div className="flex min-h-[100dvh] flex-col px-[clamp(20px,6vw,64px)] py-8">
        <Link href="/" className="w-fit lg:hidden" aria-label="Raveview, inicio">
          <Logo />
        </Link>

        <motion.div
          className="mx-auto flex w-full max-w-sm flex-1 flex-col pb-12 pt-[6vh] lg:pt-[12vh]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          {/* Título que cambia con la pestaña */}
          <div className="relative h-[68px] overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.div
                key={tab}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ opacity: 0, y: d * 14 }),
                  center: { opacity: 1, y: 0 },
                  exit: (d: number) => ({ opacity: 0, y: d * -14 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.32, ease: EASE }}
              >
                <h1 className="text-2xl font-semibold tracking-[-0.03em]">
                  {tab === "login" ? "Entra en tu cuenta" : "Crea tu cuenta"}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {tab === "login" ? "Bienvenido de vuelta." : "Gratis. Tardas menos de un minuto."}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 space-y-2.5">
            {googleEnabled ? (
              <a
                href={`/api/auth/google?next=${encodeURIComponent(next)}`}
                className="press flex h-11 w-full items-center justify-center gap-3 rounded-lg bg-white text-[15px] font-medium text-[#1f1f1f] hover:bg-white/90"
              >
                <GoogleIcon /> Continuar con Google
              </a>
            ) : null}
            <PasskeyButton onError={setErr} onSuccess={done} />
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-ash">
            <span className="h-px flex-1 bg-border" /> o con tu email <span className="h-px flex-1 bg-border" />
          </div>

          <Segmented
            size="md"
            value={tab}
            onChange={switchTo}
            label="Entrar o crear cuenta"
            options={[
              { value: "login", label: "Entrar" },
              { value: "register", label: "Crear cuenta" },
            ]}
          />

          {/* Formularios: se deslazan en la dirección del cambio y la altura se ajusta sola */}
          <motion.div layout transition={{ duration: 0.35, ease: EASE }} className="relative mt-6">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.div
                key={tab}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ opacity: 0, x: d * 28, filter: "blur(4px)" }),
                  center: { opacity: 1, x: 0, filter: "blur(0px)" },
                  exit: (d: number) => ({ opacity: 0, x: d * -28, filter: "blur(4px)" }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.34, ease: EASE }}
              >
                {tab === "login" ? (
                  <form className="space-y-4" onSubmit={fLogin.handleSubmit(onLogin)} noValidate>
                    <Stagger>
                      <Field id="email" label="Email" error={fLogin.formState.errors.email?.message}>
                        <input id="email" type="email" autoComplete="username webauthn" placeholder="tu@email.com" className={inputCls} {...fLogin.register("email")} />
                      </Field>
                      <Field id="password" label="Contraseña" error={fLogin.formState.errors.password?.message}>
                        <PasswordInput id="password" autoComplete="current-password" {...fLogin.register("password")} />
                      </Field>
                    </Stagger>
                    <ErrorBox error={err} />
                    <Submit pending={isPending}>Entrar</Submit>
                  </form>
                ) : (
                  <form className="space-y-4" onSubmit={fReg.handleSubmit(onRegister)} noValidate>
                    <Stagger>
                      <Field id="display_name" label="Nombre público" hint="Así te verán los demás." error={fReg.formState.errors.display_name?.message}>
                        <input id="display_name" autoComplete="nickname" className={inputCls} {...fReg.register("display_name")} />
                      </Field>
                      <Field id="email_reg" label="Email" error={fReg.formState.errors.email?.message}>
                        <input id="email_reg" type="email" autoComplete="email" placeholder="tu@email.com" className={inputCls} {...fReg.register("email")} />
                      </Field>
                      <Field id="password_reg" label="Contraseña" error={fReg.formState.errors.password?.message}>
                        <PasswordInput id="password_reg" autoComplete="new-password" {...fReg.register("password")} />
                        <Strength value={regPassword} />
                      </Field>
                      <Field id="confirm_password_reg" label="Repite la contraseña" error={fReg.formState.errors.confirm_password?.message}>
                        <PasswordInput id="confirm_password_reg" autoComplete="new-password" {...fReg.register("confirm_password")} />
                      </Field>
                    </Stagger>
                    <ErrorBox error={err} />
                    <Submit pending={isPending}>Crear cuenta</Submit>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}

/* ───────── Piezas ───────── */

const inputCls =
  "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-[15px] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ash focus:border-white/25 focus:ring-2 focus:ring-ring aria-[invalid=true]:border-destructive/50"

function Stagger({ children }: { children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children]
  return (
    <>
      {items.map((c, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 + i * 0.05, ease: EASE }}
        >
          {c}
        </motion.div>
      ))}
    </>
  )
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm text-muted-foreground">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="e"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="text-sm text-destructive"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p key="h" initial={false} className="text-xs text-ash">
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={cn(inputCls, "pr-11")} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ash transition-colors hover:text-foreground"
        aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
        tabIndex={-1}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={show ? "h" : "s"} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.15 }}>
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  )
}

function strength(pw: string) {
  if (!pw) return 0
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(4, Math.max(1, s - (pw.length < 8 ? 1 : 0)))
}

function Strength({ value }: { value: string }) {
  const s = strength(value)
  const labels = ["", "Débil", "Aceptable", "Buena", "Muy buena"]
  const colors = ["", "bg-destructive", "bg-amber-400", "bg-primary/80", "bg-primary"]
  return (
    <AnimatePresence initial={false}>
      {value ? (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="flex items-center gap-3 pt-1"
        >
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className="h-1 overflow-hidden rounded-full bg-white/[0.08]">
                <motion.span
                  className={cn("block h-full rounded-full", colors[s])}
                  initial={false}
                  animate={{ scaleX: i <= s ? 1 : 0 }}
                  style={{ originX: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                />
              </span>
            ))}
          </div>
          <span className="w-20 text-right text-xs text-muted-foreground">{labels[s]}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function ErrorBox({ error }: { error: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {error ? (
        <motion.div
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="press relative flex h-11 w-full items-center justify-center overflow-hidden rounded-lg bg-primary text-[15px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={pending ? "p" : "i"}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-2"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
        </motion.span>
      </AnimatePresence>
    </button>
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
