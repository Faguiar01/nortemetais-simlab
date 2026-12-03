window.SimLab = window.SimLab || {};

window.SimLab.DATA = {
  assetsBase: "assets/",
  assetKeys: ["patio", "portaria", "prensa01", "almoxarifado", "kaizen"],

  epis: [
    { id: "capacete", icon: "⛑️", name: "Capacete Classe B", norm: "NR-6 • Impacto / Elétrico" },
    { id: "oculos", icon: "🥽", name: "Óculos Ampla Visão", norm: "NR-6 • Projeção de Cavacos" },
    { id: "auricular", icon: "🎧", name: "Abafador 24 dB", norm: "NR-6 / NR-15 • Ruído Prensa" },
    { id: "luvas", icon: "🧤", name: "Luvas de Raspa / Anticorte", norm: "NR-6 • Manuseio Chapas" },
    { id: "botina", icon: "🥾", name: "Botina Biqueira Composite", norm: "NR-6 • Esmagamento" }
  ],

  tools: [
    { id: "prancheta", icon: "📋", name: "Prancheta Auditoria 5S", norm: "Diagnóstico Visual" },
    { id: "checklist_nr12", icon: "🛡️", name: "Terminal NR-12 / LOTO", norm: "Bloqueio e Proteção" },
    { id: "pareto_kit", icon: "📈", name: "Coletor OEE / Pareto", norm: "Análise de Paradas" }
  ],

  sectors: {
    portaria: {
      id: "portaria",
      name: "Portaria SST",
      code: "SETOR-01 // NR-6",
      x: 0.25,
      y: 0.66,
      color: "#22d3ee",
      prompt: "Entrar pela porta da Portaria SST",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.34, y: 0.78 },
      interiorExit: { x: 0.20, y: 0.82 },
      walkBounds: { minX: 0.16, maxX: 0.84, minY: 0.54, maxY: 0.88 },
      obstacles: [
        { x: 0.50, y: 0.52, rx: 0.18, ry: 0.08 }
      ]
    },
    prensa01: {
      id: "prensa01",
      name: "Linha A — Prensa 01",
      code: "SETOR-02 // NR-12",
      x: 0.49,
      y: 0.32,
      color: "#f59e0b",
      prompt: "Entrar no Galpão — Prensa 01",
      interiorScale: 0.24,
      interiorSpawn: { x: 0.42, y: 0.81 },
      interiorExit: { x: 0.36, y: 0.86 },
      walkBounds: { minX: 0.14, maxX: 0.88, minY: 0.50, maxY: 0.89 },
      /* Colisores físicos: Prensa Hidráulica + Grade Amarela + Caçamba Azul de Peças */
      obstacles: [
        { x: 0.48, y: 0.50, rx: 0.20, ry: 0.14 },
        { x: 0.20, y: 0.74, rx: 0.14, ry: 0.12 }
      ]
    },
    almoxarifado: {
      id: "almoxarifado",
      name: "Almoxarifado Central",
      code: "SETOR-03 // PROGRAMA 5S",
      x: 0.25,
      y: 0.36,
      color: "#38bdf8",
      prompt: "Entrar no Almoxarifado Central",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.32, y: 0.79 },
      interiorExit: { x: 0.18, y: 0.83 },
      walkBounds: { minX: 0.14, maxX: 0.85, minY: 0.52, maxY: 0.88 },
      obstacles: [
        { x: 0.50, y: 0.50, rx: 0.16, ry: 0.09 }
      ]
    },
    kaizen: {
      id: "kaizen",
      name: "Sala Kaizen & Engenharia",
      code: "SETOR-04 // PARETO & 5W2H",
      x: 0.78,
      y: 0.44,
      color: "#10b981",
      prompt: "Entrar pela porta da Sala Kaizen",
      interiorScale: 0.23,
      interiorSpawn: { x: 0.32, y: 0.79 },
      interiorExit: { x: 0.18, y: 0.83 },
      walkBounds: { minX: 0.14, maxX: 0.85, minY: 0.54, maxY: 0.88 },
      obstacles: [
        { x: 0.52, y: 0.62, rx: 0.17, ry: 0.09 }
      ]
    }
  },

  encounters: [
    {
      id: "enc01",
      title: "Encontro 01 — Integração & Segurança NR-6",
      targetSector: "portaria",
      objective: "Vá até a Portaria SST (guarida na entrada), pressione [E] e equipe os 5 EPIs obrigatórios.",
      kpiBonus: { oee: 4, sst: 24, fluxo: 4 }
    },
    {
      id: "enc02",
      title: "Encontro 02 — Proteção de Máquinas NR-12 (Prensa 01)",
      targetSector: "prensa01",
      objective: "Siga o GPS até a Linha A — Prensa 01, entre no galpão [E] e valide a cortina de luz, bimanual e contenção.",
      kpiBonus: { oee: 8, sst: 22, fluxo: 5 }
    },
    {
      id: "enc03",
      title: "Encontro 03 — Organização 5S no Almoxarifado",
      targetSector: "almoxarifado",
      objective: "Acesse o Almoxarifado Central [E] e caminhe pelos pontos para aplicar os 5 sensos (5S).",
      kpiBonus: { oee: 9, sst: 8, fluxo: 26 }
    },
    {
      id: "enc04",
      title: "Encontro 04 — Gargalos & Pareto 80/20 (Sala Kaizen)",
      targetSector: "kaizen",
      objective: "Vá até a Sala Kaizen [E] (porta azul sob a placa Norte Metais) e identifique o gargalo vital (80/20).",
      kpiBonus: { oee: 11, sst: 4, fluxo: 10 }
    },
    {
      id: "enc05",
      title: "Encontro 05 — Ishikawa & Plano de Ação 5W2H",
      targetSector: "kaizen",
      objective: "Na Sala Kaizen [E], consolide a causa-raiz no Diagrama de Ishikawa e aprove o plano 5W2H do turno.",
      kpiBonus: { oee: 12, sst: 8, fluxo: 12 }
    }
  ],

  stoppagesCsv: [
    { linha: "Linha A", equipamento: "Prensa Hidráulica 01", motivo: "Falha sensor cortina de luz NR-12", minutos: 145, ocorrencias: 6 },
    { linha: "Linha A", equipamento: "Prensa Hidráulica 01", motivo: "Microvazamento bloco hidráulico", minutos: 95, ocorrencias: 4 },
    { linha: "Linha B", equipamento: "Alimentador Bobina 02", motivo: "Atraso entrega insumo (corredor obstruído)", minutos: 70, ocorrencias: 5 },
    { linha: "Linha B", equipamento: "Guilhotina CNC", motivo: "Setup troca de ferramenta sem padrão 5S", minutos: 55, ocorrencias: 3 },
    { linha: "Linha C", equipamento: "Célula Solda MIG", motivo: "Troca de bico / limpeza bocal", minutos: 25, ocorrencias: 4 },
    { linha: "Linha C", equipamento: "Esteira Saída", motivo: "Ajuste guia lateral", minutos: 15, ocorrencias: 2 }
  ]
};