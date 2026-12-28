
const tracks = [
    {
        title: 'Matin productif',
        src: '../../assets/audio/matin-productif.mp3'
    },
    {
        title: 'Concentration maximale',
        src: '../../assets/audio/concentration.mp3'
    },
    {
        title: 'Boucle lofi',
        src: '../../assets/audio/boucle-lofi.mp3'
    },
    {
        title: 'Pause inspirante',
        src: '../../assets/audio/pause-inspirante.mp3'
    },
    {
        title: 'Nuit studieuse',
        src: '../../assets/audio/nuit-studieuse.mp3'
    },
    {
        title: 'Retour au calme',
        src: '../../assets/audio/retour-au-calme.mp3'
    }
];

const audio = document.getElementById('audio');
const playButton = document.getElementById('play');
const previousButton = document.getElementById('previous');
const nextButton = document.getElementById('next');
const shuffleButton = document.getElementById('shuffle');
const repeatButton = document.getElementById('repeat');

const progress = document.getElementById('progress');
const volume = document.getElementById('volume');
const playlist = document.getElementById('playlist');
const trackTitle = document.getElementById('track-title');
const currentTime = document.getElementById('current-time');
const duration = document.getElementById('duration');
const message = document.getElementById('player-message');
const vinyl = document.querySelector('.vinyl');

const storageKey = 'dark-academia-player';

function loadPreferences() {
    try {
        return JSON.parse(
            localStorage.getItem(storageKey)
        ) || {};
    } catch {
        return {};
    }
}

const preferences = loadPreferences();

let currentIndex = Number.isInteger(preferences.track)
    && preferences.track >= 0
    && preferences.track < tracks.length
    ? preferences.track
    : 0;

let shuffle = preferences.shuffle === true;
let repeat = preferences.repeat === true;

audio.volume = typeof preferences.volume === 'number'
    ? Math.max(0, Math.min(1, preferences.volume))
    : 0.5;

volume.value = audio.volume;

function savePreferences() {
    try {
        localStorage.setItem(storageKey, JSON.stringify({
            track: currentIndex,
            volume: audio.volume,
            shuffle,
            repeat
        }));
        window.dispatchEvent(new Event('study-save'));
    } catch {
        console.warn('Stockage local indisponible.');
    }
}

function refreshIcons() {
    window.lucide?.createIcons();
}

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

function renderPlaylist() {
    playlist.replaceChildren();

    tracks.forEach((track, index) => {
        const button = document.createElement('button');

        button.className = 'track';

        if (index === currentIndex) {
            button.classList.add('active');
        }

        const title = document.createElement('span');
        title.textContent = track.title;

        const time = document.createElement('span');
        time.className = 'track-duration';
        time.textContent = track.duration
            ? formatTime(track.duration)
            : '—';

        button.append(title, time);

        button.addEventListener('click', () => {
            loadTrack(index);
            playAudio();
        });

        playlist.appendChild(button);
    });
}

function updatePlayButton() {
    const playing = !audio.paused && !audio.ended;

    playButton.innerHTML = playing
        ? '<i data-lucide="pause"></i>'
        : '<i data-lucide="play"></i>';

    playButton.setAttribute(
        'aria-label',
        playing ? 'Pause' : 'Lecture'
    );

    vinyl.classList.toggle('playing', playing);

    refreshIcons();
}

function updateModes() {
    shuffleButton.classList.toggle('active', shuffle);
    repeatButton.classList.toggle('active', repeat);

    shuffleButton.setAttribute('aria-pressed', shuffle);
    repeatButton.setAttribute('aria-pressed', repeat);

    audio.loop = repeat;
}

function loadTrack(index, persist = true) {
    currentIndex = index;

    audio.src = tracks[index].src;
    trackTitle.textContent = tracks[index].title;

    progress.value = 0;
    currentTime.textContent = '0:00';
    duration.textContent = '0:00';
    message.textContent = '';

    audio.load();

    renderPlaylist();
    if (persist) savePreferences();
}

async function playAudio() {
    try {
        await audio.play();
        message.textContent = '';
    } catch {
        message.textContent =
            'Impossible de lire ce morceau. Vérifie le fichier audio.';
    }
}

function togglePlay() {
    if (audio.paused) {
        playAudio();
    } else {
        audio.pause();
    }
}

function nextTrack() {
    let nextIndex;

    if (shuffle && tracks.length > 1) {
        do {
            nextIndex = Math.floor(
                Math.random() * tracks.length
            );
        } while (nextIndex === currentIndex);
    } else {
        nextIndex = (currentIndex + 1) % tracks.length;
    }

    loadTrack(nextIndex);
    playAudio();
}

function previousTrack() {
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }

    const index =
        (currentIndex - 1 + tracks.length) % tracks.length;

    loadTrack(index);
    playAudio();
}

playButton.addEventListener('click', togglePlay);
nextButton.addEventListener('click', nextTrack);
previousButton.addEventListener('click', previousTrack);

shuffleButton.addEventListener('click', () => {
    shuffle = !shuffle;
    updateModes();
    savePreferences();
});

repeatButton.addEventListener('click', () => {
    repeat = !repeat;
    updateModes();
    savePreferences();
});

audio.addEventListener('play', updatePlayButton);
audio.addEventListener('pause', updatePlayButton);

audio.addEventListener('loadedmetadata', () => {
    tracks[currentIndex].duration = audio.duration;
    duration.textContent = formatTime(audio.duration);

    renderPlaylist();
});

audio.addEventListener('timeupdate', () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
        return;
    }

    progress.value =
        (audio.currentTime / audio.duration) * 100;

    currentTime.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('ended', nextTrack);

audio.addEventListener('error', () => {
    message.textContent = 'Fichier audio indisponible.';
    updatePlayButton();
});

progress.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) {
        audio.currentTime =
            (Number(progress.value) / 100) * audio.duration;
    }
});

volume.addEventListener('input', () => {
    audio.volume = Number(volume.value);
    savePreferences();
});

tracks.forEach(track => {
    const metadata = new Audio();

    metadata.preload = 'metadata';

    metadata.addEventListener('loadedmetadata', () => {
        track.duration = metadata.duration;
        renderPlaylist();
    }, { once: true });

    metadata.src = track.src;
});

loadTrack(currentIndex, false);
updateModes();
updatePlayButton();
refreshIcons();

window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    const saved = loadPreferences();
    shuffle = saved.shuffle === true;
    repeat = saved.repeat === true;
    updateModes();
    if (typeof saved.volume === 'number') {
        audio.volume = Math.max(0, Math.min(1, saved.volume));
        volume.value = audio.volume;
    }
    if (audio.paused && Number.isInteger(saved.track) && tracks[saved.track] && currentIndex !== saved.track) {
        loadTrack(saved.track, false);
    }
});
