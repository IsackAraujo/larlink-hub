import { LangProvider } from "@/components/produto/LangProvider";
import { TopBar } from "@/components/produto/TopBar";
import "./produto.css";

/** Produto Larlink: landing, busca, geração, site da imobiliária e painel dela. */
export default function ProdutoLayout({ children }: LayoutProps<"/">) {
  return (
    <LangProvider>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&display=swap"
      />
      <div className="ll">
        <TopBar />
        {children}
      </div>
    </LangProvider>
  );
}
