# Memória fotográfica/objetos v96
Não começamos do zero: base de 80 conceitos COCO em português com partes/cores/papéis de camada (`data/object-concepts.json`), sem redistribuir imagens.
Fontes: COCO anotações CC BY 4.0 (imagens Flickr, licença individual); Open Images anotações CC BY 4.0 e imagens CC BY 2.0 com atribuição; Visual Genome anotações CC BY 4.0 (imagens Flickr individual); Wikidata CC0/Wikipedia CC BY-SA.
Visão guarda objectBoxes x/y/w/h normalizados, partes, cores, confiança e layerRole. Editor separa objeto por caixa com máscara elíptica aproximada e recolore só essa camada (Cor/Matiz). Máscara exata por píxel fica para SAM 2 no Kaggle; exportação Kaggle inclui object_boxes e fontes/licenças.

Fontes livres adicionais: Openverse/Wikimedia Commons (pesquisa CC, licença por imagem), DOCCI CC BY 4.0 captions detalhadas, Localized Narratives CC BY 4.0 regiões. Alimentam 3 ferramentas: Aprender imagem/visão, lições/memória de conceitos e Kaggle. Atribuição obrigatória: source/author/license/source_url por imagem.
