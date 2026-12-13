# Arquitetura do SONORA

## Visão geral

O SONORA é uma aplicação de página única composta por HTML, CSS e JavaScript sem framework. `index.html` apresenta as áreas do app e carrega `data-tools.js` e `music-tools.js` antes de `script.js`. Não há backend, API ou etapa de compilação.

## Responsabilidades dos arquivos

- `index.html`: estrutura semântica, formulários, navegação e seções da interface.
- `style.css`: identidade visual, componentes e adaptações para telas menores.
- `script.js`: estado da aplicação, eventos da interface, cronômetro, estatísticas e persistência.
- `data-tools.js`: utilitários isolados para baixar arquivos e ler arquivos JSON.
- `music-tools.js`: funções musicais puras (detecção de altura, notas e cents, intervalos do treino de ouvido, escada de andamento), sem DOM nem áudio.
- `manifest.webmanifest`, `sw.js` e `icon.svg`: metadados de instalação, cache offline e ícone.

## Mapa de navegação do código

Use os títulos de seção para localizar as áreas no editor:

- `script.js`: `STORAGE`, `ELEMENTS`, `DATE HELPERS`, temporizador, estatísticas,
  `MAPA DE CALOR`, `COACH DE PRÁTICA`, `DESAFIO DE RITMO`, `TREINO DE OUVIDO`,
  histórico, instrumentos, metas, `BAND AND SHOWS`, `BACKUP AND EXPORT`,
  `NAVIGATION` e `INITIALIZATION`.
- `index.html`: navegação lateral, `DASHBOARD VIEW`, `INSTRUMENTS`,
  `BAND AND SHOWS`, metas, sessões, evolução, dados e detalhes do instrumento.
- `style.css`: variáveis e layout, componentes, instrumentos, visão geral,
  formulário de shows/setlist e regras responsivas.
- `data-tools.js`: exportação JSON/CSV e leitura de backups.
- `music-tools.js`: matemática musical usada pelo treino de ouvido e metrônomo.
- `tests/sonora.test.js`: testes do cronômetro, estatísticas e ciclo de backup.

## Persistência

O estado é armazenado no `localStorage` da origem atual:

| Chave | Conteúdo |
| --- | --- |
| `sonora_instruments` | Lista de instrumentos e seus dados de conservação/manutenção |
| `sonora_sessions` | Histórico de sessões de estudo |
| `sonora_practice_goals` | Meta semanal geral e metas por instrumento |
| `sonora_active_session` | Estado temporário do cronômetro e plano da prática em andamento |
| `sonora_shows` | Agenda de apresentações, setlists e infraestrutura técnica |
| `sonora_ear_training` | Placar do treino de ouvido (respostas, acertos e maior sequência) |

O armazenamento é local ao perfil do navegador. Não há sincronização entre origens, dispositivos ou perfis. Erros de leitura são informados e bloqueiam gravações na chave afetada para evitar sobrescrever dados que não puderam ser recuperados. A importação de um backup validado pode reparar esses dados.

## Sessões e estatísticas

Uma prática pode ser livre ou planejada. A prática planejada exige instrumento, objetivo e conteúdo antes de iniciar; na prática livre esses detalhes podem ser adicionados ao finalizar. A playlist de estudo apresenta dez faixas com BPM de referência e pode preencher um plano de treino com a faixa escolhida. O metrônomo usa Web Audio, inicia automaticamente no BPM da faixa selecionada e pode ser ligado ou desligado durante a prática. A área de acordes mostra diagramas de guitarra e uma progressão básica para praticar trocas. O estado do cronômetro e o plano são persistidos separadamente do histórico para recuperar sessões ativas ou pausadas após uma atualização; depois de recarregar, o clique fica pausado e pode ser retomado junto com a sessão ou pelo controle do metrônomo. Ao salvar ou redefinir a prática, esse estado temporário é removido.

O metrônomo aceita compassos 2/4, 3/4, 4/4 e 6/8 e uma escada de andamento, que sobe um número fixo de BPM a cada N compassos até um alvo; o andamento de cada clique é calculado no próprio agendador do Web Audio. O desafio de ritmo toca quatro pulsos e compara o intervalo médio dos quatro toques do usuário com o andamento escolhido, sem usar microfone. O treino de ouvido toca intervalos com osciladores e guarda o placar localmente.

O coach de prática (`buildPracticeInsights`) gera até três sugestões priorizadas a partir das sessões, metas e shows: show nos próximos 14 dias, sequência em risco, dificuldade recorrente (palavras repetidas no campo "Dificuldades" em pelo menos duas sessões dos últimos 30 dias, ignorando termos genéricos e plurais), progresso da meta semanal, instrumento parado há 7 dias ou mais (apenas para quem vincula sessões a instrumentos) e o período do dia com sessões mais longas. As ações das sugestões preenchem uma prática planejada ou abrem o modo palco.

A duração é medida com base no relógio (`Date.now()`), e as sessões são salvas no histórico com instrumento, modo, duração, conteúdo e reflexão. As estatísticas são calculadas no navegador a partir das sessões e metas salvas; limites de dias e semanas usam o calendário local para respeitar mudanças de horário de verão. Não há serviço remoto ou cálculo no servidor.

## Importação e exportação

O backup JSON usa um formato versionado:

```json
{
  "format": "SONORA_BACKUP",
  "version": 1,
  "exportedAt": "data ISO-8601",
  "instruments": [],
  "sessions": [],
  "goals": {
    "weekly": 0,
    "instruments": {}
  },
  "shows": [],
  "earTraining": { "answered": 0, "correct": 0, "bestStreak": 0 }
}
```

O campo `earTraining` é opcional: backups antigos sem ele mantêm o placar atual do aparelho. A restauração valida o formato e os dados antes de gravá-los, pede confirmação e baixa uma cópia do estado atual. A gravação tenta restaurar os valores anteriores se uma das operações falhar. O leitor de JSON rejeita arquivos acima de 50 MB. As exportações CSV incluem sessões, agenda e setlists e neutralizam valores que poderiam ser interpretados como fórmulas por planilhas.

Os arquivos exportados são dados do usuário: devem permanecer fora do controle de versão e ser guardados com cuidado.

## Desenvolvimento

Não é necessário instalar dependências. Sirva a pasta localmente, por exemplo com `py -m http.server 8000`, e acesse <http://localhost:8000>. Verifique a sintaxe JavaScript com:

```powershell
node --check .\script.js
node --check .\data-tools.js
node --check .\music-tools.js
node --test .\tests\sonora.test.js
```
