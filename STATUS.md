# STATUS.md — Memória do Projeto: **Bryan's Game**

> Leia este arquivo primeiro ao abrir o projeto em outro computador para retomar o contexto imediatamente.

## 1. Resumo do Jogo e Stack Técnica
- **Gênero:** Vertical Shoot 'Em Up (shmup) mobile-first inspirado em *Galaxy Attack: Alien Shooter* e *Sky Force Reloaded*.
- **Estrutura:** Campanha curta e intensa de **5 fases**, cada uma com ondas progressivas de inimigos e um **boss exclusivo** ao final. Ao derrotar o 5º boss, exibe uma **tela final especial** com foto, áudio e mensagem personalizada.
- **Stack:** HTML5 Canvas + CSS3 + JavaScript vanilla (ES6+) + Web Audio API + PWA (`manifest.json`). Zero dependências de build/npm — roda direto abrindo `index.html` no navegador ou via servidor estático.
- **Controles:**
  - Mobile: toque/arraste relativo em qualquer lugar da tela (tiro automático).
  - Desktop: mouse drag ou `WASD` / Setas, `Espaço` para Bomba EMP, `P` / `Esc` para pausar.

---

## 2. Mapa de Pastas e Arquivos Principais
```text
Bryan's Game/
├── index.html          # Estrutura mobile-first, HUD, menu 9:16, tela final e tags <audio>
├── style.css           # Visual neon synthwave, LEDs pulsantes do menu, HUD e responsividade
├── config.js           # Configuração fácil: título, mensagem final, caminhos de foto/áudio
├── audio.js            # AudioManager (Web Audio API): Master Bus + SFX em camadas + suporte híbrido a MP3
├── game.js             # Engine completa: sprite cache de projéteis, 5 fases, IA, 5 bosses, menu FX e loop de áudio
├── manifest.json       # Manifesto PWA
├── STATUS.md           # Este arquivo (memória do projeto)
├── .gitignore          # Exclusões de arquivos temporários/sistema/IDEs
├── Musicas/            # Trilhas MP3 originais (menu, fases 1–5 e bosses 1–5)
└── assets/
    ├── Sci-fi_space_shooter_start_menu_7d3b2ade_2K.jpg  # Arte principal 9:16 do menu
    ├── LEIA-ME.txt     # Instruções para colocar final-foto.jpg e final-audio.mp3
    ├── bg/             # Backgrounds espaciais verticais (stage_1.jpg..stage_5.jpg + ..jpg guardado sem uso)
    ├── sprites/        # Sprites PNG transparentes (jogador, inimigos, bosses, retratos e GIFs de referência)
    └── sfx/            # Pasta opcional para substituir SFX por MP3 + LEIA-ME.txt
```

---

## 3. O Que Já Está Implementado e Funcionando
- **Menu Inicial 9:16 (`BRYAN'S GAME`):**
  - Arte vertical responsiva centralizada no desktop e tela cheia no mobile.
  - LEDs pulsantes (`mix-blend-mode: screen`) no emblema do título e no botão `START` (ciclo ~2.2s).
  - Fogo/plasma animado nos propulsores e LEDs ciano nas pontas das asas perfeitamente alinhados à arte.
  - Área clicável/tocável invisível sobre `START` com explosão de ondas de choque e faíscas antes de iniciar a Fase 1.
  - Seletor discreto de nave no rodapé (`Azul`, `Vermelha` ou `Dourada`).
- **Gameplay & Combate (60 FPS Mobile):**
  - **Nave do jogador evolui visualmente** em 5 níveis conforme coleta o power-up de Arma (`player_{cor}_1..5.png`).
  - **Projéteis pré-renderizados em canvas offscreen (`PROJ_SPRITES`)** sem `shadowBlur` em tempo real:
    - Jogador: Lanças de Plasma (Lv.1), Lanças + Lâminas Chevron Douradas (Lv.2), Leque + Micro-Mísseis Teleguiados (Lv.3), Cápsulas Rail-Plasma com anéis de energia (Lv.4–5).
    - Efeitos: Muzzle Flash, Motion Trail, Hit Sparks direcionais e micro flash branco de impacto.
    - Inimigos/Bosses: Dardos carmesim rotacionados no vetor, Cristais rotativos magenta, Orbes carregados com anel giratório, Foices em arco laranja e Feixe de Laser Pesado (telegraph piscando + beam pulsante).
    - Hitboxes justas alinhadas ao núcleo central dos projéteis.
  - **Power-Ups elaborados** (cápsulas hexagonais 3D com atração magnética): Arma, Escudo (até 3 cargas), Reparo (+35 HP), Turbo (Overdrive) e Bomba EMP.
  - **5 Fases com hordas estendidas** (7 a 10 ondas por fase):
    - Inimigos clássicos laranja/cinza (`enemy_0..5`) com versão **danificada/rachada** abaixo de 50% de HP.
    - Inimigos metálicos cyber (`enemy_cyber_0..4`) distribuídos progressivamente nas Fases 3–5 (disco espinhoso e mina girando).
    - IA com múltiplos padrões de movimento e **esquiva lateral suave de lasers**.
  - **5 Bosses 100% únicos** (com retratos na barra de vida e movimentação contínua por amortecimento exponencial):
    1. `CORSÁRIO DE FERRO` (`10.500 HP`) — sprite corrigido virado para o jogador.
    2. `RAINHA XENO` (`22.000 HP`) — curva de Lissajous (∞).
    3. `SENTINELA AZUL` (`26.000 HP`) — patrulha tática em 3 posições.
    4. `ESCORPIÃO SOLAR` (`40.000 HP`) — ataques de pinça, anéis, raio solar e brilho nas garras.
    5. `IMPERADOR ÔMEGA` (`62.000 HP`) — espirais, salva dos 4 canhões, anel duplo e raios gêmeos.
  - **Áudio Completo:**
    - **11 músicas MP3 reais** em `Musicas/` (todas começam no volume ideal na 1ª reprodução):
      - Menu: loop normal com fade de 5s no fim.
      - Fases 1–3 e Bosses 1–3: faltando `3s` para acabar, voltam para `50%` da duração (loop infinito).
      - Fases 4–5 e Bosses 4–5: volume reforçado e loop voltando para `65%` da duração.
    - **SFX Refatorado (`AudioManager` em `audio.js`)**: barramento master com `WaveShaperNode` (saturação suave) + `DynamicsCompressorNode`, reverb espacial sintético, delay/eco, síntese em camadas, variação aleatória de pitch/volume e suporte híbrido a `.mp3` em `assets/sfx/`.

---

## 4. Assets Integrados e Pendências para Finalizar
### Já integrados
- Menu: `assets/Sci-fi_space_shooter_start_menu_7d3b2ade_2K.jpg`
- Fundos: `assets/bg/stage_1.jpg` .. `stage_5.jpg` (`..jpg` mantido sem uso como reserva)
- Sprites em `assets/sprites/`:
  - 15 sprites do jogador (`player_{blue|red|gold}_{1..5}.png`)
  - 12 sprites inimigos clássicos (`enemy_0..5.png` + `_dmg.png`)
  - 5 sprites inimigos cyber (`enemy_cyber_0..4.png`)
  - 5 bosses (`boss_ship_1..3.png`, `boss_ship_scorpion.png`, `boss_ship_omega.png`)
  - 5 retratos de boss (`boss_icon_1..3.png`, `boss_icon_scorpion.png`, `boss_icon_omega.png`)
  - 3 GIFs de referência baixados (`boss_anim_1..3.gif`)
- Músicas em `Musicas/`: `Musica menu.mp3`, `Fase 1.mp3`, `fase 2.mp3`..`fase 5.mp3`, `Boss 1.mp3`..`Boss 5.mp3`.

### Falta finalizar / personalizar
- [ ] Adicionar a foto final real em `assets/final-foto.jpg` (ou ajustar `photoPath` em `config.js`).
- [ ] Adicionar o áudio final real em `assets/final-audio.mp3` (ou ajustar `audioPath` em `config.js`).
- [ ] Editar a mensagem personalizada final e a assinatura em `config.js`.
- [ ] (Opcional) Substituir qualquer efeito sonoro por `.mp3` em `assets/sfx/`.
- [ ] (Opcional) Testar em celular real (toque, volume, desempenho e instalação PWA).


---

## 5. Publicação PWA e GitHub Pages
- **URL Pública:** `https://lcrizostimo.github.io/bryans-game/`
- **PWA:** Configurado com `manifest.json` (`start_url: "./"`, `scope: "./"`, `display: "standalone"`), ícones `assets/icon-192.png` e `assets/icon-512.png`, e `sw.js` com estratégia **Network-First** (`skipWaiting` + `clients.claim`) para atualização automática no celular.
- **Correções Mobile (áudio + 60 FPS):**
  - Reequilíbrio BGM/SFX (`TRACK_VOLS` em `0.30–0.35`, `sfxMasterVol` em `0.90`, `busIn` em `0.92`, `shoot()` em `0.38+` com `minGap` de `55ms` e fallback seguro no `AudioManager`) + desbloqueio global via `touchstart`/`pointerdown`.
  - Otimização de FPS no mobile: `DPR` limitado a `1.5`, zero `ctx.shadowBlur` ativo em `render()`, sprites pré-renderizados para `flak_bomb`/`xeno_pod`/`omega_vortex`/auras e teto de `MAX_PARTICLES = 100` (`pushParticle`).
- **Painel de QA / Debug Oculto (`ENABLE_DEBUG_MENU`):**
  - Ativação secreta na tela inicial: **5 toques rápidos** (em até 2,5s) no logotipo `BRYAN'S GAME` (mobile), tecla **`F9`** (PC) ou URL com `?debug=1`.
  - Recursos: atalho 1-toque `Boss 3 → Final (1/4 HP)`, Warp para `Fase 1–5` / `Boss 1–5` / `Tela Final` mantendo a progressão normal da campanha, multiplicador de HP (`100%`, `25%`, `10%`), nível inicial da arma (`Lv.1–Lv.5`), `God Mode`, `Especiais Infinitos` e etiqueta discreta no HUD.
  - Isolamento: clicar no botão normal `START` reseta todas as flags de QA para o padrão.
- **Pop-up de Boas-Vindas (Abertura Inicial):**
  - Exibe `"Jogo feito pelo papai para o bebê Bryan"` apenas ao abrir/recarregar o jogo, com entrada em efeito geleia (`0.65s`) e fechamento em bolha estourando com partículas ciano/brancas + som `bubblePop()` no botão `X`.
