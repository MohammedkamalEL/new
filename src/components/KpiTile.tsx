import { AnimatedCounter } from "./motion/AnimatedCounter";
import { Icon, type IconName } from "./icons";

const tones = {
  zinc: "bg-zinc-100 text-zinc-700",
  emerald: "bg-emerald-100 text-emerald-700",
  rose: "bg-rose-100 text-rose-700",
  amber: "bg-amber-100 text-amber-700",
  sky: "bg-sky-100 text-sky-700",
} as const;

export function KpiTile({
  label,
  value,
  icon,
  tone = "zinc",
  format = "number",
}: {
  label: string;
  value: number;
  icon: IconName;
  tone?: keyof typeof tones;
  format?: "number" | "money";
}) {
  return (
    <div
      data-stagger-item
      className="rounded-2xl border border-zinc-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        <span className={`flex size-9 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon name={icon} className="size-5" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold text-zinc-900 sm:text-3xl">
        <AnimatedCounter value={value} format={format} />
      </p>
    </div>
  );
}
