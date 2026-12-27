
import { GOOGLE_CONFIG } from './config.js';

const timeZone = GOOGLE_CONFIG.timeZone;

const hourHeight = 56;
const standard = ['','#7986cb','#33b679','#8e24aa','#e67c73','#f6bf26',
    '#f4511e','#039be5','#616161','#3f51b5','#0b8043','#d50000'];

const samples = [
    [/colruyt|haccourt/i,'#8c4045'],
    [/réveil|sommeil/i,'#ebc5b4'],
    [/transport/i,'#c2948d'],
    [/repas|déjeuner|dîner|souper/i,'#d99b74'],
    [/cours/i,'#cc7a5d'],
    [/projet intégré|révisions|bibliothèque/i,'#bb6353'],
    [/temps libre|temps avec/i,'#d3a3a1'],
    [/sorties|loisirs/i,'#b56a7a']
];

export function eventAccent(event) {
    const valid = color => /^#[0-9a-f]{6}$/i.test(color || '') ? color : null;
    const inferred = event.previewPalette && samples.find(([test]) => test.test(event.summary || ''));
    return valid(event.labelColor) || valid(standard[event.colorId]) ||
        (inferred && inferred[1]) || valid(event.calendarColor) || '#c08c64';
}

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
});

const timeFormatter = new Intl.DateTimeFormat('fr-BE', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
});

const fullDateFormatter = new Intl.DateTimeFormat('fr-BE', {
    timeZone,
    dateStyle: 'long',
    timeStyle: 'short'
});

function getParts(formatter, date) {
    return Object.fromEntries(
        formatter
            .formatToParts(date)
            .map(part => [part.type, part.value])
    );
}

export function dateKey(date) {
    const parts = getParts(dateFormatter, date);

    return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addDays(key, amount) {
    const date = new Date(`${key}T12:00:00Z`);

    date.setUTCDate(date.getUTCDate() + amount);

    return date.toISOString().slice(0, 10);
}

export function getMonday(key = dateKey(new Date())) {
    const date = new Date(`${key}T12:00:00Z`);

    const day = (date.getUTCDay() + 6) % 7;

    return addDays(key, -day);
}

export function zonedMidnight(key) {
    const target = Date.parse(`${key}T00:00:00Z`);

    let timestamp = target;

    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    });

    for (let i = 0; i < 4; i++) {
        const parts = getParts(
            formatter,
            new Date(timestamp)
        );

        const actual = Date.UTC(
            Number(parts.year),
            Number(parts.month) - 1,
            Number(parts.day),
            Number(parts.hour),
            Number(parts.minute),
            Number(parts.second)
        );

        const difference = target - actual;

        timestamp += difference;

        if (difference === 0) break;
    }

    return new Date(timestamp);
}

function formatDay(key, options) {
    return new Intl.DateTimeFormat('fr-BE', {
        ...options,
        timeZone: 'UTC'
    }).format(new Date(`${key}T12:00:00Z`));
}

export function formatWeek(monday) {
    const sunday = addDays(monday, 6);

    return `${formatDay(monday, {
        day: 'numeric',
        month: 'short'
    })} – ${formatDay(sunday, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    })}`;
}

function getMinutes(date) {
    const parts = getParts(timeFormatter, date);

    return Number(parts.hour) * 60 +
        Number(parts.minute);
}

function formatMinutes(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return `${String(hours).padStart(2, '0')}:` +
        String(rest).padStart(2, '0');
}

function createElement(tag, className, text = '') {
    const element = document.createElement(tag);

    element.className = className;

    if (text) {
        element.textContent = text;
    }

    return element;
}

function isAllDay(event) {
    return Boolean(event.start?.date);
}

function occursOnDay(event, key) {
    const start = event.start?.date;
    const end = event.end?.date;

    return start && end &&
        start <= key &&
        key < end;
}

function getTimedSegment(event, key) {
    if (!event.start?.dateTime ||
        !event.end?.dateTime) {
        return null;
    }

    const start = new Date(event.start.dateTime);
    const end = new Date(event.end.dateTime);

    const dayStart = zonedMidnight(key);
    const dayEnd = zonedMidnight(addDays(key, 1));

    if (
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        start >= dayEnd ||
        end <= dayStart ||
        end <= start
    ) {
        return null;
    }

    const startMinutes = start <= dayStart
        ? 0
        : getMinutes(start);

    const endMinutes = end >= dayEnd
        ? 1440
        : getMinutes(end);

    if (endMinutes <= startMinutes) {
        return null;
    }

    return {
        event,
        start: startMinutes,
        end: endMinutes,
        column: 0,
        columns: 1
    };
}

function arrangeOverlaps(segments) {
    const sorted = segments.slice().sort(
        (a, b) => a.start - b.start ||
            b.end - a.end
    );

    let group = [];
    let groupEnd = -1;

    function finalizeGroup() {
        const lanes = [];

        group.forEach(segment => {
            let lane = lanes.findIndex(
                end => end <= segment.start
            );

            if (lane === -1) {
                lane = lanes.length;
            }

            lanes[lane] = segment.end;
            segment.column = lane;
        });

        group.forEach(segment => {
            segment.columns = lanes.length;
        });

        group = [];
    }

    sorted.forEach(segment => {
        if (group.length && segment.start >= groupEnd) {
            finalizeGroup();
            groupEnd = -1;
        }

        group.push(segment);

        groupEnd = Math.max(
            groupEnd,
            segment.end
        );
    });

    if (group.length) {
        finalizeGroup();
    }

    return sorted;
}

function createDayHeader(key) {
    const header = createElement(
        'div',
        'google-day-header'
    );

    header.classList.toggle(
        'today',
        key === dateKey(new Date())
    );

    header.append(
        createElement(
            'span',
            'google-day-name',
            formatDay(key, { weekday: 'short' })
        ),
        createElement(
            'span',
            'google-day-number',
            formatDay(key, { day: 'numeric' })
        )
    );

    return header;
}

function createAllDayEvent(event, onEventClick) {
    const button = createElement(
        'button',
        'all-day-event',
        event.summary || 'Sans titre'
    );

    button.type = 'button';

    button.style.setProperty(
        '--event-color',
        eventAccent(event)
    );

    button.title = event.summary || 'Sans titre';

    button.addEventListener('click', () => {
        onEventClick(event);
    });

    return button;
}

function createTimedEvent(
    segment,
    startHour,
    onEventClick
) {
    const { event, start, end, column, columns } =
        segment;

    const button = createElement(
        'button',
        'google-event'
    );

    button.type = 'button';

    const top =
        (start - startHour * 60) / 60 * hourHeight;

    const height =
        (end - start) / 60 * hourHeight;

    button.style.top = `${top + 1}px`;

    button.style.height =
        `${Math.max(1, height - 2)}px`;

    button.style.left =
        `calc(${column / columns * 100}% + 2px)`;

    button.style.width =
        `calc(${100 / columns}% - 4px)`;

    button.style.setProperty(
        '--event-color',
        eventAccent(event)
    );

    const title = event.summary || 'Sans titre';

    const time = `${formatMinutes(start)} – ` +
        formatMinutes(end);

    const compact = height < 42;
    button.classList.toggle('compact', compact);
    button.classList.toggle('tiny', height < 19);
    button.append(createElement('span','google-event-title',title),
        createElement('span','google-event-time',time));
    if (height >= 64 && event.location) {
        button.append(createElement('span','google-event-location',event.location));
    }
    button.setAttribute('aria-label',[title,time,event.location].filter(Boolean).join(', '));

    button.title = [
        title,
        time,
        event.location
    ].filter(Boolean).join('\n');

    button.addEventListener('click', () => {
        onEventClick(event);
    });

    return button;
}

export function renderGoogleSchedule({
    grid,
    events,
    monday,
    showWeekend,
    onEventClick, onSlotClick
}) {
    grid.replaceChildren();

    grid.className = 'google-schedule-grid';
    grid.style.setProperty('--hour',hourHeight+'px');

    const dayCount = showWeekend ? 7 : 5;

    grid.classList.toggle(
        'with-weekend',
        showWeekend
    );

    grid.style.setProperty(
        '--day-count',
        dayCount
    );

    const days = Array.from(
        { length: dayCount },
        (_, index) => addDays(monday, index)
    );

    const timedEvents = events.filter(
        event => !isAllDay(event)
    );

    const allDayEvents = events.filter(isAllDay);

    const segmentsByDay = days.map(key =>
        timedEvents
            .map(event => getTimedSegment(event, key))
            .filter(Boolean)
    );

    const segments = segmentsByDay.flat();

    const startHour = Math.min(
        8,
        ...segments.map(
            segment => Math.floor(segment.start / 60)
        )
    );

    const endHour = Math.max(
        20,
        ...segments.map(
            segment => Math.ceil(segment.end / 60)
        )
    );

    grid.style.setProperty(
        '--timeline-height',
        `${(endHour - startHour) * hourHeight}px`
    );

    grid.appendChild(
        createElement('div', 'corner-cell')
    );

    days.forEach(key => {
        grid.appendChild(createDayHeader(key));
    });

    if (allDayEvents.some(e => days.some(day => occursOnDay(e,day)))) {
        grid.appendChild(
            createElement(
                'div',
                'all-day-label',
                'Journée'
            )
        );
    
        days.forEach(key => {
            const column = createElement(
                'div',
                'all-day-column'
            );
    
            allDayEvents
                .filter(event => occursOnDay(event, key))
                .forEach(event => {
                    column.appendChild(
                        createAllDayEvent(
                            event,
                            onEventClick
                        )
                    );
                });
    
            grid.appendChild(column);
        });
    
    }
    const timeColumn = createElement(
        'div',
        'google-time-column'
    );

    for (let hour = startHour; hour < endHour; hour++) {
        const label = createElement(
            'span',
            'google-hour-label',
            formatMinutes(hour * 60)
        );

        label.style.top =
            `${(hour - startHour) * hourHeight}px`;

        timeColumn.appendChild(label);
    }

    grid.appendChild(timeColumn);

    segmentsByDay.forEach((daySegments, dayIndex) => {
        const column = createElement(
            'div',
            'google-day-column'
        );

        column.addEventListener('click', e => {
            if(e.target!==column || !onSlotClick)return;
            const minutes=Math.min(1410,Math.floor((startHour*60+(e.clientY-column.getBoundingClientRect().top)/hourHeight*60)/30)*30);
            onSlotClick(days[dayIndex],formatMinutes(minutes));
        });
        arrangeOverlaps(daySegments).forEach(segment => {
            column.appendChild(
                createTimedEvent(
                    segment,
                    startHour,
                    onEventClick
                )
            );
        });

        grid.appendChild(column);
    });

    return {
        count: events.filter(event =>
            days.some(key =>
                isAllDay(event)
                    ? occursOnDay(event, key)
                    : Boolean(getTimedSegment(event, key))
            )
        ).length,

        minutes: segments.reduce(
            (total, segment) =>
                total + segment.end - segment.start,
            0
        )
    };
}

export function formatEventTime(event) {
    if (isAllDay(event)) {
        const start = event.start.date;
        const end = addDays(event.end.date, -1);

        const options = {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        };

        if (start === end) {
            return `${formatDay(start, options)} · Toute la journée`;
        }

        return `${formatDay(start, options)} – ` +
            `${formatDay(end, options)} · Toute la journée`;
    }

    return fullDateFormatter.format(
        new Date(event.start.dateTime)
    ) + ' – ' + fullDateFormatter.format(
        new Date(event.end.dateTime)
    );
}
