# Arquitetura do MVP — Dirija com Leila

## Visão geral

A aplicação segue uma arquitetura web com frontend React e serviços gerenciados pela plataforma Base44.

## Camada de interface

O diretório `src/` concentra:

- páginas e rotas da aplicação;
- componentes de interface e formulários;
- hooks e contextos compartilhados;
- utilitários de validação, formatação e regras de apresentação;
- integração do frontend com o SDK Base44.

## Camada de dados

As definições de entidades ficam em `base44/entities/`. Elas descrevem os modelos utilizados pelos módulos, como alunos, aulas, matrículas, contratos e registros financeiros.

Os registros efetivos pertencem ao ambiente Base44 configurado para a execução. Eles não fazem parte deste repositório de código-fonte.

## Regras de negócio e backend

As funções em `base44/functions/` concentram operações que precisam ser executadas no backend, incluindo fluxos de agenda, matrículas, recebimentos, contratos e sincronizações.

A pasta `base44/shared/` contém regras reutilizadas por mais de uma função. Essa separação ajuda a evitar duplicação e permite testar partes importantes da lógica.

## Integrações externas

A integração com Google Calendar depende de conexão OAuth e das permissões concedidas à conta utilizada no ambiente. Falhas de integração devem ser tratadas como estados operacionais, sem presumir que uma operação externa foi concluída apenas porque a solicitação foi enviada.

## Testes

- Vitest: testes unitários e de regras de negócio.
- Playwright: testes de interface e navegação.
- Verificações estáticas: lint, checagem de tipos e build.

Os testes devem ser associados ao commit e ao ambiente efetivamente avaliados. Testes com serviços simulados não comprovam, por si só, o funcionamento de integrações reais.

## Segurança e privacidade

A autenticação, as regras de acesso e as validações sensíveis devem ser aplicadas no backend e nas políticas de acesso das entidades, não apenas na interface.

Segredos de plataforma, dados reais de alunos e documentos preenchidos devem permanecer fora do repositório público. Arquivos locais de ambiente e resultados gerados por testes são ignorados pelo Git.
