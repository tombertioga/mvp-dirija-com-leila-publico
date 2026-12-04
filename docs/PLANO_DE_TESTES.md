# Estratégia de testes — Dirija com Leila

## Objetivo

Verificar regras de negócio, consistência dos dados, comportamento da interface e integração entre os módulos do MVP.

## Áreas prioritárias

| Área | Cenários a verificar |
|---|---|
| Agenda | Criar, editar, cancelar e remarcar aulas; validar disponibilidade e conflitos |
| Alunos | Validar campos obrigatórios, formatos e prevenção de duplicidade |
| Matrículas e pacotes | Conferir condições comerciais, quantidade de aulas e histórico |
| Contratos | Verificar geração, integridade do documento e transições de estado |
| Recebimentos | Conferir valores, duplicidade e atualização dos saldos |
| Financeiro | Comparar receitas, despesas, previsões e valores efetivamente recebidos |
| Jornada CNH | Validar navegação, progresso e apresentação de conteúdo informativo |
| Acesso | Verificar autorização no backend e isolamento entre usuários |

## Comandos disponíveis

```bash
npm test
npm run lint
npm run typecheck
npm run typecheck:cnh
npm run test:e2e
npm run build
```

## Registro de execução

Para cada execução, registrar:

- data e hora;
- commit avaliado;
- ambiente utilizado (local, preview ou publicado);
- comando ou cenário executado;
- resultado observado;
- falhas, limitações e evidências não sensíveis.

## Limites da automação

Testes unitários e mocks ajudam a validar a lógica isolada, mas não substituem testes de ponta a ponta no ambiente configurado. Integrações com Google Calendar, serviços Base44 e outros provedores precisam de validação específica, com contas e dados de teste autorizados.

Não utilizar dados reais de alunos, documentos pessoais ou credenciais nos cenários automatizados.
