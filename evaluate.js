(function () {
    const runtime = cr_getC2Runtime();

    let lastCheckpointId = runtime.all_global_vars[12].data;
    let startTime = null;
    let lastSplitTime = null;
    let splits = [];

    const MAX_SPLITS_SHOWN = 5; // 🔥 change this to show more/less previous splits

    // ---- HUD ----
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

    function formatTime(ms) {
        const totalSeconds = ms / 1000;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = (totalSeconds % 60).toFixed(2).padStart(5, "0");
        return `${minutes}:${seconds}`;
    }

    function updateHUD(now) {
        if (startTime === null) {
            hud.textContent = "Waiting for first checkpoint...";
            return;
        }

        let text = `Total: ${formatTime(now - startTime)}\n`;

        const splitsToShow = splits.slice(-MAX_SPLITS_SHOWN);
        splitsToShow.forEach((split, i) => {
            text += `Split ${splits.length - splitsToShow.length + i + 1}: ${formatTime(split)}\n`;
        });

        hud.textContent = text.trim();
    }

    function loop() {
        const now = performance.now();
        const currentCheckpointId = runtime.all_global_vars[12].data;

        if (currentCheckpointId !== lastCheckpointId) {
            if (startTime === null) {
                startTime = now;
                lastSplitTime = now;
                console.log("Timer started");
            } else {
                const splitDuration = now - lastSplitTime;
                splits.push(splitDuration);
                lastSplitTime = now;

                console.log(
                    `Checkpoint ${splits.length} split:`,
                    (splitDuration / 1000).toFixed(2),
                    "seconds"
                );
            }

            lastCheckpointId = currentCheckpointId;
        }

        updateHUD(now);
        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
})();
