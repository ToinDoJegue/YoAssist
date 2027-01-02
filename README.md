# YoAssist

Bookmarklet de apoio aos chamados do Yoda. Abre um painel móvel; a posição e o tamanho ficam salvos no navegador.


## Partes do painel

- **Análise**: só o botão Iniciar análise e, depois, os resultados.
- **Preencher**: Aguardar chamado, pesquisa, sugestões e todas as etiquetas. Um clique no texto faz o atendimento inteiro, externo ou interno.
- **Engrenagem > Processos individuais**: etapas da análise (hakuna, sinal, splitter, gerência, dispositivos conectados), procedimentos (reiniciar e ativar, otimizar canal) e prints (pílula e hakuna).
- **Engrenagem > Ajustes**: Editar chamados, levar para outro computador, só etiqueta, só encaminhar, o que o painel aprendeu e Coletar tela.

No topo: engrenagem, _ (minimizar, deixa só a barra com o andamento) e X (fechar). O painel reabre na última aba usada.

O painel zera sozinho quando o atendimento interno termina, quando a janela do agendamento externo fecha e quando outro chamado é aberto. Se algo falhar, fica como está.

## Iniciar análise
1. **Pílula da rota**
   - Vermelha, rompimento individual: print da pílula com o protocolo, anexa e envia (3 s para cancelar). Se o aviso estiver fechado, clica no símbolo de recarregar da pílula para abrir e fecha no fim. Imagens que o navegador não deixa copiar (foto do atendente, desenho do aviso) são capturadas da tela uma vez, com permissão, e guardadas só no navegador.
   - Vermelha, rompimento na fibra: só avisa.
   - Verde: segue para o hakuna.
   - Nem verde nem vermelha (ex.: Erro da rota): registra o erro e segue para o hakuna. Se ainda estiver testando, espera até 20 s antes.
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
   - Status do Roteador com falha: abre Configurações da rede > Dispositivos conectados > Listagem > ONU e procura o MAC do roteador. Se a lista vier vazia, fecha e tenta de novo, até 3 vezes.
     - Uma vez, na LAN 1: oferece o procedimento.
     - Não aparece, repetido ou em outra LAN: mostra o que achou e a orientação, sem oferecer reinício.
     - Não deu para ler: pede para conferir no Yoda.
   - Só Configuração, Versão de firmware ou IP com falha: mostra o item.
   - Tudo OK: orienta a otimizar o canal.
   - A "Checagem de gerencia do CPE" do hakuna não é usada: dá falso alerta.

No fim, a página volta ao estado inicial: janelas fechadas, mesma aba e mesma rolagem.

## Iniciar procedimento
Só roda depois do clique no painel.
- Falha de gerência com o MAC na LAN 1: mostra o botão. Um clique reinicia a ONU, ativa a ONU e ativa o roteador, em sequência, sem espera e sem outra pergunta. Os avisos do Yoda são lidos em paralelo. Para se a confirmação de um comando for diferente da esperada ou se a pílula estiver vermelha.
- O MAC vale também quando só o primeiro ou só o último dígito muda (bug visual do Yoda).

- Tudo normal (lentidão ou quedas): Configurações da rede > Otimizar canal > Otimizar, espera o aviso "Otimizando canal..." e lê os novos canais. Se o aviso some e os canais não aparecem, trata como erro e faz a troca manual.
- Troca manual: Editar, 2.4 GHz em BGN no canal 1, 6 ou 11 mais distante do atual, 5.8 GHz em AC no canal mais distante entre 36 a 48 e 149 a 161, e Salvar. Antes de salvar, confere os valores na tela; se algo não bater, cancela a edição e nada é salvo.

## Textos de registro
- **Base**: igual para todos, em `base.bin`, criptografada (AES-GCM). O painel baixa, abre com a chave que vem no favorito e guarda no navegador. A chave e os textos legíveis nunca entram neste repositório.
- **Meus textos**: cadastro manual de etiqueta, externo (sim/não) e mensagem. Vale no lugar do texto da base com a mesma etiqueta e não é apagado quando a base é atualizada.
- Cada item guarda `e` (etiqueta), `x` (externo, true/false) e `m` (mensagem), em `yoassist-base` e `yoassist-meus`.
- Depois da análise, o painel sugere os textos da situação. O clique insere na mensagem do chamado e não envia.

## Etiquetas do chamado
Ao clicar em um texto, o painel insere a mensagem (sem enviar) e adiciona a etiqueta pelo botão + do chamado.
- Pesquisa direto no campo Etiquetas pelo nome salvo no texto. A categoria só é usada se o Yoda não mostrar etiquetas, ou não liberar Concluir, sem ela.
- Nome igual (sem contar acento, maiúscula, gênero e plural): adiciona direto. Senão, mostra os parecidos e pergunta.
- Aprende: a etiqueta escolhida (ou achada sozinha) passa a ser sempre a daquele texto (`yoassist-etiquetas-mapa`). Só muda em Trocar etiqueta deste texto ou em Engrenagem > Ajustes > O que o painel aprendeu > Etiquetas aprendidas > Esquecer.
- Erro na etiqueta não desfaz o texto nem para o painel: mostra o motivo e "Tentar de novo".

## Editar chamados
Engrenagem > Ajustes > Abrir editor. Janela maior com lista, pesquisa e Novo chamado. Em cada um: nome da etiqueta, mensagem, externo ou interno, tipo de problema, tipo de serviço, prints, etiqueta no Yoda (se tiver outro nome) e não pôr etiqueta.
- Grava nos mesmos lugares em que o painel aprende: o que for escolhido na abertura da O.S. aparece aqui, e o que for editado aqui vale lá.
- Tipo de problema e de serviço aceitam nome aproximado e sugerem os que o painel já viu no Yoda (`yoassist-listas`). Vazio: automático ou pergunta. Se o problema definido não existir na lista do Yoda, o painel pergunta.
- Tipo de serviço definido na etiqueta (`yoassist-servicos`) vale antes do aprendido por problema.
- Texto da base alterado ou renomeado fica só no navegador (`yoassist-meus`), e dá para voltar ao original.

## Sugestões
Aparecem na Análise e em Preencher, com lupa, X (não sugerir mais) e + (sugerir sempre). O painel aprende por situação encontrada na análise (`yoassist-sugestoes`); sem análise, vale a lista geral. Voltar ao padrão: Engrenagem > Ajustes > O que o painel aprendeu.

## Atendimento interno
Clicar em um texto que não é externo: insere o registro, envia em Adicionar comentário (3 s para cancelar ou editar) e adiciona a etiqueta. Se o registro já foi enviado neste chamado, pergunta antes de repetir.

## Atendimento externo
Clicar em um texto marcado como externo faz tudo, com ou sem análise antes:
1. Insere e envia o registro (3 s para cancelar ou editar). Não envia sozinho se já havia um rascunho ou se o texto tem XXXX: espera a pessoa enviar e segue.
2. Envia o print do problema: pílula (LOS, PON piscando, fibra rompida e qualquer rompimento individual), hakuna (sinal, gerência, lentidão, quedas) ou nenhum. Dá para mudar em Engrenagem > Ajustes > Editar chamados (`yoassist-prints`), também nas etiquetas internas.
3. Adiciona a etiqueta.
4. Enviar > Aguardar chamado (se marcado) > Suporte Externo > Novo agendamento > tipo de problema > tipo de serviço > Continuar. A data fica com a pessoa.

- O que já foi enviado neste chamado não se repete. Qualquer falha para o fluxo e mostra as opções.
- Pílula com rompimento na fibra: para antes de enviar e pergunta.
- Problema: pesquisa pelo nome na lista do Yoda (que carrega só uma parte por vez), depois pelas palavras, sem contar "Externo" e o que está entre parênteses. Achou um claramente equivalente: marca. Senão, lista os encontrados, com um campo para pesquisar outro nome, e aprende a escolha (`yoassist-problemas`). Dá para escolher no painel ou direto no Yoda: ao fechar a lista, segue para o tipo de serviço.
- Tipo de serviço: recebe o que vem entre parênteses no problema (reparo físico, reparo rápido, serviço adicional). Se nenhuma opção ou mais de uma combinar, pergunta e aprende a escolha para aquele problema (`yoassist-tipos`), feita no painel ou direto no Yoda. Trocar tipo de serviço faz perguntar de novo.
- Aguardar chamado: marcado sozinho quando o texto, as etiquetas ou os eventos do chamado falam em valor (valor, 20 reais, R$ 20, em 3x, parcelado). R$ 0,00 e "sem valor" não contam. Pode ser mudado à mão.

## Levar as alterações
Engrenagem > Ajustes > Levar para outro computador ou passar para alguém.
- Copiar favorito com minhas alterações: gera um favorito que leva junto Meus textos, etiquetas, problemas, tipos de serviço, prints e sugestões. No primeiro clique em outro navegador, carrega tudo uma vez; o que for mudado depois continua valendo.
- Receber alterações: quem já usa o painel cola o favorito e clica em Carregar. O que chega vale no que for igual; o resto fica. Dá para desfazer.
- Nada vai para este repositório. O favorito tem a chave dos textos: passar só para a equipe.

## Coletar tela
Copia a estrutura das janelas abertas com os dados pessoais mascarados, para programar os próximos passos.

## Arquivos
- `p.src.js`: código legível
- `p.js`: versão minificada, carregada pelo favorito via jsDelivr com SRI
