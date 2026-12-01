import Link from "next/link";
import type { ReactNode } from "react";

/** O botão único do produto: estilo computador antigo (gradiente claro, borda preta, letra de máquina). */
export function RetroButton({ href, children, size = "md" }: { href: string; children: ReactNode; size?: "sm" | "md" }) {
  return (
    <Link href={href} className={`rbtn rbtn-${size}`}>
      {children}
    </Link>
  );
}
