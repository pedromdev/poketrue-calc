# PokeTrue Calc

[![Release](https://github.com/pedromdev/poketrue-calc/actions/workflows/release.yml/badge.svg)](https://github.com/pedromdev/poketrue-calc/actions/workflows/release.yml)
[![CI](https://github.com/pedromdev/poketrue-calc/actions/workflows/ci.yml/badge.svg)](https://github.com/pedromdev/poketrue-calc/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Calculadora de status e tela **Versus** para PokeTrue: app desktop standalone em **Tauri 2 + Angular 22** que ajuda o jogador a comparar pokémons no mesmo nível usando as fórmulas reais do jogo. Não se integra ao jogo — os dados entram manualmente ou por importação de JSON/save.

![Tela Versus do PokeTrue Calc](docs/screenshots/versus.png)

## Download

Baixe a versão mais recente na página de [Releases](https://github.com/pedromdev/poketrue-calc/releases/latest):

| Plataforma | Arquivo | Observação |
|---|---|---|
| Linux | [`PokeTrue-Calc_amd64.AppImage`](https://github.com/pedromdev/poketrue-calc/releases/latest/download/PokeTrue-Calc_amd64.AppImage) | `chmod +x` e execute |
| Linux (Debian/Ubuntu) | [`PokeTrue-Calc_amd64.deb`](https://github.com/pedromdev/poketrue-calc/releases/latest/download/PokeTrue-Calc_amd64.deb) | `sudo apt install ./PokeTrue-Calc_amd64.deb` |
| Windows (x64) | [`PokeTrue-Calc_x64-setup.exe`](https://github.com/pedromdev/poketrue-calc/releases/latest/download/PokeTrue-Calc_x64-setup.exe) | Instalador NSIS (usa o WebView2, já presente no Windows 10/11) |

Hashs SHA-256 de cada release ficam anexados como `SHA256SUMS-linux.txt` e `SHA256SUMS-windows.txt`.

## Telas

### Comparação no nível escolhido

![Versus com quatro pokémons e tabela comparativa](docs/screenshots/versus.png)

### Avançado: EVs, item, Vida X e força

![Card com a seção Avançado aberta](docs/screenshots/avancado.png)

### Travar os mesmos IVs para todos

![IVs globais travados para todos os cards](docs/screenshots/ivs-travados.png)

### Natureza pesquisável

Digite para filtrar por nome ou por efeito (ex.: `atk`, `spa`, `neutra`):

![Combobox de natureza filtrando por atk](docs/screenshots/natureza.png)

### Importar do save do jogo

![Diálogo de importação do save do PokeTrue](docs/screenshots/importar-save.png)

## Funcionalidades

- **Base embarcada** com as 491 espécies de PokeTrue (stats base, tipos, ev_yield, lendário, boss e tiers shiny/normal).
- **Motor de cálculo** idêntico ao de `batalha.js` do jogo:
  - HP com escala ×6, IV com peso 3, EV/3, naturezas (×1,1 / ×0,9), força (shiny por tier ou boss +40%), item X-Vitality e `vidaX`.
  - Speed **não** recebe o multiplicador de força (igual ao jogo).
  - IV % = média dos 6 IVs; faixas de qualidade (Fraco → Divino).
- **Tela Versus**:
  - nível único aplicado a todos os cards;
  - N cards (até 50) com busca de espécie por nome ou número;
  - natureza pesquisável: digite para filtrar por nome ou efeito (ex.: `atk`, `spa`, `spe`, `neutra`), com setas/Enter ou clique;
  - **travar IVs para todos** (um conjunto global de 6 IVs) ou IVs individuais por card;
  - atalhos de IV: 31, 0 e piso shiny (12);
  - **Avançado** colapsável por card: EVs (0–252 por stat, máx. 510 no total, decimais), bônus de HP do item X-Vitality (%), Vida X, força automática ou manual;
  - tabela comparativa com HP/Atk/Def/SpA/SpD/Spe/Total, barras e destaque do melhor valor por coluna;
  - estado salvo automaticamente no `localStorage`.
- **Importar save do jogo**: cola o JSON de `localStorage["pokeidle.<id>"]` (ou abre o arquivo) e adiciona pokémons de `equipe`/`pc` com IVs, EVs, natureza, shiny e item reais. O nível original é ignorado (vale o nível único do Versus) e a trava global de IVs é desligada ao adicionar.
- **Exportar/Importar JSON** do comparativo (via diálogo nativo do Tauri; no navegador usa download/input de arquivo).

## Fonte dos dados e validação

- Fórmulas: `https://poketrue.net/batalha.js` (`calcularHp`, `calcularStat`, `NATUREZAS`, `fatorNatureza`, `aplicarStats`, `bonusDeTier`, `notaIv`, `qualidade`, `BANDAS_QUALIDADE`, `BONUS_TIER_SHINY`, `ESPECIES_BOSS`).
- Base: `https://poketrue.net/assets/pokedex.json` (pokédex) e `https://poketrue.net/assets/tiers.json` (tiers). Snapshot em `data-src/`.
- `node scripts/build-species.mjs` gera `src/assets/data/species.json` e `src/app/data/species.data.ts`.
- Fixtures de teste (`src/app/core/calc.spec.ts`) reproduzem exatamente stats salvos de pokémons reais:
  - Typhlosion Nv 345 Adamant → HP 7284, Atk 995, Def 812, SpA 969, SpD 808, Spe 995
  - Gengar Nv 392 Naughty → HP 6852, Atk 966, Def 839, SpA 1306, SpD 787, Spe 1137
  - Slugma Nv 82 Modest → HP 1368, Atk 126, Def 139, SpA 188, SpD 139, Spe 94
  - Staryu Nv 82 Modest shiny (tier 4) → HP 1208, Atk 139, Def 186, SpA 195, SpD 151, Spe 220 (×1,10 em HP/Atk/Def/SpA/SpD; Speed intacto)
  - Pikachu Nv 50 IVs 31 Hardy → HP 846, Atk 106, Def 91, SpA 101, SpD 101, Spe 141

## Desenvolvimento

Pré-requisitos: Node 20.19+/22.12+/24+, Rust/cargo e dependências do Tauri 2 no Linux (webkit2gtk-4.1, gtk3, libssl-dev, librsvg2-dev, libayatana-appindicator3-dev).

```bash
npm install
npm start          # ng serve em http://localhost:1420
npm test           # vitest (motor, importação de save e sanitização de estado)
npm run build      # build Angular de produção
npm run tauri dev  # app desktop em desenvolvimento
```

Build dos pacotes:

```bash
# Linux (AppImage + deb)
npm run tauri build -- --bundles appimage,deb

# Windows (instalador NSIS .exe)
npm run tauri build -- --bundles nsis
```

Artefatos gerados em `src-tauri/target/release/bundle/` (`appimage/`, `deb/`, `nsis/`).

## CI/CD e Releases

- **`.github/workflows/ci.yml`**: roda testes e build Angular em pushes/PRs para `main`.
- **`.github/workflows/release.yml`**: disparado por tag `v*` (ou manualmente via `workflow_dispatch`). Compila em paralelo:
  - **Linux (ubuntu-22.04)**: AppImage e `.deb`;
  - **Windows (windows-latest)**: instalador NSIS `.exe`;
  - publica tudo na GitHub Release da tag, com nomes estáveis e checksums SHA-256.

Para lançar uma versão:

```bash
git tag -a v0.1.0 -m "PokeTrue Calc v0.1.0"
git push origin v0.1.0
```

## Estrutura

```
data-src/                       snapshot pokedex.json + tiers.json
scripts/build-species.mjs       gera a base embarcada
src/app/core/                   modelos, naturezas, motor (calc.ts), parser do save, file-io
src/app/data/                   base gerada + busca/tipos
src/app/features/versus/
  store/                        VersusStore (@ngrx/signals) + sanitização/estado
  versus-page/                  tela principal
  pokemon-card/                 card de edição
  species-picker/               autocomplete de espécies
  nature-picker/                combobox pesquisável de natureza
  iv-inputs/                    campos de 6 stats (IV/EV) com clamp
  stat-table/                   tabela comparativa
  save-import-dialog/           importação do save do jogo
src-tauri/                      shell Tauri (comandos read_text_file/write_text_file, plugin dialog)
docs/screenshots/               prints usados neste README
.github/workflows/              CI e build/release automatizados
```

## Observações

- O cálculo é determinístico, mas depende do snapshot da base: se o jogo mudar stats base/tiers, rode `node scripts/build-species.mjs` com os assets novos (ou atualize `data-src/`).
- O bônus de **força** automático cobre shiny (tier de `tiers.json`) e espécie boss não-shiny (+40%). Casos vindos do servidor fora desse conjunto podem ser ajustados em **Avançado → Força → Manual**.
- Projeto comunitário, sem vínculo oficial com o PokeTrue; os dados e fórmulas pertencem ao jogo. Licença [MIT](LICENSE).
