import { googleCalendar } from './google-calendar.js';

import {
    dateKey,
    addDays,
    getMonday,
    zonedMidnight,
    formatWeek,
    formatEventTime,
    renderGoogleSchedule
} from './google-view.js';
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
        window.dispatchEvent(new Event('study-save'));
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
    if (googleCalendar.isConnected()) {
        renderConnectedSchedule();
        return;
    }

    grid.className = 'schedule-grid';
    grid.style.removeProperty('--timeline-height');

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


const $ = id => document.getElementById(id);
let monday = getMonday(), googleEvents = [], generation = 0, busy = false, writing = false, editingGoogle = null;
const gf = $('google-form');
function connectionUI() {
    const connected = googleCalendar.isConnected();
    for (const id of ['google-sync','google-disconnect','week-navigation','google-tools']) $(id).hidden = !connected;
    $('google-connect').hidden = connected;
    $('device-info').textContent = connected && !googleCalendar.persistent
        ? 'Stockage bloqué dans cette intégration. Connexion limitée à cette ouverture.' : '';
    addButton.hidden = connected;
    $('google-status').textContent = connected ? 'Connecté' : 'Non connecté';
    if (!connected) { gf.hidden = true; $('google-event-details').hidden = true; }
}
function renderConnectedSchedule() {
    $('week-label').textContent = formatWeek(monday);
    const stats = renderGoogleSchedule({grid, events:googleEvents, monday, showWeekend, onEventClick:openGoogleForm, onSlotClick:(day,time)=>openGoogleForm(null,day,time)});
    weeklyHours.textContent = `${Math.floor(stats.minutes/60)} h ${String(stats.minutes%60).padStart(2,'0')} planifiées`;
    weeklyEvents.textContent = `${stats.count} événement(s)`;
    weekendButton.setAttribute('aria-pressed', String(showWeekend));
    weekendButton.classList.toggle('active',showWeekend);
    refreshIcons();
}
const calendarPreference = 'study.preferredCalendar.v1';
let palette = null;
const standardOptions = Array.from($('g-color').options, option => [option.text, option.value]);
let editingLabels = false;
function editColor(event) {
    const input = $('g-color');
    editingLabels = Boolean(palette?.length);
    const entries = editingLabels
        ? [['Par défaut',''], ...palette.map(item=>[item.name || item.backgroundColor,item.id])]
        : standardOptions;
    input.replaceChildren(...entries.map(([name,id])=>new Option(name,id)));
    const current = (editingLabels ? event?.eventLabelId : event?.colorId) || '';
    if (current && !entries.some(([,id])=>id===current)) {
        input.add(new Option('Couleur actuelle',current));
    }
    input.value = current;
    input.dataset.initial = current;
}
function selectedColorChange() {
    const input = $('g-color');
    if (input.dataset.initial === input.value) return {};
    return { [editingLabels ? 'eventLabelId' : 'colorId']: input.value || null };
}
async function syncGoogle() {
    if (!googleCalendar.isConnected()) return;
    const ticket = ++generation;
    busy = true;
    $('google-error').textContent = '';
    try {
        const selected = $('g-calendar').selectedOptions[0];
        let labels = await googleCalendar.getLabels().catch(()=>null);
        if (ticket !== generation || !googleCalendar.isConnected()) return;
        const from = zonedMidnight(monday), to = zonedMidnight(addDays(monday,7));
        let result;
        try {
            result = await googleCalendar.getEvents(from,to,Boolean(labels?.length));
        } catch (error) {
            if (ticket !== generation || !labels?.length || error.status !== 400) throw error;
            labels = null;
            result = await googleCalendar.getEvents(from,to);
        }
        if(ticket !== generation || !googleCalendar.isConnected()) return;
        palette = labels;
        const colors = new Map((labels || []).map(label=>[label.id,label.backgroundColor]));
        const personal = selected?.text.trim().toLowerCase() === 'agenda personnel';
        googleEvents = result.filter(e=>e.status !== 'cancelled').map(event=>({
            ...event,
            labelColor: colors.get(event.eventLabelId),
            calendarColor: selected?.dataset.color,
            previewPalette: personal && !labels?.length
        }));
        $('palette-note').textContent = labels === null
            ? 'Palette de secours · Réassocie le widget pour lire les libellés Google.'
            : personal && !labels.length ? 'Palette approximative · Aucun libellé reçu.' : '';
        renderConnectedSchedule();
        $('google-status').textContent = 'Synchronisé à '+new Date().toLocaleTimeString('fr-BE');
    } catch(e) { if(ticket===generation) { $('google-error').textContent=e.message; if(!googleCalendar.isConnected()) resetGoogle(); } }
    finally { if(ticket===generation) busy=false; }
}
function resetGoogle(){
    $('palette-note').textContent='';
    palette=null;
    $('g-calendar').replaceChildren();
    gf.reset();
    editingGoogle = null;
    generation++; busy=false; googleEvents=[]; connectionUI(); renderSchedule(); }
$('google-connect').onclick = () => {
    $('pairing').hidden = false;
    $('pair-code').focus();
};
$('pair-cancel').onclick = () => {
    $('pairing').reset();
    $('pairing').hidden = true;
};
async function restoreGoogle() {
    closeForm();
    connectionUI();
    renderConnectedSchedule();
    await loadCalendars();
    if (!googleCalendar.isConnected()) {
        resetGoogle();
        $('google-error').textContent = 'Session expirée. Clique sur Connecter.';
        return;
    }
    await syncGoogle();
}
$('pairing').onsubmit = async e => {
    e.preventDefault();
    const button = $('pairing').querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    try {
        await googleCalendar.connect($('pair-code').value.trim());
        $('pair-cancel').click();
        await restoreGoogle();
    } catch (error) {
        $('google-error').textContent = error.message;
    } finally { button.disabled = false; }
};
$('google-disconnect').onclick = async () => {
    if (writing) return;
    writing = true;
    try { await googleCalendar.disconnect(); }
    catch { $('google-error').textContent = 'Déconnexion locale. Révocation serveur à vérifier.'; }
    finally { writing = false; resetGoogle(); }
};
$('google-sync').onclick=()=>{if(!writing)syncGoogle();};
function changeWeek(key){ if(writing)return; monday=key; googleEvents=[]; gf.hidden=true; renderConnectedSchedule(); syncGoogle(); }
$('previous-week').onclick=()=>changeWeek(addDays(monday,-7));
$('next-week').onclick=()=>changeWeek(addDays(monday,7));
$('current-week').onclick=()=>changeWeek(getMonday());
function localDateTime(value){
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).map(p=>[p.type,p.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
function openGoogleForm(event=null, day=monday, time='09:00'){
    if(writing||!calendarWritable)return;
    editingGoogle=event; $('g-repeat').value=''; $('g-repeat').disabled=!!event;
    $('g-all').checked=!!event?.start?.date;
    $('g-start').type=$('g-end').type=$('g-all').checked?'date':'datetime-local';
    $('g-title').value=event?.summary||''; editColor(event);
    $('g-start').value=event?.start?.date || (event?.start?.dateTime?localDateTime(event.start.dateTime):day+'T'+time);
    $('g-end').value=event?.end?.date || (event?.end?.dateTime?localDateTime(event.end.dateTime):day+'T'+time);
    if(!event){ const d=new Date(day+'T'+time+'Z'); d.setUTCMinutes(d.getUTCMinutes()+60); $('g-end').value=d.toISOString().slice(0,16); }
    $('g-location').value=event?.location||''; $('g-description').value=event?.description||'';
    $('g-delete').hidden=!event; $('g-error').textContent=''; gf.hidden=false; $('g-title').focus();
}
$('google-add').onclick=()=>openGoogleForm();
$('g-cancel').onclick=()=>{if(!writing)gf.hidden=true;};
$('g-all').onchange=()=>{for(const id of ['g-start','g-end']){const el=$(id),v=el.value;el.type=$('g-all').checked?'date':'datetime-local';el.value=$('g-all').checked?v.slice(0,10):v+'T09:00';}};
let calendarWritable=true;
function applyCalendar() {
    const option = $('g-calendar').selectedOptions[0];
    googleCalendar.calendarId = option.value;
    calendarWritable = ['writer','owner','writerWithoutPrivateAccess'].includes(option.dataset.role);
    $('google-add').disabled = $('g-migrate').disabled = !calendarWritable;
    palette = null;
    $('palette-note').textContent = '';
    gf.hidden = true;
    googleEvents = [];
    renderConnectedSchedule();
}
async function loadCalendars() {
    const select = $('g-calendar');
    select.replaceChildren(new Option('Principal','primary'));
    try {
        const calendars = await googleCalendar.listCalendars();
        if (!googleCalendar.isConnected()) return;
        for (const c of calendars) {
            const option = c.primary ? select.options[0] : new Option(c.summaryOverride || c.summary,c.id);
            option.dataset.role = c.accessRole;
            option.dataset.color = c.backgroundColor || '';
            if (!c.primary) select.add(option);
        }
        const options = Array.from(select.options);
        const saved = readStorage(calendarPreference,null);
        const target = options.find(o=>o.value===saved) ||
            options.find(o=>o.text.trim().toLowerCase()==='agenda personnel');
        if (target) select.value=target.value;
    } catch (error) {
        $('google-error').textContent=error.message;
    }
    if (googleCalendar.isConnected()) applyCalendar();
}
$('g-calendar').onchange=()=>{
    if (writing) { $('g-calendar').value=googleCalendar.calendarId; return; }
    applyCalendar();
    saveStorage(calendarPreference,googleCalendar.calendarId);
    syncGoogle();
};
function eventPayload(){
    const a=$('g-start').value,b=$('g-end').value,all=$('g-all').checked;
    if(!a||!b||b<=a||!$('g-title').value.trim())throw Error('Vérifie le titre et les dates.');
    const boundary=v=>all?{date:v}:{dateTime:v+':00',timeZone:'Europe/Brussels'};
    return {...(!editingGoogle && $('g-repeat').value ? {recurrence:['RRULE:FREQ='+$('g-repeat').value]} : {}),...selectedColorChange(),summary:$('g-title').value.trim(),start:boundary(a),end:boundary(b),location:$('g-location').value,description:$('g-description').value};
}
async function writeGoogle(action){
    if(writing||!calendarWritable)return; writing=true; $('g-error').textContent='';
    const controls=[...gf.querySelectorAll('button')]; controls.forEach(b=>b.disabled=true);
    try { await action(); gf.hidden=true; await syncGoogle(); } catch(e){$('g-error').textContent=e.message;} finally{writing=false;controls.forEach(b=>b.disabled=false);}
}
gf.onsubmit=e=>{e.preventDefault();writeGoogle(()=>{const payload=eventPayload();return editingGoogle?googleCalendar.updateEvent(editingGoogle.id,payload,editingGoogle.etag):googleCalendar.createEvent(payload);});};
$('g-delete').onclick=()=>{if(editingGoogle&&confirm(editingGoogle.recurringEventId?'Supprimer uniquement cette occurrence ?':'Supprimer cet événement Google ?'))writeGoogle(()=>googleCalendar.deleteEvent(editingGoogle.id,editingGoogle.etag));};
setInterval(()=>{if(!googleCalendar.isConnected()){if(!$('google-tools').hidden)resetGoogle();}else if(!document.hidden&&!busy&&!writing)syncGoogle();},60000);
refreshCourses(); connectionUI(); renderSchedule();
if (googleCalendar.isConnected()) restoreGoogle();

$('g-migrate').onclick=async()=>{
    if(writing||!calendarWritable||!googleCalendar.isConnected())return;
    let saved;try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{return;}
    if(!Array.isArray(saved)||!saved.length){alert('Aucun planning local enregistré.');return;}
    if(!confirm(`Importer ${saved.length} activités à partir de la semaine affichée, avec répétition hebdomadaire ?`))return;
    writing=true; const calendar=googleCalendar.calendarId; let count=0;
    try{for(const e of saved){
        const day=addDays(monday,Number(e.day));
        const bytes=new TextEncoder().encode('dark-academia:'+e.id+':'+monday);
        const hash=await crypto.subtle.digest('SHA-256',bytes);
        const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
        try{await googleCalendar.createEvent({id,summary:e.name,location:e.room||'',start:{dateTime:day+'T'+e.start+':00',timeZone:'Europe/Brussels'},end:{dateTime:day+'T'+e.end+':00',timeZone:'Europe/Brussels'},recurrence:['RRULE:FREQ=WEEKLY']});count++;}catch(err){if(err.status!==409)throw err;}
    }alert(`${count} activités importées. Le planning local est conservé.`);}catch(e){$('google-error').textContent=`Import partiel (${count}) : ${e.message}`;}finally{writing=false;const message=$('google-error').textContent;await syncGoogle();if(message)$('google-error').textContent=message;}
};

window.addEventListener('focus',()=>{if(googleCalendar.isConnected()&&!busy&&!writing)syncGoogle();});
