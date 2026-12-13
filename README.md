# SONORA

Seu espaço para organizar instrumentos e acompanhar seus estudos musicais.

**Acesse o SONORA:** [p3dr0c4s.github.io/Sonora](https://p3dr0c4s.github.io/Sonora/)

## Novidades desta versão

Entrou:

- Menu móvel mais fácil de usar e atalhos rápidos com `Ctrl + K`.
- Rotinas prontas de aquecimento, técnica e repertório.
- Desafio de ritmo: ouça quatro pulsos, repita o ritmo e veja sua precisão.
- Melhor organização visual, feedback mais claro e ajustes para celulares.

Saiu:

- O afinador por microfone. Ele foi substituído por uma atividade que não pede permissão e explica o que fazer em poucos segundos.

## O que você pode fazer

- Cadastrar seus instrumentos e acompanhar o estado de cada um.
- Usar o cronômetro em práticas livres ou planejar o que vai estudar.
- Aplicar rotinas rápidas de aquecimento, técnica ou repertório ao plano da sessão.
- Registrar sessões, dificuldades e anotações.
- Definir metas semanais e acompanhar seu progresso.
- Organizar shows, setlists e ensaiar no modo palco.
- Receber sugestões do **coach de prática**: ele percebe dificuldades que se repetem nas suas anotações, avisa quando a sequência está em risco, quando um show se aproxima ou quando um instrumento está parado.
- Treinar o pulso com o **desafio de ritmo**, sem microfone ou permissões.
- Treinar o ouvido reconhecendo intervalos, em três níveis.
- Usar o metrônomo com compasso e **escada de andamento**, que acelera sozinha até o BPM alvo.
- Ver sua constância num mapa de calor das últimas 26 semanas.
- Exportar seus dados para fazer backup.

## Como usar

Não precisa instalar nada: abra o [SONORA no navegador](https://p3dr0c4s.github.io/Sonora/).

Se quiser executar uma cópia no seu computador, tenha o Python instalado e:

1. Abra um terminal na pasta do projeto.
2. Execute:

   ```powershell
   py -m http.server 8000
   ```

3. Abra <http://localhost:8000> no navegador.
4. Para parar, volte ao terminal e pressione `Ctrl+C`.

## Seus dados e backups

Seus dados ficam salvos no navegador que você usa. Eles não são enviados a um servidor nem sincronizados com outros dispositivos. Se limpar os dados do site ou trocar de navegador, você pode perdê-los.

Para se proteger, abra a seção **Dados** no SONORA e faça backups:

- **JSON:** salva instrumentos, sessões, metas, shows e o placar do treino de ouvido. Você pode restaurar esse arquivo no SONORA.
- **CSV:** salva o histórico de sessões para abrir em uma planilha. Não serve para restaurar os dados.

Ao restaurar um backup, os dados atuais serão substituídos. O SONORA baixa uma cópia deles antes da restauração. Guarde seus arquivos de backup em um local seguro.

## Para quem desenvolve

O SONORA é um site estático: não tem servidor, instalação de dependências ou etapa de compilação. Para verificar os scripts e executar os testes, instale o [Node.js](https://nodejs.org/) e rode estes comandos na pasta do projeto:

```powershell
node --check .\script.js
node --check .\data-tools.js
node --check .\music-tools.js
node --test .\tests\sonora.test.js
```

## Arquivos do projeto

- `index.html`: estrutura e conteúdo da página.
- `style.css`: aparência e adaptação para telas menores.
- `script.js`: funcionalidades e salvamento dos dados.
- `data-tools.js`: leitura e exportação de arquivos.
- `music-tools.js`: funções musicais puras para treino de ouvido e escada de andamento.
- `tests/`: testes automatizados.
- `docs/`: documentação técnica.

Veja também a [documentação da arquitetura](docs/ARQUITETURA.md).
