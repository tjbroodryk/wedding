import { MotionProvider } from "@/components/motion-provider";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <MotionProvider>{children}</MotionProvider>;
}
