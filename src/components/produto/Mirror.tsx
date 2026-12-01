import { mirror, MIRRORS } from "./mirrors";

/** Imagem de espelho. O SVG é gerado pelo nosso código (sem entrada de usuário). */
export function Mirror({ name, ratio }: { name: keyof typeof MIRRORS; ratio?: string }) {
  return (
    <figure
      className="img"
      style={ratio ? { aspectRatio: ratio } : undefined}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: mirror(name) }}
    />
  );
}
