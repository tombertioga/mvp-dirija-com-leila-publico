# Dirija com Leila — MVP

MVP de uma aplicação web para apoiar a organização de uma atividade de instrução particular de direção. O projeto reúne recursos de atendimento, agenda, acompanhamento de alunos e controles administrativos em uma única plataforma.

## Objetivo

Reduzir a dependência de controles dispersos e facilitar o acompanhamento das aulas, dos alunos, das contratações e das rotinas administrativas da instrutora.

## Escopo funcional

O código-fonte contém módulos e fluxos para:

- **Site institucional:** apresentação dos serviços, informações de atendimento e canais de contato.
- **Agenda:** consulta de disponibilidade, agendamento, bloqueios de horário e gestão de aulas.
- **Alunos e matrículas:** cadastro, acompanhamento e organização das contratações e dos pacotes de aulas.
- **Contratos:** geração e gestão de documentos relacionados às matrículas.
- **Financeiro:** registros de recebimentos, receitas, despesas e informações de apoio à gestão.
- **Jornada CNH:** conteúdo informativo e acompanhamento de etapas relacionadas à primeira habilitação.
- **Integrações:** conexão com o Google Calendar, condicionada à autorização da conta correspondente.

A disponibilidade de cada integração depende da configuração do ambiente Base44. A presença do código no repositório, isoladamente, não concede acesso a dados ou serviços externos.

## Tecnologias

- React 18 e JavaScript/TypeScript
- Vite
- Tailwind CSS
- Componentes Radix UI e componentes próprios
- Base44 SDK, entidades e funções de backend
- Vitest para testes automatizados
- Playwright para testes de navegação e interface

## Organização do projeto

| Diretório | Conteúdo |
|---|---|
| `src/` | Interface, páginas, componentes, hooks e utilitários |
| `base44/entities/` | Definições dos modelos de dados |
| `base44/functions/` | Funções de backend |
| `base44/shared/` | Lógica compartilhada pelo backend |
| `e2e/` | Testes de ponta a ponta |
| `docs/` | Documentação resumida do projeto |

## Executar localmente

Requisitos: Node.js e npm compatíveis com as dependências do projeto, além de acesso a um aplicativo Base44 configurado.

1. Instale as dependências:

   ```bash
   npm ci
   ```

2. Para executar o ambiente Base44 local, utilize:

   ```bash
   base44 dev
   ```

3. Para executar somente o frontend contra um backend Base44 já configurado, crie um arquivo local `.env.local` com os parâmetros do seu próprio ambiente:

   ```dotenv
   VITE_BASE44_APP_ID=SEU_APP_ID
   VITE_BASE44_APP_BASE_URL=https://SEU_APP.base44.app
   ```

   Em seguida, execute:

   ```bash
   npm run dev
   ```

Não copie credenciais de outro ambiente. Chaves privadas e segredos de integrações devem permanecer no gerenciamento seguro de segredos da plataforma, nunca no código ou neste repositório.

## Verificações disponíveis

Os comandos abaixo estão definidos no projeto. Execute-os no ambiente local ou na integração contínua para verificar a versão que estiver sendo avaliada:

```bash
npm test
npm run lint
npm run typecheck
npm run typecheck:cnh
npm run test:e2e
npm run build
```

A aprovação de testes automatizados não substitui a validação funcional das integrações externas e dos fluxos no ambiente Base44.

## Privacidade e uso dos dados

Este repositório destina-se à avaliação do código-fonte do MVP. Não inclua cadastros reais de alunos, documentos, contratos preenchidos, dados financeiros pessoais, senhas, tokens ou arquivos de ambiente. Utilize apenas dados fictícios nos testes.

O projeto não é um serviço oficial de trânsito e seus conteúdos informativos não substituem as orientações dos órgãos públicos competentes.

## Contexto acadêmico

O MVP também serve como artefato de desenvolvimento e documentação de um projeto de graduação em Análise e Desenvolvimento de Sistemas. A documentação apresenta o objetivo, o escopo, a arquitetura e a estratégia de verificação sem expor dados operacionais dos ambientes utilizados durante o desenvolvimento.
## Recursos visuais

A interface utiliza imagens e elementos de marca hospedados como arquivos públicos na plataforma Base44. Esses endereços identificam arquivos públicos de mídia, não credenciais de acesso. Ao adaptar o projeto para outro aplicativo Base44, revise esses endereços e migre os recursos para a biblioteca de mídia do ambiente de destino, quando necessário.
