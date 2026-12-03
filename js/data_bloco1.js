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

  /* Coordenadas normalizadas (0..1) sobre o Pátio Industrial 16:9 */
  sectors: {
    portaria: {
      id: "portaria",
      name: "Portaria SST",
      code: "SETOR-01 // NR-6",
      x: 0.24,
      y: 0.44,
      color: "#22d3ee",
      prompt: "Entrar na Portaria SST (Equipar EPIs)"
    },
    prensa01: {
      id: "prensa01",
      name: "Linha A — Prensa 01",
      code: "SETOR-02 // NR-12",
      x: 0.56,
      y: 0.35,
      color: "#f59e0b",
      prompt: "Entrar na Linha A — Prensa 01"
    },
    almoxarifado: {
      id: "almoxarifado",
      name: "Almoxarifado Central",
      code: "SETOR-03 // PROGRAMA 5S",
      x: 0.78,
      y: 0.58,
      color: "#38bdf8",
      prompt: "Entrar no Almoxarifado (Auditoria 5S)"
    },
    kaizen: {
      id: "kaizen",
      name: "Sala Kaizen & Engenharia",
      code: "SETOR-04 // PARETO & 5W2H",
      x: 0.43,
      y: 0.72,
      color: "#10b981",
      prompt: "Entrar na Sala Kaizen"
    }
  },

  encounters: [
    {
      id: "enc01",
      title: "Encontro 01 — Integração & Segurança NR-6",
      targetSector: "portaria",
      objective: "Vá até a Portaria SST (marcador ciano), pressione [E] e equipe os 5 EPIs obrigatórios.",
      kpiBonus: { oee: 4, sst: 24, fluxo: 4 }
    },
    {
      id: "enc02",
      title: "Encontro 02 — Proteção de Máquinas NR-12 (Prensa 01)",
      targetSector: "prensa01",
      objective: "Siga o GPS até a Linha A — Prensa 01, pressione [E] e valide a cortina de luz, comando bimanual e vazamento.",
      kpiBonus: { oee: 8, sst: 22, fluxo: 5 }
    },
    {
      id: "enc03",
      title: "Encontro 03 — Organização 5S no Almoxarifado",
      targetSector: "almoxarifado",
      objective: "Acesse o Almoxarifado Central [E] e execute os 5 sensos (Seiri, Seiton, Seiso, Seiketsu, Shitsuke) liberando o corredor.",
      kpiBonus: { oee: 9, sst: 8, fluxo: 26 }
    },
    {
      id: "enc04",
      title: "Encontro 04 — Gargalos & Pareto 80/20 (Sala Kaizen)",
      targetSector: "kaizen",
      objective: "Vá até a Sala Kaizen [E], analise o histórico de paradas (exportável em .CSV) e identifique o gargalo vital (80/20).",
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