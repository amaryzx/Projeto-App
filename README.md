# Hora do Remédio
 
Aplicativo híbrido (web app) para controle diário de medicamentos. Uma única base de código (`index.html`) que funciona em Android e iOS, direto no navegador do celular ou instalado na tela inicial.
 
**Problema:** idosos que tomam vários remédios por dia esquecem horários ou doses, e os familiares não sabem se o remédio foi tomado.
**Público-alvo:** idosos (60+) em tratamento contínuo e seus cuidadores/familiares.
**Solução:** lista do dia em ordem de horário, com botões grandes para marcar "tomado" e aviso automático ao cuidador via Make.
 
## CRUD
 
| Operação | Onde no app |
|---|---|
| Create | Botão "+ Adicionar remédio" |
| Read | Lista do dia ordenada por horário + barra de progresso |
| Update | Tocar no card para editar; botão circular marca como tomado |
| Delete | Dentro da edição, "Excluir remédio" (com confirmação) |
 
Os dados ficam salvos no aparelho (localStorage do navegador).
 
## Tecnologias
 
- **Figma:** design das telas e protótipo clicável
- **HTML, CSS e JavaScript:** app em arquivo único, sem dependências
- **Make:** automação que recebe os avisos do app (webhook) e notifica o cuidador
## 1. Como rodar
 
Não precisa instalar nada.
 
1. Abra o `index.html` no VS Code (opcional) ou dê dois cliques no arquivo para abrir no navegador.
2. Para ver como celular, aperte **F12** no navegador e clique no ícone de dispositivo móvel.
3. Para abrir no celular por um link, vá em **app.netlify.com/drop** e arraste o `index.html`. O Netlify gera um link `https://...netlify.app`.
4. No iPhone: Compartilhar → Adicionar à Tela de Início. No Android: menu ⋮ → Instalar app.
## 2. Figma (design)
 
Telas em quadro de 390 × 844: **Lista do dia**, **Novo/Editar remédio (com estado de erro)** e **Avisar cuidador**.
 
| Token | Hex |
|---|---|
| Fundo | `#F2F5F7` |
| Texto | `#16303B` |
| Texto suave | `#5F7480` |
| Borda | `#D9E2E8` |
| Primária (azul-petróleo) | `#0F5C73` |
| Tomado | `#2E7D5B` |
| Tomado fundo | `#E3F2EA` |
| Pendente | `#B9760F` |
| Perigo | `#B3372F` |
 
Fonte: Inter.
 
Princípios de UI/UX aplicados: textos de 17 a 30 px, alvos de toque de 56 a 64 px, alto contraste, ações com verbo claro, confirmação antes de excluir, mensagens de erro que dizem como corrigir e cores acompanhadas de ícones (não dependem só da cor).
 
Para compartilhar: botão **Share** → "Anyone with the link" → **can view** → Copy link.
 
## 3. Make (automação)
 
1. Em make.com, crie um cenário novo e adicione **Webhooks → Custom webhook**. Copie a URL gerada.
2. No app, toque em ⚙︎ e cole a URL em "Avisar cuidador".
3. No Make, clique em **Run once** e crie um remédio no app para o Make reconhecer a estrutura dos dados.
4. Adicione um segundo módulo, por exemplo **Gmail → Send an email** ou **Google Sheets → Add a row**.
Campos enviados a cada ação:
`event` (created, updated, taken, untaken, deleted), `id`, `name`, `dose`, `time`, `notes`, `taken`, `sentAt`.
 
Exemplo de e-mail: "O remédio {{name}} das {{time}} foi marcado como tomado."
Dica: use um filtro com `event = taken` para avisar só quando o remédio for tomado.
 
Não compartilhe a URL do webhook; para a entrega, use prints do cenário e do e-mail recebido.
 
## Links da entrega
 
- Figma (design): _colar aqui_
- Protótipo clicável: _colar aqui_
- App funcional (Netlify): _colar aqui_
- Automação (Make): prints do cenário e do e-mail em anexo
 
