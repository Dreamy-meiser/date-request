const config = window.CONFIG;

// Global variables
let noClickCount = 0;
let clickCounter = 0;
let typedString = '';
let mouseX = 0, mouseY = 0;
let skyHue = 340;
let backgroundMusic = null;
let penScratchSound = null;
let ttsUtterance = null;
let isTTSPlaying = false;

window.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    initializeText();
    setupEventListeners();
    createFloatingElements();
    setupMusic();
    initParticleSystem();
    initSecretCodeDetection();
    startSkyColorCycle();
    initPenSound();
    initTTS();
    
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });
});

function initializeText() {
    document.querySelector('.name-highlight').textContent = config.herName;
    document.querySelector('.intro-line').innerHTML = `hey <span class="name-highlight">${config.herName}</span>`;
    document.querySelector('.intro-text').textContent = config.intro.text;
    document.querySelector('.start-btn').textContent = config.intro.button;

    // FIRST LETTER - Simple text (NO writing effect)
    const letterLines = document.querySelectorAll('#letterContent .handwritten');
    config.letter.lines.forEach((line, index) => {
        if (letterLines[index]) {
            letterLines[index].textContent = line; // Instant display
        }
    });
    
    document.querySelector('.continue-btn').textContent = 'continue 💌';
    document.getElementById('questionText').textContent = config.question.text;
    document.getElementById('yesBtn').textContent = config.question.yesBtn;
    document.getElementById('noBtn').textContent = config.question.noBtn;
    document.getElementById('celebrationTitle').textContent = config.celebration.title;
    document.getElementById('finalNote').textContent = config.celebration.finalNote;
    
    // Store HEARTFELT letter texts for later (celebration screen)
    window.heartfeltLines = config.celebration.letter;
}

function setupEventListeners() {
    document.getElementById('startBtn').addEventListener('click', () => {
        document.getElementById('introScreen').classList.add('hidden');
        document.getElementById('letterScreen').classList.remove('hidden');
    });

    document.getElementById('envelope').addEventListener('click', function() {
        screenFlash();
        this.classList.add('hidden');
        document.getElementById('letterContent').classList.remove('hidden');
        // NO writing effect here - first letter appears instantly
        
        if (!window.petalsStarted) {
            createPetals();
            window.petalsStarted = true;
        }
    });

    document.getElementById('continueBtn').addEventListener('click', () => {
        document.getElementById('letterScreen').classList.add('hidden');
        document.getElementById('questionScreen').classList.remove('hidden');
        createFloatingHearts();
    });

    document.getElementById('yesBtn').addEventListener('click', celebrate);
    
    const noBtn = document.getElementById('noBtn');
    noBtn.addEventListener('click', function() {
        noClickCount++;
        
        const dialogues = [
            'eh? ..are you sure? 😳',
            'this is your final choice? 🤨',
            '*sigh* i respect that... NOT! 😤',
            'SAY YES ALREADY! 💢',
            'OKAY FINE I GIVE UP 💕'
        ];
        
        if (noClickCount <= dialogues.length) {
            this.textContent = dialogues[noClickCount - 1];
        }
        
        if (noClickCount === 4) {
            this.classList.add('yes-btn');
            this.style.background = 'var(--accent)';
            this.style.boxShadow = 'var(--glow-blue)';
        }
        
        if (noClickCount >= 5) {
            this.textContent = 'YES! 💕';
            this.removeEventListener('click', arguments.callee);
            this.addEventListener('click', celebrate);
        }
        
        this.style.animation = 'shake 0.5s';
        setTimeout(() => this.style.animation = '', 500);
    });

    document.body.addEventListener('click', () => {
        clickCounter++;
        setTimeout(() => clickCounter--, 2000);
        
        if (clickCounter >= 10) {
            showSecretMessage("⚡ FUTURE YOU TWO SAY HI ⚡");
            clickCounter = 0;
        }
    });

    if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', handleShake);
    }
    
    // TTS Controls
    const playTTSBtn = document.getElementById('playTTSBtn');
    const stopTTSBtn = document.getElementById('stopTTSBtn');
    
    if (playTTSBtn) {
        playTTSBtn.addEventListener('click', playTTS);
    }
    
    if (stopTTSBtn) {
        stopTTSBtn.addEventListener('click', stopTTS);
    }
}

// CELEBRATE FUNCTION - Triggers the heartfelt letter with quill + TTS
async function celebrate() {
    document.getElementById('questionScreen').classList.add('hidden');
    document.getElementById('celebrationScreen').classList.remove('hidden');
    
    document.getElementById('dateDetails').style.display = 'none';
    document.getElementById('memorySilhouettes').classList.remove('hidden');
    
    document.body.style.animation = 'rippleBg 2s ease';
    createRainbowGlow();
    
    // Setup heartfelt letter elements
    const heartfeltLines = document.querySelectorAll('#heartfeltLetter .heartfelt-handwritten');
    const quill = document.getElementById('heartfeltQuill');
    
    // Clear any existing text
    heartfeltLines.forEach(line => line.textContent = '');
    
    // Fade music to background volume
    if (backgroundMusic && config.music.backgroundVolume) {
        await fadeMusic(backgroundMusic, config.music.volume, config.music.backgroundVolume, 2000);
    }
    
    // Show quill
    quill.classList.remove('hidden');
    
    // Write each line slowly with pen
    for (let i = 0; i < window.heartfeltLines.length; i++) {
        if (heartfeltLines[i]) {
            await typeHeartfeltLine(heartfeltLines[i], window.heartfeltLines[i], quill, i);
        }
    }
    
    // Hide quill after writing
    quill.classList.add('hidden');
    
    // Show TTS controls
    document.getElementById('ttsControls').classList.remove('hidden');
    
    // Create heart explosions for effect
    for (let i = 0; i < 50; i++) {
        setTimeout(() => {
            createHeartExplosion();
        }, i * 50);
    }
}

// Write heartfelt letter line by line with pen - FIXED POSITIONING
function typeHeartfeltLine(element, text, quill, lineIndex) {
    return new Promise(resolve => {
        const words = text.split(' ');
        let wordIndex = 0;
        // RESTORED to original speed
        const penSpeed = config.writing?.penSpeed || 150;
        const wordDelay = config.writing?.wordDelay || 300;
        
        function typeWord() {
            if (wordIndex < words.length) {
                // Add word with space
                element.textContent += (wordIndex === 0 ? '' : ' ') + words[wordIndex];
                
                // FIXED: Position quill directly above the last character
                // Create range at the end of the text
                const range = document.createRange();
                const textNode = element.firstChild || element;
                if (textNode) {
                    try {
                        range.setStart(textNode, element.textContent.length - 1);
                        range.setEnd(textNode, element.textContent.length);
                        const rect = range.getBoundingClientRect();
                        
                        if (rect.width > 0) {
                            // Position quill directly above the last character (1-2px gap)
                            quill.style.left = (rect.left - 5) + 'px'; // Slightly left of character
                            quill.style.top = (rect.top - 30) + 'px'; // Directly above
                        } else {
                            // Fallback
                            const elementRect = element.getBoundingClientRect();
                            quill.style.left = (elementRect.left + (element.textContent.length * 12)) + 'px';
                            quill.style.top = (elementRect.top - 25) + 'px';
                        }
                    } catch (e) {
                        // Fallback if range fails
                        const elementRect = element.getBoundingClientRect();
                        quill.style.left = (elementRect.left + (element.textContent.length * 12)) + 'px';
                        quill.style.top = (elementRect.top - 25) + 'px';
                    }
                }
                
                // Play scratch sound
                if (penScratchSound) {
                    penScratchSound.currentTime = 0;
                    penScratchSound.volume = 0.1;
                    penScratchSound.play().catch(() => {});
                }
                
                wordIndex++;
                setTimeout(typeWord, wordDelay);
            } else {
                // Add extra delay between lines
                setTimeout(resolve, 500);
            }
        }
        
        typeWord();
    });
}

// TTS Functions - IMPROVED to handle emojis
function initTTS() {
    if (!window.speechSynthesis) {
        console.log('TTS not supported');
        return;
    }
    
    // Pre-create utterance
    ttsUtterance = new SpeechSynthesisUtterance();
    ttsUtterance.rate = config.writing?.ttsRate || 0.9;
    ttsUtterance.pitch = config.writing?.ttsPitch || 1.1;
    ttsUtterance.lang = 'en-US';
    
    // Try to set voice (optional)
    window.speechSynthesis.onvoiceschanged = () => {
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google UK') || v.name.includes('Female'));
        if (preferredVoice) {
            ttsUtterance.voice = preferredVoice;
        }
    };
}

// Remove emojis from text for TTS
function removeEmojis(text) {
    return text.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F700}-\u{1F77F}]|[\u{1F780}-\u{1F7FF}]|[\u{1F800}-\u{1F8FF}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA00}-\u{1FA6F}]|[\u{1FA70}-\u{1FAFF}]|[\u{2702}-\u{27B0}]|[\u{24C2}-\u{1F251}]/gu, '');
}

function playTTS() {
    if (!window.speechSynthesis || !window.heartfeltLines) return;
    
    // Stop any ongoing TTS
    window.speechSynthesis.cancel();
    
    // Combine all lines and remove emojis
    const fullText = window.heartfeltLines.join('. ') + '. ' + config.celebration.finalNote;
    const cleanText = removeEmojis(fullText);
    
    ttsUtterance.text = cleanText;
    
    // Events
    ttsUtterance.onstart = () => {
        isTTSPlaying = true;
        document.getElementById('playTTSBtn').classList.add('hidden');
        document.getElementById('stopTTSBtn').classList.remove('hidden');
        
        // Ensure music stays at background volume
        if (backgroundMusic) {
            backgroundMusic.volume = config.music.backgroundVolume || 0.1;
        }
    };
    
    ttsUtterance.onend = () => {
        isTTSPlaying = false;
        document.getElementById('playTTSBtn').classList.remove('hidden');
        document.getElementById('stopTTSBtn').classList.add('hidden');
        
        // Restore music volume
        if (backgroundMusic) {
            backgroundMusic.volume = config.music.volume || 0.3;
        }
    };
    
    ttsUtterance.onerror = () => {
        isTTSPlaying = false;
        document.getElementById('playTTSBtn').classList.remove('hidden');
        document.getElementById('stopTTSBtn').classList.add('hidden');
    };
    
    window.speechSynthesis.speak(ttsUtterance);
}

function stopTTS() {
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
    isTTSPlaying = false;
    document.getElementById('playTTSBtn').classList.remove('hidden');
    document.getElementById('stopTTSBtn').classList.add('hidden');
    
    // Restore music volume
    if (backgroundMusic) {
        backgroundMusic.volume = config.music.volume || 0.3;
    }
}

// Music fade function
function fadeMusic(audio, from, to, duration) {
    return new Promise(resolve => {
        if (!audio) return resolve();
        
        const steps = 20;
        const stepTime = duration / steps;
        const stepValue = (to - from) / steps;
        let currentStep = 0;
        
        audio.volume = from;
        
        const interval = setInterval(() => {
            currentStep++;
            if (currentStep <= steps) {
                audio.volume = from + (stepValue * currentStep);
            } else {
                clearInterval(interval);
                resolve();
            }
        }, stepTime);
    });
}

function initPenSound() {
    const scratch = document.getElementById('penScratch');
    if (scratch) {
        penScratchSound = scratch;
    } else {
        penScratchSound = new Audio();
        penScratchSound.src = 'music1/scratch.mp3';
    }
}

function setupMusic() {
    if (!config.music.enabled) return;
    
    backgroundMusic = new Audio(config.music.url);
    backgroundMusic.loop = true;
    backgroundMusic.volume = config.music.volume || 0.3;
    
    document.body.addEventListener('click', function initMusic() {
        backgroundMusic.play().catch(e => console.log('music failed:', e));
        document.body.removeEventListener('click', initMusic);
    }, { once: true });
}

function screenFlash() {
    const flash = document.createElement('div');
    flash.className = 'flash-overlay flash-active';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 300);
}

function createPetals() {
    setInterval(() => {
        const petal = document.createElement('div');
        petal.className = 'petal';
        petal.style.left = Math.random() * 100 + '%';
        petal.style.animationDuration = 3 + Math.random() * 4 + 's';
        petal.style.animationDelay = Math.random() * 2 + 's';
        petal.style.background = `hsl(${340 + Math.random() * 20}, 70%, 70%)`;
        document.body.appendChild(petal);
        setTimeout(() => petal.remove(), 7000);
    }, 300);
}

function initParticleSystem() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const ctx = canvas.getContext('2d');
    let particles = [];
    
    setInterval(() => {
        particles.push({
            x: mouseX || Math.random() * canvas.width,
            y: mouseY || Math.random() * canvas.height,
            size: Math.random() * 3 + 1,
            speedX: (Math.random() - 0.5) * 2,
            speedY: (Math.random() - 0.5) * 2,
            life: 1
        });
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles = particles.filter(p => p.life > 0);
        
        particles.forEach(p => {
            p.x += p.speedX;
            p.y += p.speedY;
            p.life -= 0.01;
            
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 105, 180, ${p.life})`;
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(p.x - 2, p.y - 2, p.size * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${p.life})`;
            ctx.fill();
        });
        
    }, 1000/60);
}

function initSecretCodeDetection() {
    document.addEventListener('keydown', (e) => {
        typedString += e.key.toLowerCase();
        
        if (typedString.includes('bankai')) {
            heartBeamAttack();
            typedString = '';
        }
        
        if (typedString.includes(config.herName.toLowerCase() + 'chan')) {
            activateKawaiiMode();
            typedString = '';
        }
        
        if (typedString.length > 20) {
            typedString = typedString.slice(-20);
        }
    });
}

function heartBeamAttack() {
    for (let i = 0; i < 100; i++) {
        setTimeout(() => {
            createHeartExplosion();
        }, i * 20);
    }
    showSecretMessage(config.anime.secretCodes.bankai);
}

function activateKawaiiMode() {
    document.body.style.filter = 'hue-rotate(90deg) brightness(1.2)';
    showSecretMessage(config.anime.secretCodes.kawaii);
    setTimeout(() => {
        document.body.style.filter = '';
    }, 5000);
}

function showSecretMessage(text) {
    const msg = document.getElementById('secretMessage');
    msg.textContent = text;
    msg.classList.remove('hidden');
    msg.style.animation = 'popIn 0.5s ease';
    setTimeout(() => {
        msg.classList.add('hidden');
    }, 3000);
}

function startSkyColorCycle() {
    setInterval(() => {
        skyHue = (skyHue + 0.1) % 360;
        document.body.style.background = `linear-gradient(135deg, 
            hsl(${skyHue}, 70%, 90%), 
            hsl(${skyHue + 20}, 70%, 85%))`;
    }, 100);
}

function createRainbowGlow() {
    const text = document.querySelectorAll('.celebration-screen h2, .final-note');
    text.forEach(el => {
        el.style.animation = 'rainbowGlow 3s infinite';
    });
}

function handleShake(event) {
    if (event.gamma > 20 || event.beta > 20) {
        heartBeamAttack();
    }
}

function createFloatingElements() {
    const container = document.querySelector('.floating-elements');
    config.floatingEmojis.forEach(emoji => {
        const el = document.createElement('div');
        el.innerHTML = emoji;
        el.style.position = 'absolute';
        el.style.left = Math.random() * 100 + '%';
        el.style.animation = `float ${10 + Math.random() * 20}s linear infinite`;
        el.style.fontSize = (1 + Math.random() * 2) + 'rem';
        el.style.opacity = 0.3 + Math.random() * 0.3;
        container.appendChild(el);
    });
}

function createFloatingHearts() {
    setInterval(() => {
        if (!document.getElementById('questionScreen').classList.contains('hidden')) {
            const heart = document.createElement('div');
            heart.innerHTML = '💕';
            heart.style.position = 'fixed';
            heart.style.left = Math.random() * 100 + '%';
            heart.style.bottom = '0';
            heart.style.fontSize = '1.5rem';
            heart.style.animation = 'floatUp 4s ease-in forwards';
            heart.style.pointerEvents = 'none';
            heart.style.zIndex = '999';
            document.body.appendChild(heart);
            
            setTimeout(() => heart.remove(), 4000);
        }
    }, 500);
}

function createHeartExplosion() {
    for (let i = 0; i < 5; i++) {
        const heart = document.createElement('div');
        heart.innerHTML = ['💖', '💝', '💗', '💓', '💕'][Math.floor(Math.random() * 5)];
        heart.style.position = 'fixed';
        heart.style.left = '50%';
        heart.style.top = '50%';
        heart.style.fontSize = (1 + Math.random() * 2) + 'rem';
        heart.style.animation = `explode ${1 + Math.random()}s ease-out forwards`;
        heart.style.pointerEvents = 'none';
        document.body.appendChild(heart);
        
        setTimeout(() => heart.remove(), 2000);
    }
}

function applyTheme() {
    const root = document.documentElement;
    root.style.setProperty('--primary', config.colors.primary);
    root.style.setProperty('--secondary', config.colors.secondary);
    root.style.setProperty('--accent', config.colors.accent);
    root.style.setProperty('--bg-start', config.colors.backgroundStart);
    root.style.setProperty('--bg-end', config.colors.backgroundEnd);
    root.style.setProperty('--text-dark', config.colors.textDark);
    root.style.setProperty('--text-light', config.colors.textLight);
}