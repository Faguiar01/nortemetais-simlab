/* ==========================================================================
   NorteMetais SimLab 4.0 — Dados do Bloco 1 (Encontros 1 a 4)
   Arquitetura global window.SimLab (100% compatível com execução offline)
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.DATA = {
  teacherPin: "SENAI",

  /* Opções do Criador de Avatar */
  avatarOptions: {
    skins: [
      { id: "s1", label: "Claro", hex: "#fde2c4" },
      { id: "s2", label: "Bege", hex: "#f1c29b" },
      { id: "s3", label: "Dourado", hex: "#d99b6c" },
      { id: "s4", label: "Pardo", hex: "#b5764c" },
      { id: "s5", label: "Escuro", hex: "#7d4a2d" },
      { id: "s6", label: "Profundo", hex: "#4d2c1b" }
    ],
    hairStyles: [
      { id: "curto", label: "Curto" },
      { id: "cacheado", label: "Cacheado" },
      { id: "longo", label: "Longo" },
      { id: "coque", label: "Coque" },
      { id: "careca", label: "Raspado" }
    ],
    hairColors: [
      { id: "h1", label: "Preto", hex: "#1e293b" },
      { id: "h2", label: "Castanho", hex: "#5c3a21" },
      { id: "h3", label: "Loiro", hex: "#d4a441" },
      { id: "h4", label: "Ruivo", hex: "#b44726" },
      { id: "h5", label: "Azul SENAI", hex: "#2563eb" }
    ],
    uniforms: [
      { id: "u1", label: "Azul Industrial", hex: "#1d4ed8" },
      { id: "u2", label: "Verde SST", hex: "#047857" },
      { id: "u3", label: "Cinza Grafite", hex: "#334155" },
      { id: "u4", label: "Laranja Logística", hex: "#ea580c" },
      { id: "u5", label: "Vinho Qualidade", hex: "#9f1239" }
    ],
    accessories: [
      { id: "nenhum", label: "Nenhum" },
      { id: "oculos", label: "Óculos Grau" },
      { id: "cracha", label: "Crachá VIP" },
      { id: "fone", label: "Protetor Pescoço" }
    ]
  },

  /* 6 Prédios do Parque Industrial Isométrico */
  buildings: [
    {
      id: "portaria",
      name: "Portaria & Central SST",
      shortName: "Portaria SST",
      icon: "🦺",
      minEncounter: 1,
      available: true,
      gx: 1.8,
      gy: 6.4,
      w: 2.2,
      d: 1.9,
      h: 1.5,
      roofColor: "#0284c7",
      wallLeft: "#e0f2fe",
      wallRight: "#bae6fd",
      doorSide: "front",
      desc: "Vestiário NR-6 (EPIs) e Ilha de Coleta Seletiva (CONAMA 275)",
      subtitle: "NR-6 • Equipamentos de Proteção Individual e Gestão de Resíduos"
    },
    {
      id: "galpao",
      name: "Galpão de Produção",
      shortName: "Galpão Prod.",
      icon: "🏭",
      minEncounter: 1,
      available: true,
      gx: 4.9,
      gy: 3.1,
      w: 3.5,
      d: 2.7,
      h: 2.2,
      roofColor: "#2563eb",
      wallLeft: "#f1f5f9",
      wallRight: "#cbd5e1",
      doorSide: "front",
      desc: "Linhas A, B e C • Diagnóstico de Paradas, 5S e Ergonomia (NR-17)",
      subtitle: "Chão de Fábrica • Apontamento de Paradas, 5S e NR-17"
    },
    {
      id: "almoxarifado",
      name: "Almoxarifado & Logística",
      shortName: "Almoxarifado",
      icon: "📦",
      minEncounter: 3,
      available: true,
      gx: 1.6,
      gy: 2.3,
      w: 2.3,
      d: 2.0,
      h: 1.7,
      roofColor: "#d97706",
      wallLeft: "#fef3c7",
      wallRight: "#fde68a",
      doorSide: "front",
      desc: "Fluxo de Materiais, Diagrama Espaguete e Endereçamento",
      subtitle: "Logística Interna • Layout, Estoque e Movimentação"
    },
    {
      id: "kaizen",
      name: "Sala Kaizen & Qualidade",
      shortName: "Sala Kaizen",
      icon: "📊",
      minEncounter: 4,
      available: true,
      gx: 6.2,
      gy: 6.6,
      w: 2.3,
      d: 1.9,
      h: 1.6,
      roofColor: "#059669",
      wallLeft: "#ecfdf5",
      wallRight: "#a7f3d0",
      doorSide: "front",
      desc: "Pareto das Paradas, Espinha de Peixe (Ishikawa) e Plano 5W2H",
      subtitle: "Engenharia da Qualidade • Análise de Causa Raiz e Kaizen"
    },
    {
      id: "manutencao",
      name: "Oficina de Manutenção",
      shortName: "Manutenção",
      icon: "🔧",
      minEncounter: 5,
      available: false,
      gx: 8.8,
      gy: 3.4,
      w: 2.1,
      d: 1.9,
      h: 1.5,
      roofColor: "#64748b",
      wallLeft: "#e2e8f0",
      wallRight: "#cbd5e1",
      doorSide: "front",
      desc: "Entrega 2 (Bloco 2): TPM, MTBF/MTTR e Bloqueio LOTO",
      subtitle: "Em breve — Entrega 2"
    },
    {
      id: "industria40",
      name: "Centro Indústria 4.0",
      shortName: "Lab 4.0 / IoT",
      icon: "🤖",
      minEncounter: 9,
      available: false,
      gx: 8.9,
      gy: 6.5,
      w: 2.2,
      d: 2.0,
      h: 1.9,
      roofColor: "#7c3aed",
      wallLeft: "#ede9fe",
      wallRight: "#ddd6fe",
      doorSide: "front",
      desc: "Entregas 3–5: Sensores IoT, CLP, Gêmeo Digital e ESG",
      subtitle: "Em breve — Blocos 3 a 5"
    }
  ],

  /* EPIs obrigatórios na Portaria (NR-6) */
  epis: [
    { id: "capacete", name: "Capacete Classe B", icon: "⛑️", norm: "NR-6", required: true, desc: "Proteção contra impacto e queda de peças." },
    { id: "oculos", name: "Óculos de Segurança", icon: "🥽", norm: "NR-6", required: true, desc: "Proteção contra cavacos e respingos." },
    { id: "protetor", name: "Protetor Auricular", icon: "🎧", norm: "NR-6 / NR-15", required: true, desc: "Redução de ruído acima de 85 dB nas prensas." },
    { id: "luva", name: "Luva Antecorte", icon: "🧤", norm: "NR-6", required: true, desc: "Manuseio de chapas metálicas sem cortes." },
    { id: "bota", name: "Bota Biqueira Aço", icon: "🥾", norm: "NR-6", required: true, desc: "Proteção contra esmagamento e piso escorregadio." },
    { id: "relogio", name: "Relógio / Adornos", icon: "⌚", norm: "PROIBIDO NR-12", required: false, desc: "Risco grave de agarramento em partes móveis!" }
  ],

  /* Resíduos para triagem CONAMA 275 (Portaria / Central SST) */
  wastes: [
    { id: "w1", item: "Aparas de chapa de aço (Linha A)", icon: "🔩", correctBin: "amarelo", tip: "Metal → Coletor Amarelo" },
    { id: "w2", item: "Caixas de papelão das embalagens", icon: "📦", correctBin: "azul", tip: "Papel/Papelão → Coletor Azul" },
    { id: "w3", item: "Filme stretch plástico rasgado", icon: "🧴", correctBin: "vermelho", tip: "Plástico → Coletor Vermelho" },
    { id: "w4", item: "Estopa contaminada com óleo solúvel", icon: "🛢️", correctBin: "laranja", tip: "Resíduo Perigoso (Classe I) → Coletor Laranja" }
  ],

  wasteBins: [
    { id: "azul", label: "Azul (Papel)", color: "#2563eb" },
    { id: "vermelho", label: "Vermelho (Plástico)", color: "#dc2626" },
    { id: "amarelo", label: "Amarelo (Metal)", color: "#eab308" },
    { id: "laranja", label: "Laranja (Perigosos)", color: "#ea580c" }
  ],

  /* Registro realístico de paradas da semana na NorteMetais (base para Diagnóstico e Pareto) */
  stoppageRecords: [
    { id: "P01", line: "Linha A", machine: "Prensa Excêntrica 01", cause: "Troca de Ferramental (Setup)", minutes: 145, freq: 6, category: "Método" },
    { id: "P02", line: "Linha B", machine: "Torno CNC 02", cause: "Falta de Matéria-Prima (Atraso Almox.)", minutes: 118, freq: 9, category: "Material" },
    { id: "P03", line: "Linha A", machine: "Prensa Excêntrica 01", cause: "Superaquecimento / Falha Sensor", minutes: 74, freq: 4, category: "Máquina" },
    { id: "P04", line: "Linha C", machine: "Bancada Montagem 03", cause: "Busca por Ferramenta Fora do Lugar (5S)", minutes: 58, freq: 14, category: "Meio Ambiente" },
    { id: "P05", line: "Linha B", machine: "Torno CNC 02", cause: "Ajuste de Medida Fora de Tolerância", minutes: 35, freq: 5, category: "Medição" },
    { id: "P06", line: "Linha C", machine: "Bancada Montagem 03", cause: "Pausa por Fadiga / Postura Inadequada", minutes: 20, freq: 4, category: "Mão de Obra" }
  ],

  /* Pontos de 5S no Galpão */
  fiveSItems: [
    { id: "seiri", sense: "1S • Seiri (Utilização)", icon: "🗑️", desc: "Retirar 12 sucatas e caixas quebradas encostadas na Prensa 01.", gainSST: 7, gainOEE: 3 },
    { id: "seiton", sense: "2S • Seiton (Organização)", icon: "🧰", desc: "Criar quadro de sombras numerado para chaves e paquímetros.", gainSST: 6, gainOEE: 5 },
    { id: "seiso", sense: "3S • Seiso (Limpeza)", icon: "🧹", desc: "Limpar vazamento de óleo no corredor da Linha B (risco de queda).", gainSST: 8, gainOEE: 2 },
    { id: "seiketsu", sense: "4S • Seiketsu (Padronização)", icon: "🎨", desc: "Demarcar faixas amarelas de segurança e áreas de paletes.", gainSST: 7, gainOEE: 2 },
    { id: "shitsuke", sense: "5S • Shitsuke (Disciplina)", icon: "📋", desc: "Instituir checklist visual de 3 minutos na troca de turno.", gainSST: 6, gainOEE: 3 }
  ],

  /* Trilha dos Encontros (Bloco 1 ativo + mapa dos demais blocos) */
  encounters: [
    {
      id: 1,
      block: "Bloco 1",
      code: "E01-DIAG",
      shortLabel: "Enc. 1 • Diagnóstico",
      title: "A planta não para de parar",
      theme: "Integração, NR-6 básica e Diagnóstico inicial da NorteMetais",
      implemented: true,
      defaultUnlocked: true,
      offlineTasks: [
        {
          id: "e1_off1",
          title: "Dinâmica em Sala: Mapa de Papéis da Squad",
          desc: "Definir quem na equipe assume Segurança (SST), Produção, Logística e Qualidade no papel/quadro.",
          placeholder: "Registre os papéis da squad (ex.: Ana - SST, Lucas - Qualidade)..."
        },
        {
          id: "e1_off2",
          title: "Levantamento no Caderno: 3 maiores dores da fábrica",
          desc: "Após circular pela planta virtual, anotar no caderno os 3 sintomas mais críticos observados.",
          placeholder: "Liste os 3 problemas críticos encontrados pela squad..."
        }
      ],
      simTasks: [
        { id: "e1_sim_epi", label: "Equipar os 5 EPIs obrigatórios (sem adornos) na Portaria SST", checkKey: "epiReady" },
        { id: "e1_sim_galpao", label: "Inspecionar o Galpão e registrar o Diagnóstico das 3 Linhas", checkKey: "diagCompleted" }
      ]
    },
    {
      id: 2,
      block: "Bloco 1",
      code: "E02-SST",
      shortLabel: "Enc. 2 • SST & Meio Amb.",
      title: "Zero Acidentes & CONAMA 275",
      theme: "NR-6, NR-12 (Proteção de Máquinas) e Coleta Seletiva Industrial",
      implemented: true,
      defaultUnlocked: false,
      offlineTasks: [
        {
          id: "e2_off1",
          title: "Mapa de Riscos em Cartolina (NR-5)",
          desc: "Desenhar no papel os círculos de risco Físico (verde), Químico (vermelho), Ergonômico (amarelo) e Acidente (azul).",
          placeholder: "Qual risco apareceu com maior gravidade na Linha A?"
        },
        {
          id: "e2_off2",
          title: "Checklist de NR-12 na oficina do SENAI",
          desc: "Comparar a proteção de emergência do SimLab com uma máquina real do laboratório presencial.",
          placeholder: "Anote um dispositivo de segurança observado na oficina real..."
        }
      ],
      simTasks: [
        { id: "e2_sim_waste", label: "Separar corretamente os 4 resíduos industriais (CONAMA 275) na Portaria", checkKey: "wasteCompleted" },
        { id: "e2_sim_nr12", label: "Ativar a Cortina de Luz / Botão de Emergência NR-12 na Prensa 01 (Galpão)", checkKey: "nr12Fixed" }
      ]
    },
    {
      id: 3,
      block: "Bloco 1",
      code: "E03-5S",
      shortLabel: "Enc. 3 • 5S, Fluxo & Ergo",
      title: "Ordem, Fluxo Enxuto e Ergonomia",
      theme: "Programa 5S, Diagrama Espaguete, Almoxarifado e NR-17",
      implemented: true,
      defaultUnlocked: false,
      offlineTasks: [
        {
          id: "e3_off1",
          title: "Auditoria 5S Relâmpago na Sala/Bancada",
          desc: "Aplicar os 5 sensos na própria mesa de trabalho da equipe e dar nota de 0 a 10 antes/depois.",
          placeholder: "Nota 5S da bancada da equipe (Antes → Depois)..."
        },
        {
          id: "e3_off2",
          title: "Desenho do Diagrama Espaguete",
          desc: "Ativar a camada 'Espaguete' no mapa, medir os metros desperdiçados e esboçar o novo fluxo no caderno.",
          placeholder: "Quantos metros por turno o novo layout economizou?"
        }
      ],
      simTasks: [
        { id: "e3_sim_5s", label: "Aplicar os 5 sensos do 5S no Galpão de Produção", checkKey: "fiveSCompleted" },
        { id: "e3_sim_ergo", label: "Ajustar altura da bancada e tapete antifadiga (NR-17) no Galpão", checkKey: "ergoFixed" },
        { id: "e3_sim_layout", label: "Reorganizar o Layout Celular e Endereçamento no Almoxarifado", checkKey: "layoutFixed" }
      ]
    },
    {
      id: 4,
      block: "Bloco 1",
      code: "E04-KAIZEN",
      shortLabel: "Enc. 4 • Qualidade & Kaizen",
      title: "Atacando a Causa Raiz (Pareto + 5W2H)",
      theme: "Gráfico de Pareto, Ishikawa (6M) e Plano de Ação Kaizen",
      implemented: true,
      defaultUnlocked: false,
      offlineTasks: [
        {
          id: "e4_off1",
          title: "Planilha / Gráfico de Pareto no Excel ou Caderno",
          desc: "Exportar o arquivo .CSV de paradas da Prancheta e validar a regra 80/20 fora do simulador.",
          placeholder: "Quais 2 causas somam mais de 55% do tempo parado?"
        },
        {
          id: "e4_off2",
          title: "Mini Pitch Kaizen (3 minutos)",
          desc: "Apresentar para a turma o Plano 5W2H da equipe defendendo a meta de OEE da NorteMetais.",
          placeholder: "Resumo da proposta de melhoria apresentada no pitch..."
        }
      ],
      simTasks: [
        { id: "e4_sim_pareto", label: "Identificar o gargalo nº 1 no Gráfico de Pareto (Sala Kaizen)", checkKey: "paretoSolved" },
        { id: "e4_sim_ishikawa", label: "Classificar causas nos 6M e aprovar Plano 5W2H (Sala Kaizen)", checkKey: "kaizenSolved" }
      ]
    },
    {
      id: 5,
      block: "Bloco 2",
      code: "E05-TPM",
      shortLabel: "Enc. 5–8 • Manutenção & TPM",
      title: "Entrega 2: Confiabilidade, LOTO e MTBF",
      theme: "Módulo previsto para a Entrega 2 do Plano Modular",
      implemented: false,
      defaultUnlocked: false,
      offlineTasks: [],
      simTasks: []
    },
    {
      id: 9,
      block: "Blocos 3–5",
      code: "E09-I40",
      shortLabel: "Enc. 9–20 • Indústria 4.0 & ESG",
      title: "Entregas 3 a 5: IoT, CLP, PCP e Sustentabilidade",
      theme: "Módulos previstos para as próximas entregas modulares",
      implemented: false,
      defaultUnlocked: false,
      offlineTasks: [],
      simTasks: []
    }
  ]
};