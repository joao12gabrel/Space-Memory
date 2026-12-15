# Editor render sem travar v164

Causa: sliders de contraste/intensidade disparavam dezenas de renders; cada um limpava a tela e esperava recolorir a imagem grande, deixando xadrez transparente e travando a página.

Correção: render coalescido por frame, desenhado fora de ecrã, só o mais recente é mostrado; recolorir limitado a 1024px com intensidade quantizada e cache LRU.

Teste no telemóvel: abrir v164, editar imagem, mexer contraste/intensidade nas Camadas — imagem nunca fica transparente nem a página trava.
