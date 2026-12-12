/**
 * Kategoria „Kontenery" — pula wariantów zadań (Faza 4).
 *
 * Archetypy: layer-cache, image-size, runtime-lifecycle,
 * security-hardening, bug-fix — odbicie schematu z „wielowątkowości"
 * (5 archetypów × 3 poziomy = 15 wariantów).
 *
 * Treść jest celowo ręcznie pisana per wariant (jak w threads.ts):
 * zadania muszą być technicznie poprawne, a generator losuje tylko
 * wybór wariantu i parametry. Wszystkie odpowiedzi sprawdzalne
 * kliencko (single/multi) — zero backendu.
 */

import { pick } from "./rng";
import type { TaskVariant } from "./variant";
import { opt } from "./variant";

// ---------------------------------------------------------------------------
// Archetype: layer-cache — warstwy obrazu i cache builda
// ---------------------------------------------------------------------------

const cacheRebuildJunior: TaskVariant = {
  id: "containers.cache.rebuild.junior",
  archetype: "layer-cache",
  domain: "cache",
  level: "junior",
  constraint: "manifest-first",
  paramSpace: 3, // stack ∈ {node, python, go}
  build: (rng) => {
    const stack = pick(rng, ["node", "python", "go"] as const);
    const cfg = {
      node: {
        changed: "src/server.js",
        install: "npm ci",
        dockerfile: [
          "FROM node:20",
          "WORKDIR /app",
          "COPY package*.json ./",
          "RUN npm ci",
          "COPY . .",
          "RUN npm run build",
          'CMD ["node", "server.js"]',
        ],
      },
      python: {
        changed: "app/utils.py",
        install: "pip install -r requirements.txt",
        dockerfile: [
          "FROM python:3.12-slim",
          "WORKDIR /app",
          "COPY requirements.txt ./",
          "RUN pip install -r requirements.txt",
          "COPY . .",
          'CMD ["python", "app.py"]',
        ],
      },
      go: {
        changed: "main.go",
        install: "go mod download",
        dockerfile: [
          "FROM golang:1.23",
          "WORKDIR /app",
          "COPY go.mod ./",
          "RUN go mod download",
          "COPY . .",
          "RUN go build -o /app/server .",
          'CMD ["/app/server"]',
        ],
      },
    }[stack];
    return {
      archetype: "layer-cache",
      domain: "cache",
      level: "junior",
      constraint: "manifest-first",
      question: {
        pl: "Ten Dockerfile buduje aplikację (" + stack + "). Zmieniono tylko plik źródłowy `" + cfg.changed + "` — zależności bez zmian. Które instrukcje wykonają się ponownie przy kolejnym `docker build`?",
        en: "This Dockerfile builds a " + stack + " application. Only the source file `" + cfg.changed + "` changed — dependencies are untouched. Which instructions re-run on the next `docker build`?",
      },
      code: cfg.dockerfile.join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "all",
            "Cały build od początku — każda zmiana kasuje cały cache",
            "The whole build from scratch — any change invalidates the entire cache",
          ),
          opt(
            "copy-onward",
            "Tylko `COPY . .` i instrukcje po nim — wcześniejsze warstwy są z cache",
            "Only `COPY . .` and everything after it — earlier layers come from cache",
          ),
          opt(
            "install-only",
            "Tylko `RUN " + cfg.install + "` — zależności zawsze muszą się przeliczyć",
            "Only `RUN " + cfg.install + "` — dependencies must always be recomputed",
          ),
          opt(
            "none",
            "Żadna — cache zawsze wystarcza i build jest natychmiastowy",
            "None — the cache always suffices and the build is instant",
          ),
        ],
        correctId: "copy-onward",
      },
      explanation: {
        pl: "Warstwy buforują się do pierwszej zmienionej instrukcji. Pliki manifestów (`package*.json`, `requirements.txt`, `go.mod`) się nie zmieniły, więc warstwy instalacji zależności zostają z cache. Ponownie odpala się `COPY . .` i wszystko po nim — dlatego kolejność „najpierw manifesty, potem źródła” jest standardem.",
        en: "Layers are cached up to the first changed instruction. The manifest files (`package*.json`, `requirements.txt`, `go.mod`) did not change, so the dependency-install layers stay cached. `COPY . .` and everything after it re-runs — which is why the “manifests first, sources second” order is the standard.",
      },
    };
  },
};

const cacheOrderMid: TaskVariant = {
  id: "containers.cache.order.mid",
  archetype: "layer-cache",
  domain: "cache",
  level: "mid",
  constraint: "manifest-first",
  paramSpace: 3, // stack ∈ {node, python, go}
  build: (rng) => {
    const stack = pick(rng, ["node", "python", "go"] as const);
    const cfg = {
      node: {
        wrong1: "COPY . . → RUN npm ci → RUN npm run build",
        wrong2: "COPY package*.json ./ → COPY . . → RUN npm ci",
        wrong3: "COPY . . → RUN npm ci && npm run build (jedna warstwa)",
        right: "COPY package*.json ./ → RUN npm ci → COPY . . → RUN npm run build",
      },
      python: {
        wrong1: "COPY . . → RUN pip install -r requirements.txt",
        wrong2: "COPY requirements.txt ./ → COPY . . → RUN pip install -r requirements.txt",
        wrong3: "COPY . . → RUN pip install -r requirements.txt && python -m compileall . (jedna warstwa)",
        right: "COPY requirements.txt ./ → RUN pip install -r requirements.txt → COPY . .",
      },
      go: {
        wrong1: "COPY . . → RUN go mod download → RUN go build -o server .",
        wrong2: "COPY go.mod ./ → COPY . . → RUN go mod download",
        wrong3: "COPY . . → RUN go mod download && go build -o server . (jedna warstwa)",
        right: "COPY go.mod ./ → RUN go mod download → COPY . . → RUN go build -o server .",
      },
    }[stack];
    return {
      archetype: "layer-cache",
      domain: "cache",
      level: "mid",
      constraint: "manifest-first",
      question: {
        pl: "Aplikacja " + stack + ": zależności zmieniają się rzadko, kod aplikacji codziennie. Który układ Dockerfile'a najlepiej wykorzystuje cache builda?",
        en: "A " + stack + " application: dependencies change rarely, application code changes daily. Which Dockerfile layout makes the best use of the build cache?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt("w1", cfg.wrong1, cfg.wrong1),
          opt("right", cfg.right, cfg.right),
          opt("w2", cfg.wrong2, cfg.wrong2),
          opt("w3", cfg.wrong3, cfg.wrong3),
        ],
        correctId: "right",
      },
      explanation: {
        pl: "Klucz: warstwa przestaje być z cache od pierwszej zmienionej instrukcji. Kopiuje się najpierw tylko manifest zależności, instaluje zależności, a dopiero potem źródła — wtedy zmiana kodu unieważnia wyłącznie `COPY . .` i build. „Cały katalog przed instalacją” kasuje cache instalacji przy każdej zmianie, a jedna wielka warstwa kasuje wszystko za razem.",
        en: "The key: a layer stops being cached at the first changed instruction. Copy only the dependency manifest first, install dependencies, and only then the sources — then a code change invalidates just `COPY . .` and the build. “Whole directory before install” wipes the install cache on every change, and one big layer wipes everything at once.",
      },
    };
  },
};

const cacheContextSenior: TaskVariant = {
  id: "containers.cache.context.senior",
  archetype: "layer-cache",
  domain: "cache",
  level: "senior",
  constraint: "build-context",
  paramSpace: 1,
  build: () => ({
    archetype: "layer-cache",
    domain: "cache",
    level: "senior",
    constraint: "build-context",
    question: {
      pl: "Katalog projektu zawiera `node_modules/` (500 MB) i `.git/`, nie ma pliku `.dockerignore`, a Dockerfile kończy się `COPY . .`. Co to daje przy każdym buildzie?",
      en: "The project directory contains `node_modules/` (500 MB) and `.git/`, there is no `.dockerignore`, and the Dockerfile ends with `COPY . .`. What does that cause on every build?",
    },
    code: [
      "project/",
      "  node_modules/   # 500 MB",
      "  .git/",
      "  src/",
      "  Dockerfile",
      "  # brak .dockerignore (no .dockerignore)",
      "",
      "FROM node:20",
      "WORKDIR /app",
      "COPY . .",
      "RUN npm ci",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "auto-ignore",
          "Nic — Docker sam ignoruje `node_modules` i `.git`",
          "Nothing — Docker ignores `node_modules` and `.git` on its own",
        ),
        opt(
          "context-and-cache",
          "Kontekst builda rośnie o setki MB (cały katalog leci do demona), a każda zmiana w `node_modules`/`.git` unieważnia cache warstwy `COPY`",
          "The build context grows by hundreds of MB (the whole directory goes to the daemon), and any change inside `node_modules`/`.git` invalidates the `COPY` layer cache",
        ),
        opt(
          "size-only",
          "Tylko obraz jest większy — cache warstw działa normalnie",
          "Only the image is bigger — layer caching works normally",
        ),
        opt(
          "fails",
          "Build się nie powiedzie — Docker blokuje takie COPY",
          "The build fails — Docker blocks such a COPY",
        ),
      ],
      correctId: "context-and-cache",
    },
    explanation: {
      pl: "Kontekstem builda jest cały katalog (bez reguł ignore) — Docker pakuje go i wysyła do demona przy każdym buildzie, więc `node_modules` i `.git` spowalniają każdy build. `COPY . .` kopiuje je też do warstwy obrazu (bałagan i rozmiar), a zmiana czegokolwiek w kontekście psuje cache tej warstwy. Rozwiązanie: `.dockerignore` z `node_modules`, `.git` i artifactami builda.",
      en: "The build context is the whole directory (absent ignore rules) — Docker packs and sends it to the daemon on every build, so `node_modules` and `.git` slow down every build. `COPY . .` also copies them into an image layer (clutter and size), and changing anything in the context busts that layer's cache. Fix: a `.dockerignore` with `node_modules`, `.git` and build artifacts.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: image-size — rozmiar obrazu
// ---------------------------------------------------------------------------

const sizeBloatJunior: TaskVariant = {
  id: "containers.size.bloat.junior",
  archetype: "image-size",
  domain: "image",
  level: "junior",
  constraint: "additive-layers",
  paramSpace: 2, // pakiet ∈ {build-essential, gcc}
  build: (rng) => {
    const pkg = pick(rng, ["build-essential", "gcc"] as const);
    return {
      archetype: "image-size",
      domain: "image",
      level: "junior",
      constraint: "additive-layers",
      question: {
        pl: "Obraz wyszedł ~2 GB zamiast oczekiwanych ~200 MB. Dlaczego dwie osobne warstwy RUN nie pomagają?",
        en: "The image came out at ~2 GB instead of the expected ~200 MB. Why do the two separate RUN layers not help?",
      },
      code: [
        "FROM ubuntu:22.04",
        "RUN apt-get update && apt-get install -y " + pkg,
        "RUN apt-get clean && rm -rf /var/lib/apt/lists/*",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "cache-in-layer",
            "Cache apt powstał w warstwie instalacji — usunięcie go w późniejszej warstwie nie zmniejsza obrazu (warstwy są przyrostowe)",
            "The apt cache was created in the install layer — removing it in a later layer does not shrink the image (layers are additive)",
          ),
          opt(
            "cmd-wrong",
            "`apt-get clean` to nieprawidłowa komenda i nic nie robi",
            "`apt-get clean` is an invalid command and does nothing",
          ),
          opt(
            "base-always",
            "`ubuntu:22.04` zawsze waży tyle — nic z tym nie zrobić",
            "`ubuntu:22.04` always weighs that much — nothing can be done",
          ),
          opt(
            "compress",
            "Docker zawsze kompresuje warstwy, więc rozmiar nie ma znaczenia",
            "Docker always compresses layers, so size does not matter",
          ),
        ],
        correctId: "cache-in-layer",
      },
      explanation: {
        pl: "Każda warstwa zapisuje swój różnicowy stan plików; usunięcie pliku w późniejszej warstwie tylko go „zakrywa” (whiteout), a dane zostają w warstwie niższej i dalej ważą w obrazie. Poprawka: jedna warstwa RUN, która instaluje i sprząta w tej samej operacji: `RUN apt-get update && apt-get install -y --no-install-recommends " + pkg + " && apt-get clean && rm -rf /var/lib/apt/lists/*`.",
        en: "Each layer records its own diff of files; deleting a file in a later layer only “whites it out” — the data stays in the lower layer and keeps weighing in the image. Fix: one RUN layer that installs and cleans in the same operation: `RUN apt-get update && apt-get install -y --no-install-recommends " + pkg + " && apt-get clean && rm -rf /var/lib/apt/lists/*`.",
      },
    };
  },
};

const sizeMultistageMid: TaskVariant = {
  id: "containers.size.multistage.mid",
  archetype: "image-size",
  domain: "image",
  level: "mid",
  constraint: "multi-stage",
  paramSpace: 3, // stack ∈ {node, python, go}
  build: (rng) => {
    const stack = pick(rng, ["node", "python", "go"] as const);
    const cfg = {
      node: {
        context: "Obraz waży 1,2 GB: base `node:20` zawiera toolchain (gcc, python, make), a `node_modules` ma zależności deweloperskie. Do działania potrzebne są tylko `dist/` i zależności produkcyjne.",
        contextEn: "The image weighs 1.2 GB: the `node:20` base carries a toolchain (gcc, python, make) and `node_modules` holds dev dependencies. Only `dist/` and production dependencies are needed at runtime.",
        right: "Multi-stage: w pierwszym stage `npm ci` + build, w drugim `node:20-slim` z kopiowanymi `dist/` i zależnościami produkcyjnymi",
        rightEn: "Multi-stage: the first stage runs `npm ci` + build, the second is `node:20-slim` with the copied `dist/` and production dependencies",
        w2: "Dodać warstwę `RUN rm -rf src tests` po buildzie, żeby usunąć źródła",
        w2En: "Add a `RUN rm -rf src tests` layer after the build to remove the sources",
      },
      python: {
        context: "Obraz waży ~1 GB: pełny base `python:3.12` plus zależności deweloperskie (narzędzia do budowania wheel). Do działania wystarczy zainstalowany pakiet i slim-base.",
        contextEn: "The image weighs ~1 GB: the full `python:3.12` base plus dev dependencies (wheel build tools). Only the installed package and a slim base are needed at runtime.",
        right: "Multi-stage: w pierwszym stage budowa wheel-a, w drugim `python:3.12-slim` z zainstalowanym wheel",
        rightEn: "Multi-stage: build the wheel in the first stage, install it in a `python:3.12-slim` second stage",
        w2: "Dodać warstwę `RUN rm -rf tests *.c` po instalacji zależności",
        w2En: "Add a `RUN rm -rf tests *.c` layer after installing dependencies",
      },
      go: {
        context: "Obraz waży ~900 MB: base `golang:1.23` z całym toolchainem. Do działania wystarczy jeden skompilowany binarny plik.",
        contextEn: "The image weighs ~900 MB: the `golang:1.23` base carries the whole toolchain. One compiled binary is enough at runtime.",
        right: "Multi-stage: `FROM golang:1.23 AS build` + kompilacja, drugi stage tylko z skopiowanym binarnym plikiem (np. `scratch` lub slim)",
        rightEn: "Multi-stage: `FROM golang:1.23 AS build` + compilation, a second stage with only the copied binary (e.g. `scratch` or slim)",
        w2: "Dodać warstwę `RUN rm -rf /usr/local/go` po kompilacji",
        w2En: "Add a `RUN rm -rf /usr/local/go` layer after compilation",
      },
    }[stack];
    return {
      archetype: "image-size",
      domain: "image",
      level: "mid",
      constraint: "multi-stage",
      question: { pl: cfg.context, en: cfg.contextEn },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt("right", cfg.right, cfg.rightEn),
          opt(
            "w1",
            "Zamienić sam base na mniejszy, zostawiając resztę Dockerfile'a bez zmian",
            "Swap the base for a smaller one, leaving the rest of the Dockerfile unchanged",
          ),
          opt("w2", cfg.w2, cfg.w2En),
          opt(
            "w3",
            "Spakować warstwy obrazu (gzip) — problem rozmiaru zniknie",
            "Pack the image layers (gzip) — the size problem disappears",
          ),
        ],
        correctId: "right",
      },
      explanation: {
        pl: "Multi-stage build oddziela środowisko budowy od runtime'u: do finalnego obrazu wchodzą tylko artefakty, nie toolchain ani zależności deweloperskie. Usuwanie plików w późniejszej warstwie nie pomaga — warstwy są przyrostowe i dane dalej ważą (patrz zadanie junior). Sam mniejszy base pomaga, ale nie wyciąga dev-dependencies i artefaktów builda z warstw.",
        en: "A multi-stage build separates the build environment from the runtime: only artifacts reach the final image, not the toolchain or dev dependencies. Deleting files in a later layer does not help — layers are additive and the data keeps weighing (see the junior task). A smaller base alone helps, but does not remove dev dependencies and build artifacts from the layers.",
      },
    };
  },
};

const sizeBaseSenior: TaskVariant = {
  id: "containers.size.base.senior",
  archetype: "image-size",
  domain: "image",
  level: "senior",
  constraint: "static-binary",
  paramSpace: 1,
  build: () => ({
    archetype: "image-size",
    domain: "image",
    level: "senior",
    constraint: "static-binary",
    question: {
      pl: "Binarny plik serwera jest statycznie linkowany (`CGO_ENABLED=0` — nie łączy się z libc). Który base da najmniejszy poprawny obraz?",
      en: "The server binary is statically linked (`CGO_ENABLED=0` — no libc linkage). Which base gives the smallest correct image?",
    },
    code: [
      "# build:",
      "CGO_ENABLED=0 go build -o server ./cmd/server",
      "",
      "# Dockerfile (base do wyboru):",
      "FROM ???",
      "COPY server /usr/local/bin/server",
      'ENTRYPOINT ["server"]',
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "scratch",
          "FROM scratch + COPY binarnego pliku",
          "FROM scratch + COPY the binary",
        ),
        opt(
          "alpine",
          "FROM alpine:3.20 + COPY binarnego pliku",
          "FROM alpine:3.20 + COPY the binary",
        ),
        opt(
          "debian-slim",
          "FROM debian:bookworm-slim + COPY binarnego pliku",
          "FROM debian:bookworm-slim + COPY the binary",
        ),
        opt(
          "ubuntu",
          "FROM ubuntu:24.04 + COPY binarnego pliku",
          "FROM ubuntu:24.04 + COPY the binary",
        ),
      ],
      correctId: "scratch",
    },
    explanation: {
      pl: "Statyczny binarny plik nie potrzebuje libc ani narzędzi base — `scratch` (zero bajtów base) jest najmniejszy; dla porównania: alpine ~7 MB (ma shell), debian-slim ~80 MB. Trade-off: scratch nie ma shella, `ca-certificates` (dla HTTPS trzeba skopiować certyfikaty) ani narzędzi diagnostycznych — stąd alternatywa: obrazy distroless albo debugowanie przez kontenery debug (np. `docker debug`, ephemeral containers).",
      en: "A statically linked binary needs no libc or base tooling — `scratch` (zero bytes of base) is the smallest; for comparison: alpine ~7 MB (has a shell), debian-slim ~80 MB. Trade-off: scratch has no shell, no `ca-certificates` (copy the certs for HTTPS) and no diagnostics — hence the alternative: distroless images or debugging via debug containers (e.g. `docker debug`, ephemeral containers).",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: runtime-lifecycle — cykl życia procesu w kontenerze
// ---------------------------------------------------------------------------

const runtimeExitJunior: TaskVariant = {
  id: "containers.runtime.exit.junior",
  archetype: "runtime-lifecycle",
  domain: "runtime",
  level: "junior",
  constraint: "restart-policy",
  paramSpace: 3, // polityka ∈ {no, always, on-failure}
  build: (rng) => {
    const policy = pick(rng, ["no", "always", "on-failure"] as const);
    const cfg = {
      no: {
        q: "Kontener działa z restart policy `no` (domyślna). Główny proces kończy się z kodem 1. Co się stanie?",
        qEn: "The container runs with restart policy `no` (the default). The main process exits with code 1. What happens?",
      },
      always: {
        q: "Kontener działa z restart policy `always`. Główny proces kończy się z kodem 1. Co się stanie?",
        qEn: "The container runs with restart policy `always`. The main process exits with code 1. What happens?",
      },
      onf: {
        q: "Kontener działa z restart policy `on-failure`. Główny proces kończy się z kodem 1. Co się stanie?",
        qEn: "The container runs with restart policy `on-failure`. The main process exits with code 1. What happens?",
      },
    }[policy === "on-failure" ? "onf" : policy];
    const stopsCorrect = policy === "no";
    return {
      archetype: "runtime-lifecycle",
      domain: "runtime",
      level: "junior",
      constraint: "restart-policy",
      question: { pl: cfg.q, en: cfg.qEn },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "stops",
            "Kontener przechodzi w stan Exited i zostaje zatrzymany",
            "The container goes to the Exited state and stays stopped",
          ),
          opt(
            "restarts",
            "Docker automatycznie zrestartuje kontener",
            "Docker will automatically restart the container",
          ),
          opt(
            "deleted",
            "Kontener zostanie automatycznie usunięty",
            "The container will be automatically removed",
          ),
          opt(
            "operator",
            "Docker czeka na ręczną decyzję operatora",
            "Docker waits for a manual decision from the operator",
          ),
        ],
        correctId: stopsCorrect ? "stops" : "restarts",
      },
      explanation: {
        pl: stopsCorrect
          ? "Kontener kończy razem z procesem PID 1 i zostaje w stanie Exited. Restart policy steruje tylko zachowaniem po zakończeniu — `no` znaczy „nigdy nie restartuj”."
          : policy === "always"
            ? "`always` restartuje kontener niezależnie od kodu wyjścia (też przy 0) — docker podnosi go z powrotem."
            : "`on-failure` restartuje tylko przy niezerowym kodzie wyjścia (tu: 1). Przy kodzie 0 kontener zostałby zatrzymany. Limity restartów ustawia `--restart on-failure:N`.",
        en: stopsCorrect
          ? "The container ends together with the PID 1 process and stays in the Exited state. The restart policy only controls what happens after it ends — `no` means “never restart”."
          : policy === "always"
            ? "`always` restarts the container regardless of the exit code (even 0) — Docker brings it back up."
            : "`on-failure` restarts only on a non-zero exit code (here: 1). With code 0 the container would stay stopped. Restart limits: `--restart on-failure:N`.",
      },
    };
  },
};

const runtimePid1Mid: TaskVariant = {
  id: "containers.runtime.pid1.mid",
  archetype: "runtime-lifecycle",
  domain: "runtime",
  level: "mid",
  constraint: "pid1-signals",
  paramSpace: 1,
  build: () => ({
    archetype: "runtime-lifecycle",
    domain: "runtime",
    level: "mid",
    constraint: "pid1-signals",
    question: {
      pl: "Aplikacja działa jako PID 1 w kontenerze (`CMD [\"./app\"]`) i nie obsługuje żadnych sygnałów. Co się stanie przy `docker stop`?",
      en: "The application runs as PID 1 in the container (`CMD [\"./app\"]`) and handles no signals at all. What happens on `docker stop`?",
    },
    code: [
      "FROM ubuntu:24.04",
      "COPY app /app/app",
      'CMD ["./app"]        # app = proces PID 1, brak obsługi sygnałów',
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "kills",
          "SIGTERM zabija PID 1 tak jak każdy inny proces — kontener staje od razu",
          "SIGTERM kills PID 1 like any other process — the container stops immediately",
        ),
        opt(
          "ignored",
          "Nieobsługiwany SIGTERM nie zabija PID 1 — docker stop czeka do timeoutu i kończy SIGKILL-em",
          "An unhandled SIGTERM does not kill PID 1 — docker stop waits until the timeout and ends with SIGKILL",
        ),
        opt(
          "nosignal",
          "PID 1 nie może dostać żadnego sygnału — docker stop jest ignorowany",
          "PID 1 cannot receive any signal — docker stop is ignored",
        ),
        opt(
          "children-only",
          "Sygnały trafiają tylko do procesów potomnych, nie do PID 1",
          "Signals reach only child processes, not PID 1",
        ),
      ],
      correctId: "ignored",
    },
    explanation: {
      pl: "Jądro traktuje PID 1 specjalnie: sygnałów, których domyślną akcją jest zakończenie procesu (takich jak SIGTERM), nie dostarcza się, jeśli proces nie ma własnego handlera — więc „zwykły” program jako PID 1 przetrwa SIGTERM i docker po timeoucie (domyślnie 10 s) dobije go SIGKILL-em. PID 1 adoptuje też osierotki i musi je „sprzątać” (reap), inaczej zostają zombie. Rozwiązania: obsługa sygnałów w kodzie albo init (np. `docker run --init`, tini/dumb-init), który przekazuje sygnały i reapuje.",
      en: "The kernel treats PID 1 specially: signals whose default action terminates the process (like SIGTERM) are not delivered unless the process installs a handler — so a “plain” program running as PID 1 survives SIGTERM and docker finishes it with SIGKILL after the timeout (10 s by default). PID 1 also adopts orphans and must reap them, or zombies pile up. Fixes: handle signals in the code, or use an init (e.g. `docker run --init`, tini/dumb-init) that forwards signals and reaps.",
    },
  }),
};

const runtimeGraceSenior: TaskVariant = {
  id: "containers.runtime.grace.senior",
  archetype: "runtime-lifecycle",
  domain: "runtime",
  level: "senior",
  constraint: "stop-grace-period",
  paramSpace: 2, // czas draina ∈ {5, 20} s
  build: (rng) => {
    const drain = pick(rng, [5, 20] as const);
    const fits = drain <= 10;
    return {
      archetype: "runtime-lifecycle",
      domain: "runtime",
      level: "senior",
      constraint: "stop-grace-period",
      question: {
        pl: "Aplikacja obsługuje SIGTERM i potrzebuje " + drain + " s na domknięcie otwartych połączeń (drain). `docker stop` wysyła SIGTERM i czeka 10 s (domyślny grace period), potem wysyła SIGKILL. Co się stanie przy restarcie?",
        en: "The application handles SIGTERM and needs " + drain + " s to finish open connections (drain). `docker stop` sends SIGTERM and waits 10 s (the default grace period), then sends SIGKILL. What happens on restart?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "always-fine",
            "Zawsze zdąży — SIGKILL nie przerywa graceful shutdown",
            "It always fits — SIGKILL never interrupts a graceful shutdown",
          ),
          opt(
            fits ? "fits" : "truncated",
            fits
              ? "Zdąży: drain (" + drain + " s) mieści się w oknie 10 s — kontener kończy czysto"
              : "Nie zdąży: po 10 s przyjdzie SIGKILL i otwarte żądania (drain " + drain + " s) zostaną ucięte",
            fits
              ? "It fits: the drain (" + drain + " s) is within the 10 s window — the container shuts down cleanly"
              : "It does not fit: after 10 s SIGKILL arrives and open requests (drain " + drain + " s) get cut off",
          ),
          opt(
            "instant",
            "SIGKILL przychodzi natychmiast po SIGTERM — bez czekania",
            "SIGKILL arrives immediately after SIGTERM — no waiting",
          ),
          opt(
            "nokill",
            "docker stop nie wysyła SIGKILL-a — czeka w nieskończoność",
            "docker stop never sends SIGKILL — it waits forever",
          ),
        ],
        correctId: fits ? "fits" : "truncated",
      },
      explanation: {
        pl: "Grace period to okno między SIGTERM a SIGKILL (domyślnie 10 s; `--stop-timeout` lub `stop_grace_period` w compose). Jeśli aplikacja potrzebuje dłużej, SIGKILL ucina jej pracę w połowie — trzeba wydłużyć okno LUB skrócić drain (np. zamykaj listenery szybciej, przyjmuj mniej równoległych żądań). Sam SIGTERM bez handlera nie robi nic (PID 1), a handler bez wystarczającego okna też nie.",
        en: "The grace period is the window between SIGTERM and SIGKILL (10 s by default; `--stop-timeout` or `stop_grace_period` in compose). If the application needs longer, SIGKILL cuts its work in half — either widen the window OR shorten the drain (e.g. close listeners faster, accept fewer concurrent requests). SIGTERM alone without a handler does nothing (PID 1), and a handler without enough window does not help either.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Archetype: security-hardening — izolacja i uprawnienia
// ---------------------------------------------------------------------------

const securityRootJunior: TaskVariant = {
  id: "containers.security.root.junior",
  archetype: "security-hardening",
  domain: "security",
  level: "junior",
  constraint: "non-root",
  paramSpace: 1,
  build: () => ({
    archetype: "security-hardening",
    domain: "security",
    level: "junior",
    constraint: "non-root",
    question: {
      pl: "Dockerfile nie ma instrukcji `USER` — aplikacja w kontenerze działa jako root. Dlaczego to ryzyko?",
      en: "The Dockerfile has no `USER` instruction — the application inside the container runs as root. Why is that a risk?",
    },
    code: [
      "FROM node:20",
      "WORKDIR /app",
      "COPY . .",
      "RUN npm ci --omit=dev",
      'CMD ["node", "server.js"]   # brak USER — proces działa jako root',
      "                            # (no USER — the process runs as root)",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "nothing",
          "Nic — kontenery są w pełni izolowane, root w środku nic nie daje",
          "Nothing — containers are fully isolated, root inside gains nothing",
        ),
        opt(
          "weakens",
          "Przejęty proces ma roota w kontenerze — przy niebezpiecznych mountach lub capabilitys to prosta droga dalej; least privilege mówi: nie-root",
          "A compromised process gets root inside the container — with dangerous mounts or capabilities that is a straight path further; least privilege says: non-root",
        ),
        opt(
          "host-root",
          "Root w kontenerze oznacza natychmiast roota na hoście",
          "Root in the container immediately means root on the host",
        ),
        opt(
          "slow",
          "Root w kontenerze spowalnia aplikację — to pytanie o wydajność",
          "Root in the container slows the application down — it is a performance question",
        ),
      ],
      correctId: "weakens",
    },
    explanation: {
      pl: "Root w kontenerze to nie „od razu root na hoście”, ale realne osłabienie izolacji: błąd w jądrze lub runpace'ie, niebezpieczny mount (np. socket dockera) czy nadmiarowe capabilitys zamieniają przejęcie procesu w przejęcie hosta. Do tego pliki tworzone przez roota blokują późniejsze zmiany i utrudniają zarządzanie kontenerem. Poprawka: `USER` z nie-rootowym użytkownikiem (np. `RUN useradd -r app` + `USER app`).",
      en: "Root in the container is not “instantly root on the host”, but it genuinely weakens isolation: a kernel or runtime bug, a dangerous mount (e.g. the docker socket) or excess capabilities turn a process compromise into a host compromise. Also, files created by root block later changes and complicate container management. Fix: a `USER` with a non-root account (e.g. `RUN useradd -r app` + `USER app`).",
    },
  }),
};

const securityFlagsMid: TaskVariant = {
  id: "containers.security.flags.mid",
  archetype: "security-hardening",
  domain: "security",
  level: "mid",
  constraint: "least-privilege",
  paramSpace: 1,
  build: () => ({
    archetype: "security-hardening",
    domain: "security",
    level: "mid",
    constraint: "least-privilege",
    question: {
      pl: "Które z tych ustawień kontenera OSŁABIAJĄ jego izolację? (wielokrotny wybór)",
      en: "Which of these container settings WEAKEN its isolation? (multi-select)",
    },
    code: null,
    answer: {
      kind: "multi",
      options: [
        opt(
          "privileged",
          "Uruchomienie z `--privileged`",
          "Running with `--privileged`",
        ),
        opt(
          "docker-sock",
          "Zamontowanie socketa demona: `-v /var/run/docker.sock:/var/run/docker.sock`",
          "Mounting the daemon socket: `-v /var/run/docker.sock:/var/run/docker.sock`",
        ),
        opt(
          "readonly",
          "Root filesystem read-only: `--read-only`",
          "Read-only root filesystem: `--read-only`",
        ),
        opt(
          "user",
          "Run as non-root: `USER 10001:10001`",
          "Run as non-root: `USER 10001:10001`",
        ),
      ],
      correctIds: ["privileged", "docker-sock"],
    },
    explanation: {
      pl: "`--privileged` oddaje kontenerowi wszystkie capabilitys i urządzenia hosta — to już nie izolacja, a pół-hosta. Socket dockera w kontenerze oznacza pełną kontrolę nad demonem, a demon działa jako root na hoście — czyli de facto root na hoście. `--read-only` i nie-root user wzmacniają izolację (mniej zapisywalnej powierzchni i mniej uprawnień).",
      en: "`--privileged` hands the container all host capabilities and devices — that is no longer isolation, it is half a host. The docker socket inside the container means full control over the daemon, and the daemon runs as root on the host — effectively root on the host. `--read-only` and a non-root user strengthen isolation (less writable surface, fewer privileges).",
    },
  }),
};

const securityRootfsSenior: TaskVariant = {
  id: "containers.security.rootfs.senior",
  archetype: "security-hardening",
  domain: "security",
  level: "senior",
  constraint: "read-only-rootfs",
  paramSpace: 1,
  build: () => ({
    archetype: "security-hardening",
    domain: "security",
    level: "senior",
    constraint: "read-only-rootfs",
    question: {
      pl: "Serwis działa z `read_only: true`, ale zapisuje pliki tymczasowe do `/tmp` i pidfile do `/run` — po włączeniu read-only dostaje błędy EROFS i wysiada. Jak zachować read-only rootfs i jednocześnie pozwolić aplikacji zapisywać?",
      en: "The service runs with `read_only: true`, but writes temp files to `/tmp` and a pidfile to `/run` — after enabling read-only it gets EROFS errors and dies. How do you keep the read-only rootfs while still letting the application write?",
    },
    code: [
      "# docker-compose.yml",
      "services:",
      "  app:",
      "    image: myapp:1.0",
      "    read_only: true",
      "    # aplikacja potrzebuje: /tmp (pliki tymczasowe), /run (pidfile)",
      "    # (the app needs: /tmp (temp files), /run (pidfile))",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "disable",
          "Wyłączyć `read_only` — to jedyny sposób",
          "Disable `read_only` — that is the only way",
        ),
        opt(
          "tmpfs",
          "Zamontować tmpfs na `/tmp` i `/run` — te katalogi stają się zapisywalne, reszta rootfs zostaje read-only",
          "Mount tmpfs on `/tmp` and `/run` — those directories become writable, the rest of the rootfs stays read-only",
        ),
        opt(
          "chmod",
          "Wykonać `chmod 777 /` w Dockerfile",
          "Run `chmod 777 /` in the Dockerfile",
        ),
        opt(
          "root",
          "Uruchamiać kontener jako root — root może pisać wszędzie",
          "Run the container as root — root can write everywhere",
        ),
      ],
      correctId: "tmpfs",
    },
    explanation: {
      pl: "tmpfs to montowanie w pamięci: katalogi `/tmp` i `/run` stają się zapisywalne (i ulotne — co pasuje do plików tymczasowych), a rootfs zostaje read-only, więc compromise nie ma gdzie się zakorzenić. Trwałe dane idą na wolumeny (z `ro` tam, gdzie się da), a `chmod 777` i root niszczą dokładnie to, co read-only miało chronić.",
      en: "tmpfs is an in-memory mount: `/tmp` and `/run` become writable (and ephemeral — which fits temp files), while the rootfs stays read-only, so a compromise has nowhere to root itself. Persistent data goes to volumes (with `ro` where possible), and `chmod 777` plus root destroy exactly what read-only was meant to protect.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: bug-fix — klasyczne błędy Dockerfile / runtime
// ---------------------------------------------------------------------------

const bugCopyFirstJunior: TaskVariant = {
  id: "containers.bug.copyfirst.junior",
  archetype: "bug-fix",
  domain: "dockerfile",
  level: "junior",
  constraint: "manifest-first",
  paramSpace: 2, // stack ∈ {node, python}
  build: (rng) => {
    const stack = pick(rng, ["node", "python"] as const);
    const cfg = {
      node: {
        dockerfile: [
          "FROM node:20",
          "WORKDIR /app",
          "COPY . .",
          "RUN npm ci",
          "RUN npm run build",
        ],
        install: "npm ci",
      },
      python: {
        dockerfile: [
          "FROM python:3.12-slim",
          "WORKDIR /app",
          "COPY . .",
          "RUN pip install -r requirements.txt",
        ],
        install: "pip install -r requirements.txt",
      },
    }[stack];
    return {
      archetype: "bug-fix",
      domain: "dockerfile",
      level: "junior",
      constraint: "manifest-first",
      question: {
        pl: "Build tej aplikacji " + stack + " trwa za długo: każda zmiana jednego wiersza kodu sprawia, że `RUN " + cfg.install + "` (2 minuty) odpala się od nowa. Jaki jest problem?",
        en: "This " + stack + " application build takes too long: every one-line code change makes `RUN " + cfg.install + "` (2 minutes) re-run. What is the problem?",
      },
      code: cfg.dockerfile.join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "copy-first",
            "`COPY . .` przed instalacją zależności — każda zmiana pliku źródłowego unieważnia cache warstwy instalacji; manifesty trzeba kopiować osobno i wcześniej",
            "`COPY . .` before installing dependencies — any source file change invalidates the install layer cache; manifests must be copied separately and earlier",
          ),
          opt(
            "install-wrong",
            "Komenda `RUN " + cfg.install + "` jest nieprawidłowa i zawsze odpala się od nowa",
            "The `RUN " + cfg.install + "` command is invalid and always re-runs",
          ),
          opt(
            "normal",
            "To normalne zachowanie cache Dockera — nic złego",
            "This is normal Docker cache behavior — nothing wrong",
          ),
          opt(
            "workdir",
            "Winny jest `WORKDIR /app` — powinien być inny",
            "The culprit is `WORKDIR /app` — it should be something else",
          ),
        ],
        correctId: "copy-first",
      },
      explanation: {
        pl: "Warstwa przestaje być z cache od pierwszej zmienionej instrukcji. `COPY . .` zmienia się przy każdej modyfikacji kodu, więc wszystko po nim (tu: instalacja zależności) odpala się od nowa. Poprawka: `COPY package*.json ./` (odpowiednio manifesty) → `RUN <install>` → `COPY . .` → reszta.",
        en: "A layer stops being cached at the first changed instruction. `COPY . .` changes with every code modification, so everything after it (here: the dependency install) re-runs. Fix: `COPY package*.json ./` (or the respective manifest) → `RUN <install>` → `COPY . .` → the rest.",
      },
    };
  },
};

const bugEntrypointMid: TaskVariant = {
  id: "containers.bug.entrypoint.mid",
  archetype: "bug-fix",
  domain: "dockerfile",
  level: "mid",
  constraint: "entrypoint-cmd",
  paramSpace: 2, // pary portów ∈ {(8080,9090), (3000,4000)}
  build: (rng) => {
    const pair = pick(rng, [
      [8080, 9090],
      [3000, 4000],
    ] as const);
    const cmdPort = pair[0];
    const runPort = pair[1];
    return {
      archetype: "bug-fix",
      domain: "dockerfile",
      level: "mid",
      constraint: "entrypoint-cmd",
      question: {
        pl: "Obraz ma ENTRYPOINT (exec form) i CMD z domyślnym portem. Ktoś wykonuje `docker run obraz --port " + runPort + "`. Jak Docker złoży finalne argumenty?",
        en: "The image has an ENTRYPOINT (exec form) and a CMD with a default port. Someone runs `docker run image --port " + runPort + "`. How does Docker assemble the final arguments?",
      },
      code: [
        'ENTRYPOINT ["./server"]',
        'CMD ["--port", "' + cmdPort + '"]',
        "",
        "# uruchomienie (run):",
        "docker run myimage --port " + runPort,
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "replace",
            "./server --port " + runPort + " — argumenty z `docker run` zastępują CMD i doklejają się do ENTRYPOINT",
            "./server --port " + runPort + " — arguments from `docker run` replace the CMD and are appended to the ENTRYPOINT",
          ),
          opt(
            "cmd-wins",
            "./server --port " + cmdPort + " — CMD wygrywa, argumenty z run są ignorowane",
            "./server --port " + cmdPort + " — the CMD wins, run arguments are ignored",
          ),
          opt(
            "both",
            "./server --port " + cmdPort + " --port " + runPort + " — oba zestawy argumentów",
            "./server --port " + cmdPort + " --port " + runPort + " — both argument sets",
          ),
          opt(
            "fails",
            "docker run się nie powiedzie — kolizja argumentów ENTRYPOINT i CMD",
            "docker run fails — ENTRYPOINT and CMD arguments collide",
          ),
        ],
        correctId: "replace",
      },
      explanation: {
        pl: "Przy exec-form ENTRYPOINT CMD daje „domyślne argumenty”; to, co poda `docker run`, je zastępuje, a finalne argv = ENTRYPOINT + argumenty z run. Dzięki temu ENTRYPOINT może być sztywnym interpreterem (np. `server`), a CMD/argumenty konfiguracją. Jeśli chcesz, żeby argumenty zawsze dolegały niezależnie od run, wpisz je wprost w ENTRYPOINT.",
        en: "With an exec-form ENTRYPOINT, the CMD provides “default arguments”; what `docker run` supplies replaces them, and the final argv = ENTRYPOINT + run arguments. This lets the ENTRYPOINT be a fixed interpreter (e.g. `server`) and the CMD/arguments be configuration. If you want arguments to always append regardless of run, put them directly in the ENTRYPOINT.",
      },
    };
  },
};

const bugEnvSecretSenior: TaskVariant = {
  id: "containers.bug.envsecret.senior",
  archetype: "bug-fix",
  domain: "dockerfile",
  level: "senior",
  constraint: "secret-in-layer",
  paramSpace: 1,
  build: () => ({
    archetype: "bug-fix",
    domain: "dockerfile",
    level: "senior",
    constraint: "secret-in-layer",
    question: {
      pl: "Co jest złego z trzymaniem sekreta w `ENV` w Dockerfile?",
      en: "What is wrong with keeping a secret in `ENV` in the Dockerfile?",
    },
    code: [
      "FROM node:20",
      "ENV API_TOKEN=***",
      "WORKDIR /app",
      "COPY . .",
      "RUN npm ci --omit=dev",
      'CMD ["node", "server.js"]',
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "nothing",
          "Nic — ENV jest szyfrowany przez Dockera",
          "Nothing — the ENV is encrypted by Docker",
        ),
        opt(
          "layer",
          "Secret jest wypalony w warstwach obrazu — każdy, kto ściągnie obraz, odczyta go (`docker history`, zawartość warstw); warstwy żyją też w registry",
          "The secret is baked into the image layers — anyone who pulls the image can read it (`docker history`, layer contents); layers also live in the registry",
        ),
        opt(
          "runtime-only",
          "To bezpieczne, bo ENV znika po zatrzymaniu kontenera",
          "It is safe because the ENV disappears once the container stops",
        ),
        opt(
          "size",
          "Jedynym problemem jest rozmiar obrazu — sam secret jest w porządku",
          "The only problem is the image size — the secret itself is fine",
        ),
      ],
      correctId: "layer",
    },
    explanation: {
      pl: "Każda instrukcja Dockerfile'a tworzy warstwę; `ENV API_TOKEN=*** zostaje w metadanych i historii tej warstwy na zawsze, razem z samym obrazem w registry. Każdy, kto ma obraz, wyciągnie token (np. przez `docker history` albo zamontowanie warstw). Poprawka: sekreta wstrzykuj w runtime — zmienne środowiskowe z secret manage'a, docker secrets (swarm) albo pliki mountowane z sejfu; w buildie używaj BuildKit secrets (`--secret`), żeby nie lądowały w warstwie.",
      en: "Every Dockerfile instruction creates a layer; `ENV API_TOKEN=*** stays in that layer's metadata and history forever, together with the image itself in the registry. Anyone who has the image can extract the token (e.g. via `docker history` or by mounting the layers). Fix: inject secrets at runtime — environment variables from a secret manager, docker secrets (swarm), or files mounted from a vault; in builds use BuildKit secrets (`--secret`) so they never land in a layer.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const CONTAINERS_VARIANTS: TaskVariant[] = [
  cacheRebuildJunior,
  cacheOrderMid,
  cacheContextSenior,
  sizeBloatJunior,
  sizeMultistageMid,
  sizeBaseSenior,
  runtimeExitJunior,
  runtimePid1Mid,
  runtimeGraceSenior,
  securityRootJunior,
  securityFlagsMid,
  securityRootfsSenior,
  bugCopyFirstJunior,
  bugEntrypointMid,
  bugEnvSecretSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function containersCombinationCount(): number {
  return CONTAINERS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}