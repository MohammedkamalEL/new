import { PageTransition } from "@/components/motion/PageTransition";

/** template (وليس layout) كي يُعاد تركيبه عند كل تنقّل فتعمل حركة الدخول كل مرة */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
