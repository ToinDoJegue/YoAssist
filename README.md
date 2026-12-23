# YoAssist

Bookmarklet de apoio aos chamados do Yoda. Abre um painel móvel; a posição e o tamanho ficam salvos no navegador.

## Iniciar análise
1. **Pílula da rota**
   - Vermelha, rompimento individual: print da pílula com o protocolo, anexa e envia (5 s para cancelar).
   - Vermelha, rompimento na fibra: só avisa.
   - Verde: segue para o hakuna.
2. **Hakuna (Resultados dos Testes)**
   - OLT em manutenção: avisa.
   - Sem sinal com falha de energia: avisa.
   - Sem sinal sem falha de energia, ou sinal ausente: opção de abrir a consulta do splitter.
   - Com sinal e sem gerência do roteador: mostra o MAC e as opções.
   - Tudo normal: orienta a otimizar o canal.

## Iniciar procedimento
Só roda depois do clique no painel.
- Falha de gerência com o MAC certo na LAN 1: reinicia a ONU, espera 2 minutos (`ESPERA`) e ativa a ONU. Para se o Yoda retornar erro, se a confirmação for diferente da esperada ou se o chamado mudar.
- Splitter: abre a consulta.

## Ainda manual
Ler dispositivos conectados e splitter, ativar roteador, otimizar/trocar canal.

## Coletar tela
Copia a estrutura das janelas abertas com os dados pessoais mascarados, para programar os próximos passos.

## Arquivos
- `p.src.js`: código legível
- `p.js`: versão minificada, carregada pelo favorito via jsDelivr com SRI
