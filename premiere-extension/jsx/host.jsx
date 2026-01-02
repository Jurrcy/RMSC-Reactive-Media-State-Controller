/**
 * RMSC - ExtendScript Host Script
 * 
 * Provides access to Premiere Pro's playback state.
 * This runs in Premiere Pro's ExtendScript engine.
 */

/**
 * Check if Premiere Pro is currently playing
 * @returns {string} 'true' if playing, 'false' if stopped
 */
function getPlaybackState() {
    try {
        // Check if we have an active sequence
        var seq = app.project.activeSequence;
        if (!seq) {
            return 'false';
        }

        // Get the player position
        // When playing, the position is constantly changing
        // We use a time-based check to detect playback
        var pos1 = seq.getPlayerPosition().ticks;

        // Wait a tiny bit (using a simple loop since we can't use setTimeout)
        var startTime = new Date().getTime();
        while (new Date().getTime() - startTime < 50) {
            // busy wait
        }

        var pos2 = seq.getPlayerPosition().ticks;

        // If position changed, we're playing
        if (pos1 !== pos2) {
            return 'true';
        }

        return 'false';

    } catch (e) {
        // If anything goes wrong, assume not playing
        $.writeln('RMSC Error: ' + e.message);
        return 'false';
    }
}

/**
 * Get current sequence name (for debugging)
 */
function getSequenceName() {
    try {
        var seq = app.project.activeSequence;
        if (seq) {
            return seq.name;
        }
        return 'No active sequence';
    } catch (e) {
        return 'Error: ' + e.message;
    }
}
