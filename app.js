// Base API class
class ApiService {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
    }

    async getJson(endpoint) {
        try {
            const response = await fetch(this.baseUrl + endpoint);
            if (!response.ok) throw new Error("HTTP error " + response.status);

            return await response.json();
        } catch (err) {
            console.error("API Error:", err);
            throw err;
        }
    }
}

// Fact services
class FactService extends ApiService {}

class NatureFactService extends FactService {
    constructor() {
        super("https://catfact.ninja");
        this.fallbackFacts = [
            "Moss can survive in space for over a year.",
            "Honey never spoils when sealed and kept dry.",
            "Some bamboo species can grow almost a meter per day.",
            "Octopuses have three hearts that beat separately.",
            "Dolphins call each other by unique signature whistles."
        ];
    }
    async getFact() {
        try {
            const data = await this.getJson("/fact");
            if (!data?.fact) throw new Error("Missing fact payload");
            return data.fact;
        } catch (err) {
            console.warn("Using fallback nature fact", err);
            const i = Math.floor(Math.random() * this.fallbackFacts.length);
            return this.fallbackFacts[i];
        }
    }
}

class QuoteService extends FactService {
    constructor() {
        super("https://api.quotable.io"); 
        this.fallbackQuotes = [
            { content: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
            { content: "Action is the antidote to anxiety.", author: "Joan Baez" },
            { content: "Focus is a matter of deciding what things you are not going to do.", author: "John Carmack" },
            { content: "Small steps add up faster than you think.", author: "Unknown" },
            { content: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear" }
        ];
    }
    async getQuote() {
        try {
            const data = await this.getJson("/random");
            if (!data?.content) throw new Error("Missing quote payload");
            return `"${data.content}" - ${data.author || "Unknown"}`;
        } catch (err) {
            console.warn("Using fallback quote", err);
            const q = this.fallbackQuotes[Math.floor(Math.random() * this.fallbackQuotes.length)];
            return `"${q.content}" - ${q.author}`;
        }
    }
}

// Preset class
class SoundPreset {
    constructor(p) {
        Object.assign(this, p);
    }

    title() {
        return `${this.name} (${this.mood}) - ${new Date(this.timestamp).toLocaleString()}`;
    }

    settings() {
        return `Volume: ${this.volume}/10 | Reverb: ${this.reverb}/10 | Effects: ${this.effects.join(", ")}`;
    }
}

// Main App
class AuraPluseApp {
    constructor() {
        this.natureService = new NatureFactService();
        this.quoteService = new QuoteService();

        this.presets = [];

        this.settings = JSON.parse(`{"maxHistory":7}`);

        this.moods = {
            Calm:  { name: "Gentle Waves", volume: 4, reverb: 7, effects: ["Soft pad", "Ocean swell"] },
            Stormy:{ name: "Electro Storm", volume: 8, reverb: 5, effects: ["Thunder", "Rain"] },
            Cosmic:{ name: "Starlight Echoes", volume: 5, reverb: 9, effects: ["Space choir", "Pulse"] },
            Forest:{ name: "Deep Woods", volume: 5, reverb: 6, effects: ["Birds", "Wind"] },
            Retro: { name: "Synth Arcade", volume: 7, reverb: 4, effects: ["Chiptune", "Tape hiss"] },
            Focus: { name: "Study Tunnel", volume: 3, reverb: 5, effects: ["Soft noise", "Simple pluck"] }
        };

        this.cacheDOM();
        this.loadHistory();
        this.bindEvents();
        this.renderHistory();
    }

    cacheDOM() {
        this.moodSelect = document.getElementById("moodSelect");
        this.moodLabel  = document.getElementById("moodLabel");

        this.generateBtn = document.getElementById("generateBtn");
        this.clearBtn    = document.getElementById("clearHistoryBtn");
        this.exportBtn   = document.getElementById("exportJsonBtn");

        this.statusMsg   = document.getElementById("statusMessage");

        this.presetName  = document.getElementById("presetName");
        this.presetSet   = document.getElementById("presetSettings");
        this.natureEl    = document.getElementById("natureFact");
        this.quoteEl     = document.getElementById("quoteText");

        this.historyList = document.getElementById("historyList");
        this.exportArea  = document.getElementById("exportArea");
    }

    bindEvents() {
        this.moodSelect.addEventListener("change", () => {
            this.moodLabel.textContent = "Current mood: " + this.moodSelect.value;
        });

        this.generateBtn.addEventListener("click", () => this.generatePreset());
        this.clearBtn.addEventListener("click", () => this.clearHistory());
        this.exportBtn.addEventListener("click", () => this.exportJSON());
    }

    loadHistory() {
        const saved = localStorage.getItem("aurapluse_presets");
        if (saved) {
            this.presets = JSON.parse(saved).map(p => new SoundPreset(p));
        }
    }

    saveHistory() {
        localStorage.setItem("aurapluse_presets", JSON.stringify(this.presets));
    }

    async generatePreset() {
        const mood = this.moods[this.moodSelect.value];

        this.statusMsg.textContent = "Generating preset...";

        try {
            const [fact, quote] = await Promise.all([
                this.natureService.getFact(),
                this.quoteService.getQuote()
            ]);

            const preset = new SoundPreset({
                ...mood,
                mood: this.moodSelect.value,
                natureFact: fact,
                quote: quote,
                timestamp: Date.now(),
                id: Date.now()
            });

            this.presets = [...this.presets, preset].slice(-this.settings.maxHistory);
            this.saveHistory();

            this.displayPreset(preset);
            this.renderHistory();
            this.statusMsg.textContent = "Preset generated!";
        } catch {
            this.statusMsg.textContent = "Error generating preset.";
        }
    }

    displayPreset(preset) {
        this.presetName.textContent = preset.title();
        this.presetSet.textContent  = preset.settings();
        this.natureEl.textContent   = preset.natureFact;
        this.quoteEl.textContent    = preset.quote;
    }

    renderHistory() {
        this.historyList.innerHTML = "";

        if (this.presets.length === 0) {
            this.historyList.innerHTML = `<li class="history-empty">No presets yet.</li>`;
            return;
        }

        this.presets.slice().reverse().forEach(p => {
            const li = document.createElement("li");
            li.className = "history-item";
            li.innerHTML = `
                <strong>${p.title()}</strong>
                <div>${p.settings()}</div>
                <div>Nature: ${p.natureFact}</div>
                <div>Quote: ${p.quote}</div>
            `;
            this.historyList.appendChild(li);
        });
    }

    clearHistory() {
        this.presets = [];
        localStorage.removeItem("aurapluse_presets");
        this.renderHistory();
        this.statusMsg.textContent = "History cleared.";
    }

    exportJSON() {
        this.exportArea.value = JSON.stringify(this.presets, null, 2);
        this.statusMsg.textContent = "Exported JSON below.";
    }
}

window.addEventListener("DOMContentLoaded", () => new AuraPluseApp());

