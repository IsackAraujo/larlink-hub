# 0004 — Portal de funis com acesso por token

**Data:** 12/12/2026 · **Status:** aceita

## Contexto

Isack quer o larlink-hub como um portal privado para ele e o Pedro: sem contas, sem menu, só um funil de conversão no meio da tela, com vários funis da Larlink e os números por campanha. A landing e a busca do produto novo saem do ar (o protótipo vive fora daqui).

## Decisão

- A raiz `/` mostra um formulário de token. O token fica só na env `PORTAL_TOKEN` da Vercel (mínimo 32 caracteres).
- O servidor compara o token em tempo constante e grava um cookie httpOnly com o hash dele (30 dias). Trocar o token derruba todas as sessões.
- O portal lê e grava com `SUPABASE_SERVICE_ROLE_KEY`, só no servidor, depois de conferir o cookie.
- Tabelas novas (`anuncios`, `funis`, `funil_etapas`, `funil_registros`) têm RLS ligada e nenhuma política: a chave pública não lê nada.
- Etapas com fonte `meta_*` somam a tabela `anuncios`, que o n8n preenche todo dia (`docs/integracoes/meta-ads-para-supabase.n8n.json`). As demais recebem registro manual por campanha e dia.

## Consequências

- O CRM com login do Supabase (rotas de gestão e do SDR) continua no código, fora do caminho. Decidir depois se sai.
- `/s/[slug]` e `/gerando/[slug]` continuam públicos (hoje não há nenhum site gerado no banco).
