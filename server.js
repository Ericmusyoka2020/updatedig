const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");

const app = express();
app.use(cors());

app.get("/download", (req, res) => {
    const videoUrl = req.query.url;
    if (!videoUrl) return res.status(400).json({ error: "No URL provided" });

    // yt-dlp: merge best video + audio
    const command = `yt-dlp -f "bestvideo+bestaudio/best" --merge-output-format mp4 --no-warnings --dump-json "${videoUrl}"`;

    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error("Error:", stderr);
            return res.status(500).json({ error: "Failed to fetch video info" });
        }

        try {
            const info = JSON.parse(stdout);

            // pick best mp4 format with audio
            const bestFormat = info.formats
                .filter(f => f.url && f.ext === "mp4" && f.acodec !== "none")
                .sort((a, b) => (b.height || 0) - (a.height || 0))[0];

            if (!bestFormat) return res.status(404).json({ error: "No mp4 video with audio found" });

            res.json({
                title: info.title,
                uploader: info.uploader || "Unknown",
                duration: info.duration || 0,
                url: bestFormat.url
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ error: "Parsing failed" });
        }
    });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
