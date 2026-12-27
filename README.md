# YoAssist

Bookmarklet de apoio aos chamados do Yoda. Abre um painel móvel; a posição e o tamanho ficam salvos no navegador.

## Iniciar análise
1. **Pílula da rota**
   - Vermelha, rompimento individual: print da pílula com o protocolo, anexa e envia (5 s para cancelar). Se o aviso estiver fechado, clica no símbolo de recarregar da pílula para abrir e fecha no fim. Imagens que o navegador não deixa copiar (foto do atendente, desenho do aviso) são capturadas da tela uma vez, com permissão, e guardadas só no navegador.
   - Vermelha, rompimento na fibra: só avisa.
   - Verde: segue para o hakuna.
2. **Hakuna (Resultados dos Testes)**
   - OLT em manutenção: avisa.
   - "Falha de ligação" em Estado da ONU: falha de energia, sem print e sem splitter.
   - Sem sinal **e** LOS (único caso que usa o splitter): compara o cliente, pelo número de série da ONU, com os outros da caixa. Se ninguém tiver sinal, repete a consulta até 3 vezes (`TENTA`).
   - Splitter com a caixa toda sem sinal: usa Consultar sinal para confirmar antes de repetir.
   - Hakuna sem a informação de sinal: usa Consultar sinal.
   - Sem sinal sem LOS: só avisa.
   - Com sinal: segue para a gerência.
   - Nenhuma consulta mostrou sinal (menos na falha de energia): confere a última resposta do roteador. Se a gerência está OK e respondeu há até 15 min (`RECENTE`), é provável bug visual: fecha as janelas, recarrega o card e consulta de novo a cada 3 s (`PAUSA`), até 10 vezes (`REV`).
3. **Gerência** (Informações Roteador > Verificar gerência > Testes de roteadores)
   - Status do Roteador com falha: mostra o MAC e as opções.
   - Só Configuração, Versão de firmware ou IP com falha: mostra o item.
   - Tudo OK: orienta a otimizar o canal.
   - A "Checagem de gerencia do CPE" do hakuna não é usada: dá falso alerta.

No fim, a página volta ao estado inicial: janelas fechadas, mesma aba e mesma rolagem.

## Iniciar procedimento
Só roda depois do clique no painel.
- Falha de gerência com o MAC certo na LAN 1: reinicia a ONU, espera 2 minutos (`ESPERA`) ativa a ONU e ativa o roteador. Para se o Yoda retornar erro, se a confirmação for diferente da esperada ou se o chamado mudar.

- Tudo normal (lentidão ou quedas): Configurações da rede > Otimizar canal > Otimizar, espera o aviso "Otimizando canal..." e lê os novos canais. Se o aviso some e os canais não aparecem, trata como erro e faz a troca manual.
- Troca manual: Editar, 2.4 GHz em BGN no canal 1, 6 ou 11 mais distante do atual, 5.8 GHz em AC no canal mais distante entre 36 a 48 e 149 a 161, e Salvar. Antes de salvar, confere os valores na tela; se algo não bater, cancela a edição e nada é salvo.

## Textos de registro
Botão **Textos** > **Adicionar textos**: aceita .xlsx, .docx, .pdf, .txt, .md, .csv e imagens (também PDF escaneado, por OCR). O painel separa em categoria, título e mensagem, por regras e palavras-chave, e mostra uma tela de conferência; nada é salvo antes do clique.

- Os arquivos são lidos no navegador e não são enviados. Só os leitores são baixados do jsDelivr (pdf.js e Tesseract), em versão fixa e com hash conferido.
- Texto com CPF, telefone ou e-mail não é salvo.
- Os textos ficam só no navegador de cada pessoa. Não coloque os textos neste repositório.
- Depois da análise, o painel sugere os textos da situação, com pesquisa e botões de categoria. O clique insere na mensagem do chamado e não envia.

## Ainda manual
Ler dispositivos conectados.

## Coletar tela
Copia a estrutura das janelas abertas com os dados pessoais mascarados, para programar os próximos passos.

## Arquivos
- `p.src.js`: código legível
- `p.js`: versão minificada, carregada pelo favorito via jsDelivr com SRI
