(function () {

    // ---------------- WAIT FOR CONSTRUCT + GAMETIME ----------------
    function waitForConstruct(callback) {
        const interval = setInterval(() => {
            const win = findRuntimeWindow();
            const accessors = getAccessors(win);

            if (accessors.getGameTime() != null) {
                clearInterval(interval);
                console.log("Construct + GameTime detected");
                callback(win, accessors);
            }
        }, 500);
    }

    // ---------------- FIND WINDOW THAT ACTUALLY HAS CONSTRUCT ----------------
    function findRuntimeWindow() {
        // Check current window first
        if (window.cr_getC2Runtime || window.c3_runtimeInterface) {
            return window;
        }

        // Check all iframes
        for (let i = 0; i < window.frames.length; i++) {
            try {
                const f = window.frames[i];
                if (f.cr_getC2Runtime || f.c3_runtimeInterface) {
                    console.log("Using runtime from iframe index", i);
                    return f;
                }
            } catch (e) {}
        }

        return window;
    }

    // ---------------- ACCESSORS ----------------
    function getAccessors(win) {
        // Construct 3
        if (win.c3_runtimeInterface?._localRuntime?._iRuntime?.globalVars) {
            const globals = win.c3_runtimeInterface._localRuntime._iRuntime.globalVars;
            return {
                getCheckpoint: () => globals.Current_Checkpoint,
                getGameTime: () => globals.GameTime
            };
        }

        // Construct 2
        if (win.cr_getC2Runtime) {
            const runtime = win.cr_getC2Runtime();

            let checkpointVar = null;
            let gameTimeVar = null;

            for (let v of runtime.all_global_vars) {
                if (v.name === "CurrentCheckpointID") checkpointVar = v;
                if (v.name === "GameTime") gameTimeVar = v;
            }

            return {
                getCheckpoint: () => checkpointVar?.data ?? null,
                getGameTime: () => gameTimeVar?.data ?? null
            };
        }

        return {
            getCheckpoint: () => null,
            getGameTime: () => null
        };
    }

    // ---------------- START AFTER READY ----------------
    waitForConstruct((runtimeWindow, { getCheckpoint, getGameTime }) => {

        let startGameTime = getGameTime();
        let lastSplitGameTime = startGameTime;
        let lastCheckpointId = getCheckpoint();
        let splits = [];

        const MAX_SPLITS_SHOWN = 5; // 🔧 Change this to show more/fewer splits

        // ---------------- HUD ----------------
        const hud = document.createElement("div");
        hud.style.position = "fixed";
        hud.style.top = "10px";
        hud.style.left = "10px";
        hud.style.padding = "8px 12px";
        hud.style.background = "rgba(0,0,0,0.65)";
        hud.style.color = "#00ff88";
        hud.style.fontFamily = "monospace";
        hud.style.fontSize = "15px";
        hud.style.zIndex = "999999";
        hud.style.borderRadius = "8px";
        hud.style.pointerEvents = "none";
        hud.style.whiteSpace = "pre";
        document.body.appendChild(hud);

        function formatTime(seconds) {
            seconds = Math.max(0, seconds);
            const minutes = Math.floor(seconds / 60);
            const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
            return `${minutes}:${secs}`;
        }

        function updateHUD() {
            const currentGameTime = getGameTime();
            if (currentGameTime == null) {
                hud.textContent = "Waiting for game time...";
                return;
            }

            let text = `Total: ${formatTime(currentGameTime - startGameTime)}\n`;

            const splitsToShow = splits.slice(-MAX_SPLITS_SHOWN);
            splitsToShow.forEach((split, i) => {
                text += `Split ${splits.length - splitsToShow.length + i + 1}: ${formatTime(split)}\n`;
            });

            hud.textContent = text.trim();
        }

        function loop() {
            const currentCheckpointId = getCheckpoint();
            const currentGameTime = getGameTime();

            if (
                currentCheckpointId !== null &&
                currentCheckpointId !== lastCheckpointId &&
                currentGameTime !== null
            ) {
                const splitDuration = currentGameTime - lastSplitGameTime;
                splits.push(splitDuration);
                lastSplitGameTime = currentGameTime;

                console.log(`Split ${splits.length}: ${splitDuration.toFixed(2)} seconds`);
                lastCheckpointId = currentCheckpointId;
            }

            updateHUD();
            requestAnimationFrame(loop);
        }

        requestAnimationFrame(loop);
    });

})();
