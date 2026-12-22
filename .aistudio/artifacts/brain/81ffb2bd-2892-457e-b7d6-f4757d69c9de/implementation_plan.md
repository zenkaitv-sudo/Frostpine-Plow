# Frostpine Open World: Shuu's 20-Town Explorer & Real-World Map Plan

Transforms the game from isolated single-town snow levels into one continuous, realistic **20-town open world** where the driver **Shuu** can freely step out of his truck in **Third-Person (TPP)** or **First-Person (FPP)**, explore distinct towns, manually drive or run along country highways and footpaths between all 20 settlements, and take on everyday chores with live price bargaining—while tucking the classic snow-shift challenges cleanly inside a secondary submenu.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Alignment from Discovery**
> - **20-Town Visual Variety**: Each town blends grounded stylized realism (procedural canvas textures for asphalt, cobblestone, brick, timber, and snow), physically based lighting/materials (clearcoat paint, wet puddle reflections, sun/sky HDR reflections), and distinct architectural & seasonal identities so no two towns look the same.
> - **True Manual Open-World Driving & Walking**: Zero auto-drive or teleport cutscenes. All 20 towns live on one continuous open terrain connected by paved roads, gravel passes, bridges, and scenic footpaths with road signs, junctions, and a GPS compass—you find your own route and drive or run there yourself.
> - **Bargaining Mechanics**: Accepting chores opens a **Counter-Offer Slider + Live Villager Mood Meter** where pushing pay higher trades off against villager patience and walk-away risk.
> - **Default Entry**: Launches straight into **Open-World Shuu** (no level locks), while keeping classic Snow-Shift, Race, and Endless modes accessible in a secondary menu.

- **Build Pacing Recommendation (Explorer & Map First)**: Because building a seamless 20-town countryside with distinct town styles, connecting road/footpath geometry, and on-foot TPP/FPP controls is a major spatial foundation, we will lock down the **continuous 20-town open world, chunk streaming, visual realism upgrade, manual navigation/GPS, and Shuu's TPP/FPP explorer loop** first, cleanly wired to a working villager chore & bargaining flow that expands with cross-town errands (groceries, firewood, parcels, passenger rides).

---

## 1. Overview & Core Concept

- **What It Does**: Places players into the boots of **Shuu**, an everyday town helper and snowplow driver living across a 20-town alpine-to-coastal region. Players launch directly into the open world, step out of the plow truck at any time to walk or sprint through alleys and plazas in **FPP** or **TPP**, inspect road signs, plot routes on a **20-town topographic map**, manually drive highways or jog shortcuts to neighboring towns, clear snow/debris on demand, and negotiate everyday chores face-to-face with locals.
- **Target Experience**: Relaxed, tactile, real-world driving and town exploration (inspired by cozy delivery and life-sim driving games) where reading road junctions, stepping into first-person to browse shops/talk to neighbors, and striking fair bargains all feel grounded and unhurried.
- **Key Value**: Eliminates repetitive single-box levels and forced timers, turning the entire 20-town world into one persistent living countryside you truly traverse and learn by landmarks.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Direct Launch into Shuu's Open World**:
   - Landing screen opens live over Shuu's parked truck in central town **Frostpine Hollow**, with a clean floating entry card: primary **"Step Into World"** CTA (starts Open-World Shuu immediately), a compact **"Arcade Modes"** drawer for the classic Snow-Shift / Race / Endless challenges, and **Map / Settings / Garage** access.
2. **Seamless Drive ↔ Walk Switching (`E` Key / Action Button)**:
   - Driving uses the 4-speed manual-feel transmission, headlights, horn, and plow blade.
   - Slowing down near any curb or town square unlocks **"Get Out (`E`)"**. Stepping out spawns Shuu beside the driver door, shuts off high-rev engine idle, and seamlessly transitions the camera to **TPP** (over-the-shoulder walk/sprint) or **FPP** (eye-level street exploration, toggled via POV button or `X`/`V`). Returning to the truck door shows **"Enter Truck (`E`)"**.
3. **Manual 20-Town Road & Footpath Navigation**:
   - Opening the **World Map (`M`)** reveals all 20 towns across **5 connected geographic regions** with realistic elevation contours, rivers, highways, dirt backroads, and pedestrian footpaths.
   - Clicking any town drops a **GPS Waypoint Pin** (calculating real distance in meters and highlighting road direction on your minimap + compass ribbon) without ever taking away steering control.
   - Real **3D Wooden & Highway Junction Signposts** stand at crossroads outside every town showing arrows and distances (e.g., `← Harborwatch 260m · Maplecroft 310m →`), letting players navigate purely by eye if they want!
4. **Person-to-Person Chores & Counter-Offer Bargaining**:
   - Walking up to any villager (on foot in FPP or TPP) reveals their floating task indicator (`! Snow`, `Groceries`, `Firewood`, `Parcel`, `Ride`) and `"Talk (`E`)"`.
   - Talking opens a compact **Chore Offer Card**: shows the task, pickup/drop-off town, base offer, a **Counter-Offer Slider** (`-15%` generous up to `+65%` greedy), and a **Villager Mood Gauge** (`Delighted → Fair → Hesitant → Walking Away`). Adjusting the slider updates villager expression/dialogue live before locking the deal.
   - Cross-town chores place visible cargo into Shuu's hands (on foot) or truck bed (loaded groceries, strapped logs, passenger seated in cab) until delivered manually to the destination villager.

### 20-Town Regional World Map & Diversity Blueprint

All 20 towns occupy a continuous **`1600m × 1600m`** world grid (each town spanning roughly `90m × 90m` with `150m–240m` of real countryside, bridges, tunnels, farms, forests, or coastline between neighboring towns—taking ~15–25 seconds by truck or ~45–75 seconds sprinting on foot):

```text
  [NW ALPINE PEAKS]              [NORTH AURORA RIDGE]            [NE CITADEL GLACIERS]
  16. Timberwolf Pass (Winter) ── 06. Glacier Peak Spa (Aurora) ── 08. Starlight Citadel (Aurora)
         │                              │        ╲                        │
         ▼                              ▼         ▼                       ▼
  01. Frostpine Hollow (Winter) ─ 11. Birchwood Mill (Autumn) ──── 07. Ironwood Foundry (Blizzard)
    │            ╲                     │                                  │
    ▼             ▼                    ▼                                  ▼
  02. Harborwatch (Blizzard) ─── 04. Sakura Canal (Spring) ─────── 14. Lantern Bay (Spring Night)
    │                                  │                                  │
    ▼                                  ▼                                  ▼
  12. Driftwood Cove (Spring) ── 03. Maplecroft Orchard (Autumn) ─ 18. Redstone Canyon (Summer)
    │                                  │                                  │
    ▼                                  ▼                                  ▼
  17. Saltmarsh Ferry (Rain) ─── 13. Cloverfield Farms (Spring) ── 05. Suncrest Oasis (Summer)
         │                              │                                 │
         └────────► 19. Copper Creek (Autumn) ◄── 15. Pinehaven (Winter) ◄── 20. Cape Lighthouse (Coast)
                                                   └──► 10. Meadowbrook (Spring) ──► 09. Old Stonebridge (Autumn)
```

Every town receives its own **Visual Realism Blend** (varying road materials, architectural styles, atmospheric lighting, and foliage):
- **Alpine & Timber Settlements** (*Frostpine Hollow, Birchwood Mill, Pinehaven, Timberwolf Pass*): Brushed slate roofs, procedural wood-grain chalet walls, stone chimneys with rising smoke, crisp snow-dusted asphalt, and icy creeks.
- **Coastal & Harbor Towns** (*Harborwatch Quay, Driftwood Cove, Saltmarsh Ferry, Cape Lighthouse*): Wet cobblestone quays with high-specular puddle reflections, wooden pier planks, moored fishing boats, tall striped lighthouses with volumetric sweeping beams, and sea-mist fog.
- **Garden, Canal & Orchard Towns** (*Sakura Canal Town, Maplecroft Orchard, Cloverfield Farms, Meadowbrook, Lantern Bay*): Terracotta brick lanes, arched stone footbridges over reflective water canals, warm glowing paper lanterns at dusk, spinning timber windmills, and golden hayfields.
- **Highland, Canyon & Foundry Towns** (*Suncrest Oasis, Redstone Canyon, Copper Creek, Ironwood Foundry, Old Stonebridge, Glacier Peak Spa, Starlight Citadel*): Sandstone adobe arches, weathered rust-steel foundry trusses, steaming turquoise hot springs, desert asphalt heat shimmer, and night-sky observatory domes under soft aurora lighting.

### Visual Identity & Interface Hygiene

- **Aesthetic Direction**: Real-world alpine utility & tactile road-trip HUD—clean dark translucent instrumentation (`rgba(15, 23, 42, 0.88)` with crisp `1px` light slate borders; avoiding heavy CSS backdrop blur over the WebGL canvas so software/low-end GPUs stay fast).
- **Color Distribution (60-30-10)**:
  - `60%` open 3D landscape, sky dome, and natural atmosphere (`#cfe2f2` alpine sky / warm sunset / night slate).
  - `30%` dark neutral HUD slate panels (`#0f172a` / `#1e293b`) paired with crisp white/slate typography.
  - `10%` purposeful amber (`#f59e0b`), sky blue (`#38bdf8`), and crimson (`#d94436`) strictly on primary actions, GPS route pins, and mood/bargain feedback.
- **Typography**: `Plus Jakarta Sans` for crisp UI labels and `Fredoka` display headers paired with `tabular-nums` on speedometer, distance-to-waypoint meters, bargain prices, and bank balance.
- **Viewport Discipline**:
  - Bottom compact HUD dock stays collapsible (`▾ Hide`) so players can admire first-person or third-person scenery unobstructed on desktop (`1440px`) and mobile (`390px`).
  - Top perimeter holds only **Location + Active Chore GPS**, **Coin Wallet**, and compact **Map / View / Settings / Mode** controls—never static pill clutter or side panels blocking the center 3D view.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Spatial Chunk Streaming Across the 20-Town World**
  - *Chosen Approach*: Keep all 20 towns and inter-town road geometry inside one continuous coordinate system, while streaming heavy town buildings, props, snow patches, and villagers dynamically for the **active town + nearby road corridors / neighboring town horizon silhouettes**.
  - *Why*: Attempting to mount 20 full towns of individual Three.js meshes and snow cells simultaneously would bloat draw calls and hurt frame rate. Chunked streaming + `InstancedMesh` trees/rocks/lamps preserves real 60 FPS driving and instant seamless transitions with zero loading screens.
  - *Alternatives Considered*: Separate reloadable scenes per town with fade transitions—rejected because the user wants true continuous open-world driving/running without artificial cuts.

- **Decision 2: Grounded Hybrid Visual Realism Using Procedural PBR Textures**
  - *Chosen Approach*: Generate crisp tileable `CanvasTexture` albedo, roughness, and bump maps in code (cracked asphalt with lane paint, cobblestone, weathered timber, brick stucco, packed sand, snow drift shimmer) paired with `RoomEnvironment` IBL, warm/cool sun + hemisphere lighting, and horizon atmospheric fog.
  - *Why*: Delivers unmistakable realistic material contrast (rough matte snow vs. specular wet asphalt vs. warm brushed timber) with zero external image 404 risks and compact memory footprint.
  - *Alternatives Considered*: Loading multi-megabyte external photogrammetry textures—rejected for slow startup and fragile asset dependencies.

- **Decision 3: Continuous Road/Footpath Spatial Math (`WorldRoadGraph`)**
  - *Chosen Approach*: Represent every inter-town highway, gravel backroad, bridge, and pedestrian footpath as continuous polyline segments with road width, shoulder boundaries, elevation hills, and junction signposts, driving both collision/surface grip and A* shortest-route GPS hints on the World Map.
  - *Why*: Enables real intersections where players actually steer between forks, take footpaths on foot that cars cannot fit through, and follow real GPS guidance without forced rails.
  - *Alternatives Considered*: Auto-generated teleport tunnels between towns—explicitly rejected per user clarification.

- **Decision 4: Persistence Strategy (`localStorage`)**
  - *Chosen Approach*: Persist Shuu's cash, truck upgrades, parked truck position, active/completed chores, villager trust ratings, and discovered towns locally in browser storage.
  - *Why*: Single-player open-world progression stays instant, private, and offline-resilient without login friction.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Flow

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    OPEN-WORLD SIMULATION CONTROLLER                     │
│  Fixed-dt Physics · Chunk Streamer (Active + Adjacent Towns) · Audio    │
└───────┬──────────────────────────┬─────────────────────────┬────────────┘
        │                          │                         │
        ▼                          ▼                         ▼
┌───────────────────┐    ┌──────────────────────┐   ┌────────────────────┐
│ 20-TOWN WORLD GRAPH│    │ PLAYER STATE MACHINE │   │ CHORE & BARGAIN    │
│ • 20 Town Layouts  │    │ • Driving (Truck Rig)│   │ ENGINE             │
│ • Inter-Town Roads │    │ • Walking TPP/FPP    │   │ • Task Generator   │
│ • Dirt Footpaths   │    │ • Enter/Exit Door    │   │ • Cargo Carrier    │
│ • Elevation & Water│    │ • Camera Rig (Iso /  │   │ • Counter-Offer    │
│ • 3D Signposts     │    │   Chase / TPP / FPP) │   │   Mood Solver      │
└───────┬───────────┘    └──────────┬───────────┘   └─────────┬──────────┘
        │                           │                         │
        └───────────────┬───────────┴─────────────────────────┘
                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        RENDERER & UI OVERLAYS                           │
│  • Procedural PBR Material Bank & Instanced Countryside Foliage         │
│  • Top Bar: Current Town + GPS Compass Bearing & Distance to Pin        │
│  • Interactive 20-Town Map Modal (Click Pin -> Sets Manual GPS Route)   │
│  • Chore Bargaining Modal (Counter-Offer Slider + Live Mood Meter)      │
│  • Collapsible Bottom Dock (Enter/Exit Car, TPP/FPP, Gear, Speed, Map)  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State Entities

- **Town & Road Network (`WorldTown`, `RoadLink`, `FootpathLink`)**:
  - `WorldTown`: `{ id (1..20), name, worldX, worldZ, radius, biome/weather, visualStyle, landmark, roadAnchors, shops, residentIds }`.
  - `RoadLink`: Continuous waypoints connecting town entry gates with road type (`paved_highway`, `gravel_pass`, `timber_bridge`, `coastal_causeway`, `footpath`), width, speed limit sign, and junction signpost labels.
- **Player Mode State (`PlayerRigState`)**:
  - `mode`: `'driving' | 'walking'`.
  - `cameraPov`: `'iso' | 'chase' | 'cab' | 'top'` when driving; `'tpp' | 'fpp'` when on foot.
  - `shuu`: `{ x, y, z, heading, pitch, speed, stamina, carryingItem: ChoreCargo | null }` with articulated limbs for TPP and crisp first-person hands/held-cargo viewmodel in FPP.
  - `truck`: Persistent world coordinates `{ x, z, heading, damage, upgrades, snowLoad, cargoBed: ChoreCargo[] }`—stays parked exactly where Shuu leaves it!
- **Chore & Bargaining State (`ChoreOffer`, `ActiveChore`)**:
  - `ChoreType`: `'snow_clear' | 'groceries' | 'firewood' | 'parcel' | 'passenger_ride'`.
  - `ChoreOffer`: `{ id, villagerId, homeTownId, targetTownId, basePay, requestedPay, moodScore (0..100), patienceLeft, dialogue }`.
  - `BargainResult`: Smooth curve where `requestedPay <= basePay` boosts mood/trust, moderate markup (`+10%..+30%`) tests mood tolerance, and excessive markup (`>+50%`) risks the villager refusing the job for a cooldown window.

### Interactive Component & State Mapping

- **Getting Out & Switching FPP / TPP**: Pressing `E` (or tapping the HUD `Exit Truck` / `Enter Truck` button) validates safe ground near the truck door, leaves the truck parked at its exact coordinates with hazard blinkers optional, activates Shuu's ground collider (allowing access to narrow sidewalks, boardwalks, shop porches, and pedestrian footpaths), and enables `WASD`/touch movement + pointer/drag look in **TPP** or **FPP** (`V` / POV button).
- **Navigating the 20-Town Map**: Clicking any town pin on the **20-Town Open World Map** computes the shortest drivable or walkable polyline path from Shuu's current location, highlights the route on the map canvas and radar minimap, and updates the live **Top Compass Strip** (`→ 185m to Harborwatch Quay`). Players steer manually across junctions and bridges to arrive seamlessly in the next town—zero teleports.
- **Taking & Bargaining Chores**: Approaching an NPC displays a clean interaction prompt (`[E] Talk to Baker Mara`). Clicking/pressing `E` opens the **Bargaining Dialog**: dragging the **Counter-Offer Slider** dynamically updates the villager's **Mood Bar** (`Happy`, `Fair Deal`, `Pushy`, `Too Greedy!`) and estimated success; clicking **"Make Offer"** locks the agreed wage (or loses the deal if mood bottoms out) and tracks pickup/delivery steps on the live HUD tracker.
- **Classic Arcade Access**: Inside the launch card and Settings drawer, a clean **"Classic Snow Shifts"** button preserves the existing 8-stage timed plow levels, Rival Duel, and Endless Survival as optional standalone modes.
