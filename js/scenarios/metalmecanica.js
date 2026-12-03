window.SimLab = window.SimLab || {};

SimLab.Scenarios.register({
  id: "metal",
  nome: "Montagem Metalmecânica — NorteMetais",
  assets: ["patio", "portaria", "prensa01", "almoxarifado", "kaizen"],

  /* Setores, portas, colisores e escala proporcional */
  sectors: {
    portaria: {
      id: "portaria",
      name: "Portaria & Vestiário SST",
      code: "SETOR-01 // PARAMENTAÇÃO NR-6",
      x: 0.25,
      y: 0.66,
      color: "#22d3ee",
      prompt: "Entrar no Vestiário / Portaria SST",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.34, y: 0.78 },
      interiorExit: { x: 0.20, y: 0.82 },
      walkBounds: { minX: 0.16, maxX: 0.84, minY: 0.54, maxY: 0.88 },
      obstacles: [{ x: 0.50, y: 0.52, rx: 0.18, ry: 0.08 }]
    },
    kaizen: {
      id: "kaizen",
      name: "Sala Kaizen & PCP",
      code: "SETOR-02 // ORDENS DE PRODUÇÃO & PARETO",
      x: 0.78,
      y: 0.44,
      color: "#10b981",
      prompt: "Entrar na Sala Kaizen & PCP",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.32, y: 0.79 },
      interiorExit: { x: 0.18, y: 0.83 },
      walkBounds: { minX: 0.14, maxX: 0.85, minY: 0.54, maxY: 0.88 },
      obstacles: [{ x: 0.52, y: 0.62, rx: 0.17, ry: 0.09 }]
    },
    almoxarifado: {
      id: "almoxarifado",
      name: "Almoxarifado & Resíduos",
      code: "SETOR-03 // KITTING & CONAMA 275",
      x: 0.25,
      y: 0.36,
      color: "#38bdf8",
      prompt: "Entrar no Almoxarifado Central",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.32, y: 0.79 },
      interiorExit: { x: 0.18, y: 0.83 },
      walkBounds: { minX: 0.14, maxX: 0.85, minY: 0.52, maxY: 0.88 },
      obstacles: [{ x: 0.50, y: 0.50, rx: 0.16, ry: 0.09 }]
    },
    prensa01: {
      id: "prensa01",
      name: "Linha A — Prensa & Montagem",
      code: "SETOR-04 // ABASTECIMENTO & QUALIDADE",
      x: 0.49,
      y: 0.32,
      color: "#f59e0b",
      prompt: "Entrar no Galpão — Linha A",
      interiorScale: 0.24,
      interiorSpawn: { x: 0.42, y: 0.81 },
      interiorExit: { x: 0.36, y: 0.86 },
      walkBounds: { minX: 0.14, maxX: 0.88, minY: 0.50, maxY: 0.89 },
      obstacles: [
        { x: 0.48, y: 0.50, rx: 0.20, ry: 0.14 },
        { x: 0.20, y: 0.74, rx: 0.14, ry: 0.12 }
      ]
    }
  },

  /* Hotspots declarativos por setor (lidos genericamente pelo labs.js) */
  hotspots: {
    portaria: [
      { id: "epi", label: "Armário de EPIs (Seleção)", x: 0.34, y: 0.57, standX: 0.34, standY: 0.67, task: "epiSelect" }
    ],
    kaizen: [
      { id: "op", label: "Mesa PCP • Ordem de Produção", x: 0.32, y: 0.54, standX: 0.32, standY: 0.66, task: "order" },
      { id: "kz", label: "Quadro Pareto & 5W2H", x: 0.74, y: 0.56, standX: 0.72, standY: 0.68, task: "kaizen" }
    ],
    almoxarifado: [
      { id: "kit", label: "Bancada Separação & Kitting", x: 0.42, y: 0.60, standX: 0.42, standY: 0.70, task: "kitting" },
      { id: "res", label: "Baia Resíduos CONAMA 275", x: 0.75, y: 0.58, standX: 0.73, standY: 0.68, task: "waste" }
    ],
    prensa01: [
      { id: "abast", label: "Abastecer Postos 01 e 02", x: 0.44, y: 0.62, standX: 0.44, standY: 0.71, task: "supply" },
      { id: "qual", label: "Bancada Inspeção Qualidade", x: 0.75, y: 0.57, standX: 0.70, standY: 0.67, task: "quality" }
    ]
  },

  /* Roteiro pedagógico de 8 etapas do Assistente de Produção */
  stages: [
    {
      id: "st1",
      title: "01. Vestiário SST — Seleção de EPIs",
      targetSector: "portaria",
      objective: "Vá à Portaria SST e selecione apenas os 5 EPIs adequados para estamparia e manuseio de chapas (cuidado com distratores)."
    },
    {
      id: "st2",
      title: "02. Sala Kaizen/PCP — Interpretar OP",
      targetSector: "kaizen",
      objective: "Vá à Sala Kaizen, leia a OP-2026-041 (40 peças) e calcule a necessidade bruta de cada material da lista técnica."
    },
    {
      id: "st3",
      title: "03. Almoxarifado — Separação & Kitting",
      targetSector: "almoxarifado",
      objective: "Separe os componentes no endereço correto (atenção: M8 × M6 e caixas sem etiqueta) e monte os kits."
    },
    {
      id: "st4",
      title: "04. Linha A — Abastecimento em Tempo Real",
      targetSector: "prensa01",
      objective: "Abasteça os Postos 01 e 02 sem deixar o buffer zerar até concluir as 40 peças da OP (responda às ocorrências!)."
    },
    {
      id: "st5",
      title: "05. Linha A — Inspeção de Qualidade",
      targetSector: "prensa01",
      objective: "Na bancada da Linha A, meça as 5 amostras do lote (Ø 10,0 ± 0,2 mm e 90° ± 1°) e segregue peças fora de tolerância."
    },
    {
      id: "st6",
      title: "06. Almoxarifado — Resíduos CONAMA 275",
      targetSector: "almoxarifado",
      objective: "Segregue os resíduos gerados no turno nas cores padrão da Resolução CONAMA 275."
    },
    {
      id: "st7",
      title: "07. Sala Kaizen — Pareto Real, Ishikawa & 5W2H",
      targetSector: "kaizen",
      objective: "Retorne à Sala Kaizen, analise o Pareto gerado pelas paradas reais do seu turno e aprove o plano 5W2H."
    }
  ],

  /* 1. EPIs com distratores reais */
  epis: [
    { id: "capacete", icon: "⛑️", name: "Capacete Classe B", norm: "Impacto / Elétrico", required: true },
    { id: "oculos", icon: "🥽", name: "Óculos Ampla Visão", norm: "Projeção de cavacos", required: true },
    { id: "auricular", icon: "🎧", name: "Abafador 24 dB", norm: "Ruído Prensa (88 dB)", required: true },
    { id: "luvas", icon: "🧤", name: "Luva de Raspa / Anticorte", norm: "Manuseio chapas cortantes", required: true },
    { id: "botina", icon: "🥾", name: "Botina Biqueira Composite", norm: "Queda de peças metálicas", required: true },
    { id: "luva_nitrilica", icon: "🧪", name: "Luva Nitrílica Fina", norm: "Distrator: Laboratório químico", required: false },
    { id: "avental_aluminizado", icon: "🔥", name: "Avental Aluminizado 1000°C", norm: "Distrator: Alto-forno / Fundição", required: false },
    { id: "mascara_vapor", icon: "😷", name: "Respirador Vapores Orgânicos", norm: "Distrator: Cabine pintura solvente", required: false }
  ],

  tools: [
    { id: "prancheta", icon: "📋", name: "Prancheta OP-2026-041", norm: "Apontamento PCP" },
    { id: "paquimetro", icon: "📏", name: "Paquímetro Digital 150mm", norm: "Metrologia / Qualidade" },
    { id: "pareto_kit", icon: "📈", name: "Coletor OEE / Pareto", norm: "Análise de Paradas" }
  ],

  /* 2. Ordem de Produção (OP) */
  order: {
    code: "OP-2026-041",
    partCode: "SUP-402",
    partName: "Suporte Estrutural Chassi",
    targetQty: 40,
    batchSize: 10,
    bom: [
      { id: "chapa_m8", code: "CH-1020", name: "Chapa Aço SAE 1020 (2,5 mm)", perUnit: 1, unit: "un" },
      { id: "parafuso_m8", code: "PAR-M8", name: "Parafuso Sextavado M8x25 Zincado", perUnit: 4, unit: "un" },
      { id: "arruela_m8", code: "ARR-M8", name: "Arruela de Pressão M8", perUnit: 4, unit: "un" },
      { id: "porca_m8", code: "POR-M8", name: "Porca Autotravante M8", perUnit: 4, unit: "un" }
    ]
  },

  /* 3. Endereços do Almoxarifado com distratores (M6 x M8 e item sem etiqueta) */
  materials: [
    { id: "chapa_m8", address: "RUA-A01", code: "CH-1020", name: "Chapa Aço SAE 1020", valid: true, note: "Lote #884 • FIFO OK" },
    { id: "chapa_al", address: "RUA-A02", code: "CH-AL02", name: "Chapa Alumínio Naval 2mm", valid: false, note: "Distrator: Liga incorreta" },
    { id: "parafuso_m8", address: "RUA-B01", code: "PAR-M8", name: "Parafuso Sextavado M8x25", valid: true, note: "Rosca métrica M8 • Spec OP" },
    { id: "parafuso_m6", address: "RUA-B02", code: "PAR-M6", name: "Parafuso Sextavado M6x20", valid: false, note: "Distrator: Bitola M6 (não monta!)" },
    { id: "arruela_m8", address: "RUA-C01", code: "ARR-M8", name: "Arruela de Pressão M8", valid: true, note: "Caixa lacrada • Spec OP" },
    { id: "porca_m8", address: "RUA-C02", code: "POR-M8", name: "Porca Autotravante M8", valid: true, note: "Caixa lacrada • Spec OP" },
    { id: "sem_etiqueta", address: "RUA-D04", code: "SEM-ID", name: "Caixa Metálica sem Etiqueta", valid: false, note: "Distrator: Sem rastreabilidade 5S" }
  ],

  /* 4. Ocorrências de chão de fábrica (decisão ética & SST) */
  occurrences: [
    {
      id: "occ_oleo",
      triggerAtQty: 12,
      title: "Vazamento de óleo hidráulico sob a Prensa 01",
      desc: "Você nota uma poça de fluido hidráulico se espalhando próximo ao pedal da Prensa 01.",
      options: [
        {
          label: "Parar linha, sinalizar área e acionar Manutenção (+8 min)",
          stopMinutes: 8,
          stopCause: "Contenção preventiva vazamento hidráulico",
          category: "Segurança / Manutenção",
          sstDelta: 10,
          reworkAdd: 0,
          feedback: "Decisão segura! Evitou queda e dano grave à bomba hidráulica."
        },
        {
          label: "Ignorar vazamento para não perder ritmo de produção",
          stopMinutes: 22,
          stopCause: "Falha crítica pressão hidráulica + interdição SST",
          category: "Falha Operacional",
          sstDelta: -25,
          reworkAdd: 2,
          feedback: "A prensa perdeu pressão minutos depois e houve incidente de escorregamento!"
        }
      ]
    },
    {
      id: "occ_epi_colega",
      triggerAtQty: 26,
      title: "Operador do Posto 02 sem óculos e com grade entreaberta",
      desc: "Para agilizar o encaixe das porcas M8, um colega retirou os óculos embaçados e deixou a proteção lateral aberta.",
      options: [
        {
          label: "Interromper posto, orientar uso do EPI e fechar grade (+4 min)",
          stopMinutes: 4,
          stopCause: "Bloqueio preventivo SST / Readequação proteção",
          category: "Segurança / NR-12",
          sstDelta: 10,
          reworkAdd: 0,
          feedback: "Excelente postura ética e preventiva! Posto retomado em condição segura."
        },
        {
          label: "Deixar continuar para bater a meta do turno",
          stopMinutes: 15,
          stopCause: "Parada por auditoria interna de segurança",
          category: "Não Conformidade SST",
          sstDelta: -25,
          reworkAdd: 0,
          feedback: "A supervisão auditou o posto em condição insegura e bloqueou a linha."
        }
      ]
    }
  ],

  /* 5. Amostragem real de Qualidade (Nominal: Furo 10,0 ± 0,2 mm | Dobra 90,0° ± 1,0°) */
  qualitySamples: [
    { id: "am1", code: "AM-01", holeMm: 10.04, angleDeg: 90.1, ok: true },
    { id: "am2", code: "AM-02", holeMm: 9.88, angleDeg: 89.4, ok: true },
    { id: "am3", code: "AM-03", holeMm: 10.36, angleDeg: 91.7, ok: false },
    { id: "am4", code: "AM-04", holeMm: 10.11, angleDeg: 90.0, ok: true },
    { id: "am5", code: "AM-05", holeMm: 9.64, angleDeg: 88.2, ok: false }
  ],

  /* 6. Segregação CONAMA 275 */
  wastes: [
    { id: "w_cavaco", name: "Retalhos e cavacos de chapa aço SAE 1020", correctColor: "amarelo" },
    { id: "w_papelao", name: "Caixas de papelão dos parafusos M8", correctColor: "azul" },
    { id: "w_plastico", name: "Filme stretch limpo das embalagens", correctColor: "vermelho" },
    { id: "w_estopa", name: "Estopas contaminadas com óleo hidráulico", correctColor: "laranja" },
    { id: "w_organico", name: "Restos orgânicos do intervalo", correctColor: "marrom" }
  ],

  conamaColors: [
    { id: "amarelo", label: "Amarelo (Metal)" },
    { id: "azul", label: "Azul (Papel/Papelão)" },
    { id: "vermelho", label: "Vermelho (Plástico)" },
    { id: "laranja", label: "Laranja (Perigoso/Contaminado)" },
    { id: "marrom", label: "Marrom (Orgânico)" },
    { id: "verde", label: "Verde (Vidro)" }
  ]
});