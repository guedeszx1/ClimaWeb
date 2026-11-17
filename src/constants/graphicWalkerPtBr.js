export const GRAPHIC_WALKER_PT_BR = {
  config: {
    scheme: 'Esquema',
    primary_color: 'Cor principal',
    color_palette: 'Paleta de cores',
    theme: 'Tema',
    row: 'Linha',
    column: 'Coluna',
    radius: 'Raio',
    theta: 'Ângulo',
    opacity: 'Opacidade',
    default_color_palette: 'Padrão',
    size: 'Tamanho',
    type: 'Tipo de escala',
    min_domain: 'Domínio mín.',
    max_domain: 'Domínio máx.',
    range: 'Intervalo',
    format: 'Formato',
    numberFormat: 'Formato numérico',
    timeFormat: 'Formato de data/hora',
    normalizedNumberFormat: 'Formato percentual',
    background: 'Fundo',
    color: 'Cor',
    independence: 'Independência',
    x: 'Eixo X',
    y: 'Eixo Y',
    zeroScale: 'Incluir zero',
    misc: 'Outros',
    formatGuidesDocs: 'Documentação de formatos',
    readHere: 'ler aqui',
    svg: 'Usar SVG',
    customTile: 'Mapa de fundo personalizado',
    customOffset: 'Fuso horário específico',
    map_settings: 'Configurações do mapa',
    visualization_settings: 'Configurações da visualização',
    zeroScale_desc: 'Forçar eixos numéricos a iniciar em zero.',
    svg_desc: 'Usar renderizador SVG em vez de Canvas.',
    colors: 'Cores',
    colors_desc: 'Personalize as cores, tema e paleta dos gráficos.',
    scale: 'Escala',
    customize_scales: 'Personalizar canais'
  },
  explain: {
    title: 'Explicar dados',
    loading: 'Analisando...',
    empty: 'Nenhum padrão significativo encontrado',
    detail: { empty: 'Selecione um achado à esquerda' },
    overview: { all: 'Todos', skippedNote: '{{count}} análises ignoradas' }
  },
  constant: {
    row_count: 'Contagem de linhas',
    mea_key: 'Nomes de medidas',
    mea_val: 'Valores de medidas',
    paint_key: 'Campo de pintura',
    analytic_type: {
      dimension: 'dimensão',
      measure: 'medida'
    },
    semantic_type: {
      nominal: 'nominal',
      ordinal: 'ordinal',
      temporal: 'temporal',
      quantitative: 'quantitativo'
    },
    mark_type: {
      __enum__: 'Tipo de gráfico',
      auto: 'Automático',
      bar: 'Barras',
      line: 'Linhas',
      area: 'Área',
      trail: 'Trilha',
      point: 'Dispersão',
      circle: 'Círculos',
      tick: 'Traços',
      rect: 'Retângulo',
      arc: 'Setores (Pizza)',
      boxplot: 'Box Plot',
      table: 'Tabela',
      text: 'Texto',
      poi: 'Pontos no mapa',
      choropleth: 'Mapa coroplético'
    },
    coord_system: {
      __enum__: 'Sistema de coordenadas',
      generic: 'Genérico',
      geographic: 'Geográfico'
    },
    stack_mode: {
      __enum__: 'Empilhamento',
      none: 'Nenhum',
      stack: 'Empilhado',
      normalize: 'Normalizado (%)',
      center: 'Centralizado'
    },
    layout_type: {
      __enum__: 'Modo de layout',
      auto: 'Automático',
      fixed: 'Fixo',
      full: 'Ajustar ao painel'
    },
    exploration_mode: {
      __enum__: 'Modo de exploração',
      none: 'Desligado',
      brush: 'Seleção (Brush)',
      point: 'Ponto'
    },
    brush_mode: {
      __enum__: 'Direção da seleção',
      default: 'Ambos',
      x: 'Somente X',
      y: 'Somente Y'
    },
    draggable_key: {
      fields: 'Campos',
      columns: 'Eixo X (Colunas)',
      rows: 'Eixo Y (Linhas)',
      color: 'Cor',
      opacity: 'Opacidade',
      size: 'Tamanho',
      shape: 'Forma',
      theta: 'Ângulo',
      radius: 'Raio',
      filters: 'Filtros',
      details: 'Detalhes',
      text: 'Texto',
      longitude: 'Longitude',
      latitude: 'Latitude',
      geoId: 'ID Geométrico'
    },
    aggregator: {
      sum: 'Soma',
      mean: 'Média',
      count: 'Contagem',
      median: 'Mediana',
      min: 'Mínimo',
      max: 'Máximo',
      q1: 'Q1',
      q3: 'Q3',
      stdev: 'Desvio padrão',
      variance: 'Variância'
    },
    filter_type: {
      one_of: 'Lista de valores',
      one_of_desc: 'Selecionar valores específicos',
      range: 'Intervalo',
      range_desc: 'Selecionar valores em um intervalo [início, fim]',
      temporal_range: 'Intervalo de datas',
      temporal_range_desc: 'Selecionar datas em um intervalo [início, fim]'
    }
  },
  App: {
    labels: {
      data_interpretation: 'Interpretar dados',
      data_view: 'Ver dados'
    },
    segments: {
      vis: 'Visualização',
      data: 'Dados',
      chat: 'Assistente'
    }
  },
  DataSource: {
    labels: { cur_dataset: 'Conjunto de dados atual' },
    buttons: {
      create_dataset: 'Criar conjunto',
      export_as_file: 'Salvar como arquivo',
      import_file: 'Importar arquivo'
    }
  },
  main: {
    tablist: {
      new: '+ Novo',
      auto_title: 'Gráfico {{idx}}',
      chart_name: 'Nome do gráfico',
      remove_confirm: 'Deseja remover este gráfico?'
    },
    tabpanel: {
      menubar: {
        undo: 'Desfazer',
        redo: 'Refazer'
      },
      settings: {
        toggle: {
          aggregation: 'Agregação',
          stack: 'Empilhar',
          axes_resize: 'Ajustar eixos',
          debug: 'Depuração'
        },
        sort: 'Ordenação',
        autoviz: 'Auto Viz',
        button: {
          ascending: 'Ordenar crescente',
          descending: 'Ordenar decrescente',
          transpose: 'Transpor eixos',
          config: 'Configurar',
          export_chart: 'Exportar',
          export_chart_as: 'Exportar como {{type}}',
          export_code: 'Exportar código',
          geojson: 'Configuração geográfica',
          painter: 'Abrir pincel'
        },
        limit: 'Limitar consulta (linhas)',
        size: 'Redimensionar',
        size_setting: { width: 'Largura', height: 'Altura' },
        table: { summary: 'Mostrar resumo' },
        geography: 'Configuração geográfica'
      },
      DatasetFields: {
        field_list: 'Campos'
      }
    }
  },
  filters: {
    to_edit: 'Editar regra',
    empty_rule: '! (regra vazia)',
    editing: 'Configurações do filtro',
    form: {
      name: 'Campo',
      aggregation: 'Agregação',
      rule: 'Regra'
    },
    header: {
      visibility: 'Visível',
      value: 'Valor',
      count: 'Contagem'
    },
    selected_keys: '{{ count }} itens selecionados',
    btn: {
      select_all: 'Selecionar tudo',
      unselect_all: 'Desmarcar tudo',
      reverse: 'Inverter seleção',
      confirm: 'Confirmar',
      cancel: 'Cancelar'
    },
    range: {
      start_value: 'Valor inicial',
      end_value: 'Valor final'
    }
  },
  actions: {
    prev: 'Anterior',
    next: 'Próximo',
    drop_field: 'Solte um campo aqui',
    confirm: 'Confirmar',
    cancel: 'Cancelar'
  },
  field_menu: {
    to_dim: 'Mover para dimensões',
    to_mea: 'Mover para medidas',
    semantic_type: {
      name: 'Alterar tipo semântico',
      types: {
        nominal: 'Nominal',
        ordinal: 'Ordinal',
        quantitative: 'Quantitativo',
        temporal: 'Temporal'
      }
    },
    new_calc: 'Novo cálculo',
    bin: 'Faixas (Bin)',
    binCount: 'Qtd. de faixas',
    log: 'Log{{ base }}',
    binCustom: 'Faixas (personalizar)',
    logCustom: 'Log (personalizar)',
    drill: {
      name: 'Unidade de tempo',
      feature_name: 'Atributo temporal',
      levels: {
        year: 'Ano',
        quarter: 'Trimestre',
        month: 'Mês',
        week: 'Semana',
        weekday: 'Dia da semana',
        day: 'Dia',
        hour: 'Hora',
        minute: 'Minuto',
        second: 'Segundo',
        iso_year: 'Ano ISO',
        iso_week: 'Semana ISO',
        iso_weekday: 'Dia da semana ISO'
      }
    }
  },
  calc: {
    bin_panel_title: 'Faixas (Bins)',
    bin_panel_desc: 'Configurar faixas do campo',
    bin_panel_option_widths: 'Faixas de largura igual',
    bin_panel_option_counts: 'Faixas de contagem igual',
    bin_panel_number: 'Número de faixas',
    log_panel_title: 'Transformação logarítmica',
    log_panel_desc: 'Configurar logaritmo do campo',
    log_panel_number: 'Base logarítmica'
  },
  autoviz: {
    title: 'Sugestão de gráficos',
    description: 'Escolha os campos de interesse; os gráficos compatíveis serão destacados.',
    recommended: 'Recomendado',
    apply_best: 'Aplicar recomendado',
    hint: '{{count}} tipos de gráfico compatíveis',
    empty: '…ou clique em um gráfico destacado para começar',
    based_on_view: 'Com base nos campos atuais · {{count}} compatíveis',
    selected_count: '{{count}} campos selecionados',
    clear: 'Limpar',
    uses: 'Usa: {{fields}}',
    collapse: 'Recolher painel',
    expand: 'Mostrar sugestões',
    charts: {
      table: 'Tabela de texto',
      highlight_table: 'Tabela destacada',
      heatmap: 'Mapa de calor',
      bar: 'Gráfico de barras',
      stacked_bar: 'Barras empilhadas',
      grouped_bar: 'Barras agrupadas',
      line: 'Gráfico de linhas',
      area: 'Gráfico de área',
      histogram: 'Histograma',
      scatter: 'Gráfico de dispersão',
      circle_view: 'Visão em círculos',
      pie: 'Gráfico de pizza',
      boxplot: 'Box Plot',
      poi_map: 'Mapa de pontos',
      choropleth_map: 'Mapa coroplético'
    }
  },
  data_table: {
    rows_one: '<b>{{value}}</b> linha',
    rows_other: '<b>{{value}}</b> linhas',
    rows_filtered: '<b>{{value}}</b> de {{total}} linhas',
    columns_one: '<b>{{value}}</b> coluna',
    columns_other: '<b>{{value}}</b> colunas',
    range: '<b>{{from}}–{{to}}</b> de {{total}}',
    clear: 'Limpar',
    clear_filters: 'Limpar filtros',
    no_rows: 'Sem dados',
    no_matching_rows: 'Nenhuma linha corresponde aos filtros atuais',
    remove_filter: 'Remover filtro em {{name}}',
    n_values_one: '{{count}} valor',
    n_values_other: '{{count}} valores',
    semantic_type: 'Tipo semântico',
    column_options: 'Opções da coluna {{name}}',
    sort_asc: 'Ordenar crescente',
    sort_desc: 'Ordenar decrescente',
    clear_sort: 'Limpar ordenação',
    filter: 'Filtrar…',
    clear_filter: 'Limpar filtro',
    empty_value: '(Vazio)',
    unique_count: '{{value}} únicos',
    unique_values: 'valores únicos',
    distinct_ratio: '{{percent}}% distintos',
    other: 'Outros ({{count}})',
    avg: 'média {{value}}',
    row_count_one: '{{value}} linha',
    row_count_other: '{{value}} linhas'
  }
}
