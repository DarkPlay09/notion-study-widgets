import { googleCalendar } from './google-calendar.js';
const storageKey = 'dark-academia-schedule';
const settingsKey = 'dark-academia-schedule-settings';
const coursesKey = 'dark-academia-courses';

const days = [
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
    'Dimanche'
];

const colors = [
    '#60432E',
    '#80664D',
    '#494B36',
    '#72533D',
    '#654C31',
    '#51463B',
    '#353229',
    '#626044'
];

const startHour = 8;
const endHour = 20;
const slotDuration = 30;

const defaultCourses = [
    { name: 'Méthodologie universitaire', color: colors[0] },
    { name: 'Histoire des civilisations', color: colors[1] },
    { name: 'Anthropologie culturelle', color: colors[2] },
    { name: 'Japonais 1', color: colors[3] },
    { name: 'Coréen élémentaire 1', color: colors[4] }
];

const defaultEvents = [
    {
        id: 'demo-1',
        name: 'Coréen élémentaire 1',
        day: 0,
        start: '08:00',
        end: '10:00',
        color: colors[4],
        room: ''
    },
    {
        id: 'demo-2',
        name: 'Méthodologie universitaire',
        day: 0,
        start: '10:00',
        end: '12:00',
        color: colors[0],
        room: ''
    },
    {
        id: 'demo-3',
        name: 'Travail personnel',
        day: 0,
        start: '14:00',
        end: '18:00',
        color: colors[5],
        room: ''
    },
    {
        id: 'demo-4',
        name: 'Lecture',
        day: 0,
        start: '18:00',
        end: '20:00',
        color: colors[0],
        room: ''
    },
    {
        id: 'demo-5',
        name: 'Japonais 1',
        day: 1,
        start: '10:00',
        end: '12:00',
        color: colors[3],
        room: ''
    },
    {
        id: 'demo-6',
        name: 'Bibliothèque',
        day: 1,
        start: '14:00',
        end: '16:00',
        color: colors[2],
        room: ''
    },
    {
        id: 'demo-7',
        name: 'Révisions',
        day: 1,
        start: '16:00',
        end: '18:00',
        color: colors[2],
        room: ''
    },
    {
        id: 'demo-8',
        name: 'Histoire des civilisations',
        day: 2,
        start: '08:00',
        end: '10:00',
        color: colors[1],
        room: ''
    },
    {
        id: 'demo-9',
        name: 'Pause',
        day: 2,
        start: '12:00',
        end: '14:00',
        color: colors[6],
        room: ''
    },
    {
        id: 'demo-10',
        name: 'Japonais 1',
        day: 2,
        start: '14:00',
        end: '16:00',
        color: colors[3],
        room: ''
    },
    {
        id: 'demo-11',
        name: 'Groupe d’étude',
        day: 2,
        start: '16:00',
        end: '18:00',
        color: colors[4],
        room: ''
    },
    {
        id: 'demo-12',
        name: 'Anthropologie culturelle',
        day: 3,
        start: '10:00',
        end: '12:00',
        color: colors[2],
        room: ''
    },
    {
        id: 'demo-13',
        name: 'Travail personnel',
        day: 3,
        start: '14:00',
        end: '18:00',
        color: colors[0],
        room: ''
    },
    {
        id: 'demo-14',
        name: 'Sport',
        day: 3,
        start: '18:00',
        end: '20:00',
        color: colors[2],
        room: ''
    },
    {
        id: 'demo-15',
        name: 'Histoire des civilisations',
        day: 4,
        start: '08:00',
        end: '10:00',
        color: colors[1],
        room: ''
    },
    {
        id: 'demo-16',
        name: 'Synthèse',
        day: 4,
        start: '12:00',
        end: '14:00',
        color: colors[2],
        room: ''
    },
    {
        id: 'demo-17',
        name: 'Ressources',
        day: 4,
        start: '14:00',
        end: '16:00',
        color: colors[5],
        room: ''
    }
];

const grid = document.getElementById('schedule-grid');
const form = document.getElementById('event-form');
const formTitle = document.getElementById('form-title');

const courseInput = document.getElementById('event-course');
const nameInput = document.getElementById('event-name');
const dayInput = document.getElementById('event-day');
const startInput = document.getElementById('event-start');
const endInput = document.getElementById('event-end');
const roomInput = document.getElementById('event-room');

const colorPicker = document.getElementById('color-picker');
const formError = document.getElementById('form-error');

const addButton = document.getElementById('add-event');
const deleteButton = document.getElementById('delete-event');
const cancelButton = document.getElementById('cancel-form');
const weekendButton = document.getElementById('toggle-weekend');

const weeklyHours = document.getElementById('weekly-hours');
const weeklyEvents = document.getElementById('weekly-events');
const storageMessage = document.getElementById('storage-message');

let editingId = null;
let selectedColor = colors[0];

function readStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function loadEvents() {
    const saved = readStorage(storageKey, null);

    return Array.isArray(saved)
        ? saved
        : structuredClone(defaultEvents);
}

let events = loadEvents();

let showWeekend =
    readStorage(settingsKey, {})?.showWeekend === true;

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        storageMessage.textContent = '';
    } catch {
        storageMessage.textContent =
            'Le stockage local est indisponible.';
    }
}

function saveEvents() {
    saveStorage(storageKey, events);
}

function refreshIcons() {
    window.lucide?.createIcons();
}

function toMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
}

function toTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return String(hours).padStart(2, '0') +
        ':' +
        String(remaining).padStart(2, '0');
}

function getSlot(time) {
    return (toMinutes(time) - startHour * 60)
        / slotDuration;
}

function isValidColor(color) {
    return typeof color === 'string'
        && /^#[0-9a-f]{6}$/i.test(color);
}

function loadCourses() {
    const saved = readStorage(coursesKey, null);

    return Array.isArray(saved)
        ? saved
        : defaultCourses;
}

function refreshCourses() {
    const previousValue = courseInput.value;

    courseInput.replaceChildren();

    const customOption = document.createElement('option');
    customOption.value = '';
    customOption.textContent = 'Activité personnalisée';

    courseInput.appendChild(customOption);

    loadCourses().forEach(course => {
        if (!course?.name) return;

        const option = document.createElement('option');

        option.value = course.name;
        option.textContent = course.name;

        courseInput.appendChild(option);
    });

    courseInput.value = previousValue;

    if (courseInput.selectedIndex === -1) {
        courseInput.value = '';
    }
}

function createDayHeader(day) {
    const header = document.createElement('div');

    header.className = 'day-header';
    header.textContent = days[day];

    header.style.gridColumn = day + 2;
    header.style.gridRow = 1;

    const today = (new Date().getDay() + 6) % 7;

    header.classList.toggle('today', day === today);

    return header;
}

function createTimeLabel(slot) {
    const label = document.createElement('div');

    label.className = 'time-label';

    label.textContent = toTime(
        startHour * 60 + slot * slotDuration
    );

    label.style.gridColumn = 1;
    label.style.gridRow = `${slot + 2} / span 2`;

    return label;
}

function createCell(day, slot) {
    const cell = document.createElement('button');

    cell.type = 'button';
    cell.className = 'schedule-cell';

    cell.style.gridColumn = day + 2;
    cell.style.gridRow = slot + 2;

    cell.classList.toggle('hour-line', slot % 2 === 1);

    const start = toTime(
        startHour * 60 + slot * slotDuration
    );

    const end = toTime(
        Math.min(
            startHour * 60 + slot * slotDuration + 60,
            endHour * 60
        )
    );

    cell.setAttribute(
        'aria-label',
        `Ajouter une activité ${days[day]} à ${start}`
    );

    cell.addEventListener('click', () => {
        openForm(null, day, start, end);
    });

    return cell;
}

function createEvent(event) {
    const block = document.createElement('button');

    block.type = 'button';
    block.className = 'schedule-event';

    const startSlot = getSlot(event.start);
    const endSlot = getSlot(event.end);
    const duration = endSlot - startSlot;

    block.style.gridColumn = event.day + 2;
    block.style.gridRow =
        `${startSlot + 2} / ${endSlot + 2}`;

    block.style.setProperty(
        '--event-color',
        isValidColor(event.color)
            ? event.color
            : colors[0]
    );

    block.classList.toggle('short-event', duration === 1);

    const title = document.createElement('span');

    title.className = 'event-title';
    title.textContent = event.name;

    const time = document.createElement('span');

    time.className = 'event-time';
    time.textContent = `${event.start} – ${event.end}`;

    block.append(title, time);

    if (event.room) {
        const room = document.createElement('span');

        room.className = 'event-room';
        room.textContent = event.room;

        block.appendChild(room);
    }

    block.title = [
        event.name,
        `${event.start} – ${event.end}`,
        event.room
    ].filter(Boolean).join('\n');

    block.addEventListener('click', () => {
        openForm(event.id);
    });

    return block;
}

function updateStatistics() {
    const visibleEvents = events.filter(
        event => showWeekend || event.day < 5
    );

    const totalMinutes = visibleEvents.reduce(
        (total, event) => total +
            toMinutes(event.end) -
            toMinutes(event.start),
        0
    );

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    weeklyHours.textContent =
        `${hours} h${minutes ? ` ${minutes} min` : ''} planifiées`;

    weeklyEvents.textContent =
        `${visibleEvents.length} activité(s)`;
}

function renderSchedule() {
    grid.replaceChildren();

    const dayCount = showWeekend ? 7 : 5;

    const slotCount =
        (endHour - startHour) * 60 / slotDuration;

    grid.style.setProperty('--day-count', dayCount);
    grid.classList.toggle('with-weekend', showWeekend);

    const corner = document.createElement('div');

    corner.className = 'corner-cell';
    corner.style.gridColumn = 1;
    corner.style.gridRow = 1;

    grid.appendChild(corner);

    for (let day = 0; day < dayCount; day++) {
        grid.appendChild(createDayHeader(day));
    }

    for (let slot = 0; slot < slotCount; slot++) {
        if (slot % 2 === 0) {
            grid.appendChild(createTimeLabel(slot));
        }

        for (let day = 0; day < dayCount; day++) {
            grid.appendChild(createCell(day, slot));
        }
    }

    events
        .filter(event => event.day < dayCount)
        .forEach(event => {
            grid.appendChild(createEvent(event));
        });

    weekendButton.classList.toggle('active', showWeekend);

    weekendButton.setAttribute(
        'aria-pressed',
        String(showWeekend)
    );

    updateStatistics();
    refreshIcons();
}

function renderColorPicker() {
    colorPicker.replaceChildren();

    const availableColors = [...new Set([
        ...colors,
        ...loadCourses()
            .map(course => course.color)
            .filter(isValidColor),
        selectedColor
    ])];

    availableColors.forEach(color => {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'color-option';
        button.style.background = color;

        button.setAttribute('aria-label', `Couleur ${color}`);

        button.setAttribute(
            'aria-pressed',
            String(color === selectedColor)
        );

        if (color === selectedColor) {
            button.classList.add('selected');
            button.innerHTML = '<i data-lucide="check"></i>';
        }

        button.addEventListener('click', () => {
            selectedColor = color;
            renderColorPicker();
        });

        colorPicker.appendChild(button);
    });

    refreshIcons();
}

function openForm(
    id = null,
    day = 0,
    start = '08:00',
    end = '10:00'
) {
    editingId = id;

    const event = events.find(item => item.id === id);

    refreshCourses();

    formTitle.textContent = event
        ? 'Modifier l’activité'
        : 'Ajouter une activité';

    const matchingCourse = loadCourses().find(
        course => course.name === event?.name
    );

    courseInput.value = matchingCourse?.name || '';
    nameInput.value = event?.name || '';
    dayInput.value = event?.day ?? day;
    startInput.value = event?.start || start;
    endInput.value = event?.end || end;
    roomInput.value = event?.room || '';

    selectedColor = event?.color || colors[0];

    deleteButton.hidden = !event;
    formError.textContent = '';

    renderColorPicker();

    form.hidden = false;
    nameInput.focus();
}

function closeForm() {
    editingId = null;
    form.hidden = true;
    formError.textContent = '';
    form.reset();
}

function hasConflict(candidate) {
    return events.some(event => {
        if (event.id === editingId) return false;
        if (event.day !== candidate.day) return false;

        return toMinutes(candidate.start) < toMinutes(event.end)
            && toMinutes(candidate.end) > toMinutes(event.start);
    });
}

courseInput.addEventListener('change', () => {
    const course = loadCourses().find(
        item => item.name === courseInput.value
    );

    if (!course) return;

    nameInput.value = course.name;
    roomInput.value = course.room || '';

    selectedColor = isValidColor(course.color)
        ? course.color
        : colors[0];

    renderColorPicker();
});

form.addEventListener('submit', event => {
    event.preventDefault();

    formError.textContent = '';

    const name = nameInput.value.trim();
    const start = startInput.value;
    const end = endInput.value;

    if (!name || !start || !end) return;

    const startMinutes = toMinutes(start);
    const endMinutes = toMinutes(end);

    if (endMinutes <= startMinutes) {
        formError.textContent =
            'L’heure de fin doit être après l’heure de début.';
        return;
    }

    if (
        startMinutes < startHour * 60 ||
        endMinutes > endHour * 60
    ) {
        formError.textContent =
            'L’activité doit être comprise entre 08:00 et 20:00.';
        return;
    }

    if (
        startMinutes % slotDuration !== 0 ||
        endMinutes % slotDuration !== 0
    ) {
        formError.textContent =
            'Les horaires doivent respecter des créneaux de 30 minutes.';
        return;
    }

    const candidate = {
        id: editingId || crypto.randomUUID(),
        name,
        day: Number(dayInput.value),
        start,
        end,
        room: roomInput.value.trim(),
        color: selectedColor
    };

    if (hasConflict(candidate)) {
        formError.textContent =
            'Une autre activité occupe déjà ce créneau.';
        return;
    }

    const index = events.findIndex(
        item => item.id === editingId
    );

    if (index === -1) {
        events.push(candidate);
    } else {
        events[index] = candidate;
    }

    if (candidate.day >= 5) {
        showWeekend = true;

        saveStorage(settingsKey, { showWeekend });
    }

    saveEvents();
    renderSchedule();
    closeForm();
});

deleteButton.addEventListener('click', () => {
    if (!editingId) return;

    if (!confirm('Supprimer définitivement cette activité ?')) {
        return;
    }

    events = events.filter(
        event => event.id !== editingId
    );

    saveEvents();
    renderSchedule();
    closeForm();
});

weekendButton.addEventListener('click', () => {
    showWeekend = !showWeekend;

    saveStorage(settingsKey, { showWeekend });
    renderSchedule();
});

addButton.addEventListener('click', () => {
    openForm();
});

cancelButton.addEventListener('click', closeForm);

window.addEventListener('storage', event => {
    if (event.key === coursesKey) {
        refreshCourses();
        renderColorPicker();
    }

    if (event.key === storageKey) {
        events = loadEvents();
        renderSchedule();
    }

    if (event.key === settingsKey) {
        showWeekend =
            readStorage(settingsKey, {})?.showWeekend === true;

        renderSchedule();
    }
});

window.addEventListener('focus', refreshCourses);

refreshCourses();
renderSchedule();


const googleConnectButton =
    document.getElementById('google-connect');

const googleDisconnectButton =
    document.getElementById('google-disconnect');

const googleSyncButton =
    document.getElementById('google-sync');

const googleStatus =
    document.getElementById('google-status');

const googleError =
    document.getElementById('google-error');

let googleEvents = [];

function getCurrentWeek() {
    const start = new Date();

    start.setHours(0, 0, 0, 0);

    const day = (start.getDay() + 6) % 7;

    start.setDate(start.getDate() - day);

    const end = new Date(start);

    end.setDate(end.getDate() + 7);

    return { start, end };
}

function updateGoogleConnection() {
    const connected = googleCalendar.isConnected();

    googleConnectButton.hidden = connected;
    googleDisconnectButton.hidden = !connected;
    googleSyncButton.hidden = !connected;

    googleStatus.textContent = connected
        ? 'Connecté à Google Agenda'
        : 'Non connecté';

    googleStatus.classList.toggle(
        'connected',
        connected
    );
}

async function synchronizeGoogleEvents() {
    googleError.textContent = '';
    googleSyncButton.disabled = true;

    try {
        googleStatus.textContent = 'Synchronisation...';

        const { start, end } = getCurrentWeek();

        googleEvents = await googleCalendar.getEvents(
            start,
            end
        );

        googleStatus.textContent =
            `${googleEvents.length} événement(s) cette semaine`;

        console.table(
            googleEvents.map(event => ({
                id: event.id,
                title: event.summary,
                start: event.start?.dateTime ||
                    event.start?.date,
                end: event.end?.dateTime ||
                    event.end?.date
            }))
        );

    } catch (error) {
        googleError.textContent = error.message;

        updateGoogleConnection();

    } finally {
        googleSyncButton.disabled = false;
    }
}

googleConnectButton.addEventListener(
    'click',
    async () => {
        googleError.textContent = '';
        googleConnectButton.disabled = true;

        try {
            await googleCalendar.connect();

            updateGoogleConnection();

            await synchronizeGoogleEvents();

        } catch (error) {
            googleError.textContent = error.message;

            updateGoogleConnection();

        } finally {
            googleConnectButton.disabled = false;
        }
    }
);

googleDisconnectButton.addEventListener(
    'click',
    () => {
        googleCalendar.disconnect();

        googleEvents = [];

        googleError.textContent = '';

        updateGoogleConnection();
    }
);

googleSyncButton.addEventListener(
    'click',
    synchronizeGoogleEvents
);

setInterval(() => {
    if (!googleCalendar.isConnected()) {
        updateGoogleConnection();
    }
}, 15000);

updateGoogleConnection();
