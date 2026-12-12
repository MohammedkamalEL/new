"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { loginWithDigitalId } from "@/actions/auth";
import { Icon, type IconName } from "./icons";
import { SudaPassPanel } from "./SudaPassPanel";
import { Alert, Field, inputClass } from "./ui";

type Role = "OFFICER" | "ADMIN" | "CITIZEN";

const tabs: { role: Role; title: string; desc: string; icon: IconName }[] = [
  { role: "OFFICER", title: "رجل المرور", desc: "البطاقة العسكرية الرقمية", icon: "idCard" },
  { role: "ADMIN", title: "الإدارة", desc: "بصمة الوجه", icon: "scanFace" },
  { role: "CITIZEN", title: "المواطن", desc: "رقم المركبة + رمز التحقق · أو SudaPass", icon: "user" },
];

const btn =
  "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60";

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btn}>
      {pending ? "جارٍ التحقق…" : children}
    </button>
  );
}

/** بطاقة الضابط: رقم عسكري + PIN + مسح ليزر قصير */
function OfficerPanel() {
  const form = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState("");
  const [pin, setPin] = useState("");
  const [scanning, setScanning] = useState(false);

  const go = () => {
    if (!card.trim() || !pin.trim() || scanning) return;
    setScanning(true);
    setTimeout(() => form.current?.closest("form")?.requestSubmit(), 1000);
  };

  return (
    <div ref={form} className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-700 p-5 text-emerald-50 shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-xs text-emerald-200">الهوية العسكرية الرقمية</span>
          <Icon name="idCard" className="size-6 text-emerald-200" />
        </div>
        <p className="mt-6 text-xl font-bold tabular-nums tracking-widest" dir="ltr">
          {card.trim() ? card.trim().toUpperCase() : "MIL-••••"}
        </p>
        {scanning && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 animate-[scan_1s_ease-in-out_infinite] bg-emerald-300 shadow-[0_0_16px_4px_rgba(110,231,183,0.8)]"
          />
        )}
      </div>

      <div className="flex gap-2 text-sm">
        <span className="text-zinc-500">تعبئة سريعة:</span>
        {["MIL-1001", "MIL-1002"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCard(c);
              setPin("1234");
            }}
            className="rounded-full bg-emerald-50 px-3 py-0.5 font-semibold tabular-nums text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100"
          >
            {c.slice(4)}
          </button>
        ))}
      </div>

      <Field label="الرقم العسكري">
        <input name="card" dir="ltr" required value={card} onChange={(e) => setCard(e.target.value)} placeholder="MIL-1001" className={inputClass} />
      </Field>
      <Field label="الرقم السري (PIN)">
        <input name="pin" dir="ltr" required type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" className={inputClass} />
      </Field>
      <button type="button" onClick={go} disabled={scanning} className={btn}>
        <Icon name="scanFace" className="size-5" />
        {scanning ? "جارٍ مسح البطاقة…" : "مسح البطاقة والدخول"}
      </button>
    </div>
  );
}

/** بصمة الوجه: كاميرا حقيقية + شبكة تحليل + بديل بدون كاميرا */
function AdminPanel() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const formEl = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<"idle" | "on" | "off">("idle");
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [ok, setOk] = useState(false);

  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      setCamera("off");
    } else {
      media
        .getUserMedia({ video: { facingMode: "user" } })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) video.current.srcObject = s;
        setCamera("on");
      })
        .catch(() => !cancelled && setCamera("off"));
    }
    return () => {
      cancelled = true;
      stopCamera();
      if (timer.current) clearInterval(timer.current);
    };
  }, [stopCamera]);

  const start = () => {
    if (running || ok) return;
    setRunning(true);
    let p = 0;
    timer.current = setInterval(() => {
      p += 4;
      setProgress(Math.min(p, 100));
      if (p >= 100) {
        if (timer.current) clearInterval(timer.current);
        stopCamera();
        setOk(true);
        setTimeout(() => formEl.current?.closest("form")?.requestSubmit(), 500);
      }
    }, 90);
  };

  return (
    <div ref={formEl} className="space-y-4 text-center">
      <input type="hidden" name="biometric" value={ok ? "ok" : ""} />
      <div className="relative mx-auto size-56 overflow-hidden rounded-full border-4 border-emerald-700 bg-zinc-900 shadow-lg">
        <video ref={video} autoPlay playsInline muted className="size-full -scale-x-100 object-cover" />
        {camera !== "on" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-emerald-100">
            <Icon name="camera" className="size-10" />
            <span className="px-6 text-xs">{camera === "idle" ? "جارٍ تشغيل الكاميرا…" : "الكاميرا غير متاحة"}</span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(rgba(110,231,183,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(110,231,183,.35) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {ok && (
          <div className="absolute inset-0 flex items-center justify-center bg-emerald-700/70 text-white">
            <Icon name="shieldCheck" className="size-16" />
          </div>
        )}
      </div>

      <div className="mx-auto max-w-xs">
        <div className="h-2 overflow-hidden rounded-full bg-zinc-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-emerald-600 transition-[width]" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-1 text-sm tabular-nums text-zinc-600">{ok ? "تمت المطابقة" : `${progress}%`}</p>
      </div>

      {camera === "on" && (
        <button type="button" onClick={start} disabled={running} className={btn}>
          <Icon name="scanFace" className="size-5" />
          {running ? "جارٍ المطابقة…" : "ابدأ مطابقة الوجه"}
        </button>
      )}
      <button
        type="button"
        onClick={start}
        disabled={running}
        className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50 disabled:opacity-60"
      >
        محاكاة المطابقة البيومترية بدون كاميرا
      </button>
    </div>
  );
}

/** المواطن: رقم المركبة ثم رمز التحقق */
function CitizenPanel() {
  const [plate, setPlate] = useState("");
  const [step, setStep] = useState<1 | 2>(1);

  return (
    <div className="space-y-4">
      {step === 1 ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-zinc-500">تعبئة سريعة:</span>
            {["خ1234", "ب5678"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlate(p)}
                className="rounded-full bg-sky-50 px-3 py-0.5 font-semibold text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100"
              >
                {p}
              </button>
            ))}
          </div>
          <Field label="رقم المركبة / الهوية">
            <input name="plate" required value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="مثال: خ 1234" className={inputClass} />
          </Field>
          <button type="button" onClick={() => plate.trim() && setStep(2)} className={btn}>
            إرسال رمز التحقق
          </button>
        </>
      ) : (
        <>
          <input type="hidden" name="plate" value={plate} />
          <Alert tone="info">رمز التحقق التجريبي المرسل لهاتفك هو: <b className="tabular-nums">0000</b></Alert>
          <Field label="رمز التحقق">
            <input name="otp" required autoFocus inputMode="numeric" maxLength={4} dir="ltr" placeholder="0000" className={`${inputClass} text-center text-xl tracking-[0.5em]`} />
          </Field>
          <Submit>تأكيد الدخول</Submit>
          <button type="button" onClick={() => setStep(1)} className="w-full text-sm font-semibold text-zinc-500 hover:underline">
            تغيير رقم المركبة
          </button>
        </>
      )}
    </div>
  );
}

export function DigitalIdGate({
  initialRole,
  next,
  error,
  sudapassQr,
}: {
  initialRole: Role;
  next: string;
  error?: "invalid" | "unauthorized" | "forbidden";
  /** رمز QR التجريبي لـ SudaPass (SVG مولَّد على الخادم) */
  sudapassQr: string;
}) {
  const [role, setRole] = useState<Role>(initialRole);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="grid grid-cols-3 gap-2" role="tablist">
        {tabs.map((t) => {
          const active = t.role === role;
          return (
            <button
              key={t.role}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRole(t.role)}
              className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition ${
                active
                  ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-300"
              }`}
            >
              <Icon name={t.icon} className="size-6" />
              <span className="text-sm font-bold">{t.title}</span>
              <span className="hidden text-xs sm:block">{t.desc}</span>
            </button>
          );
        })}
      </div>

      {error === "invalid" && <Alert tone="error">بيانات التحقق غير صحيحة. حاول مرة أخرى.</Alert>}
      {(error === "unauthorized" || error === "forbidden") && (
        <Alert tone="warn">هذه الصفحة تتطلب هوية موثّقة بصلاحية مناسبة.</Alert>
      )}

      <form action={loginWithDigitalId} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <input type="hidden" name="role" value={role} />
        <input type="hidden" name="next" value={next} />
        {/* key: يعيد ضبط حالة اللوحة عند تبديل الدور (وإيقاف الكاميرا) */}
        {role === "OFFICER" && <OfficerPanel key="o" />}
        {role === "ADMIN" && <AdminPanel key="a" />}
        {role === "CITIZEN" && <CitizenPanel key="c" />}
      </form>

      {role === "CITIZEN" && (
        <section aria-label="الدخول عبر SudaPass" className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 text-center text-base font-bold text-sky-950">أو ادخل سريعاً عبر SudaPass</h2>
          <SudaPassPanel qrSvg={sudapassQr} next={next} />
        </section>
      )}

      <p className="text-center text-xs text-zinc-500">نظام تجريبي: جميع بيانات الدخول وهمية ولا يتم حفظ أي صورة.</p>
    </div>
  );
}
