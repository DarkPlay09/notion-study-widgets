
const storageKey = 'dark-academia-courses';

const colors = [
    '#60432E',
    '#80664D',
    '#494B36',
    '#72533D',
    '#654C31',
    '#51463B'
];

const icons = [
    'book-open',
    'landmark',
    'users',
    'globe',
    'pencil',
    'calculator',
    'code',
    'graduation-cap',
    'monitor',
    'database',
    'languages',
    'flask-conical',
    'network',
    'briefcase',
    'brain',
    'terminal'
];

const defaultCourses = [
    {
        name: 'Méthodologie universitaire',
        teacher: '',
        room: '',
        url: '',
        icon: 'book-open',
        color: colors[0]
    },
    {
        name: 'Histoire des civilisations',
        teacher: '',
        room: '',
        url: '',
        icon: 'landmark',
        color: colors[1]
    },
    {
        name: 'Anthropologie culturelle',
        teacher: '',
        room: '',
        url: '',
        icon: 'users',
        color: colors[2]
    },
    {
        name: 'Japonais 1',
        teacher: '',
        room: '',
        url: '',
        icon: 'globe',
        color: colors[3]
    },
    {
        name: 'Coréen élémentaire 1',
        teacher: '',
        room: '',
        url: '',
        icon: 'pencil',
        color: colors[4]
    }
];

const grid = document.getElementById('courses-grid');
const form = document.getElementById('course-form');
const formTitle = document.getElementById('form-title');

const nameInput = document.getElementById('course-name');
const teacherInput = document.getElementById('course-teacher');
const roomInput = document.getElementById('course-room');
const urlInput = document.getElementById('course-url');

const iconPicker = document.getElementById('icon-picker');
const colorPicker = document.getElementById('color-picker');

const deleteButton = document.getElementById('delete-course');
const cancelButton = document.getElementById('cancel-form');
const storageMessage = document.getElementById('storage-message');

let editingIndex = null;
let selectedIcon = icons[0];
let selectedColor = colors[0];

function loadCourses() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(storageKey)
        );

        return Array.isArray(saved)
            ? saved
            : structuredClone(defaultCourses);
    } catch {
        return structuredClone(defaultCourses);
    }
}

let courses = loadCourses();

function saveCourses() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(courses)
        );
        window.dispatchEvent(new Event('study-save'));

        storageMessage.textContent = '';
    } catch {
        storageMessage.textContent =
            'Le stockage local est indisponible.';
    }
}

function refreshIcons() {
    window.lucide?.createIcons();
}

function createIcon(name) {
    const icon = document.createElement('i');

    icon.setAttribute(
        'data-lucide',
        icons.includes(name) ? name : 'book-open'
    );

    return icon;
}

function isValidUrl(value) {
    try {
        const url = new URL(value);

        return ['http:', 'https:'].includes(url.protocol);
    } catch {
        return false;
    }
}

function createCourseCard(course, index) {
    const card = document.createElement('article');
    card.className = 'course-card';

    card.style.setProperty(
        '--course-color',
        colors.includes(course.color)
            ? course.color
            : colors[0]
    );

    const header = document.createElement('div');
    header.className = 'card-header';

    const editButton = document.createElement('button');
    editButton.className = 'edit-button';
    editButton.type = 'button';
    editButton.title = 'Modifier le cours';
    editButton.setAttribute(
        'aria-label',
        'Modifier ' + course.name
    );

    editButton.innerHTML = '<i data-lucide="ellipsis"></i>';

    editButton.addEventListener('click', () => {
        openForm(index);
    });

    header.append(
        createIcon(course.icon),
        editButton
    );

    const hasLink = isValidUrl(course.url);

    const title = document.createElement(
        hasLink ? 'a' : 'h3'
    );

    title.className = 'course-title';
    title.textContent = course.name;

    if (hasLink) {
        title.href = course.url;
        title.target = '_blank';
        title.rel = 'noopener noreferrer';
    }

    const details = document.createElement('div');
    details.className = 'course-details';

    const teacher = document.createElement('span');
    teacher.textContent = course.teacher || 'Enseignant';

    const room = document.createElement('span');
    room.textContent = course.room || 'Salle';

    details.append(teacher, room);
    card.append(header, title, details);

    return card;
}

function renderCourses() {
    grid.replaceChildren();

    courses.forEach((course, index) => {
        grid.appendChild(
            createCourseCard(course, index)
        );
    });

    const addButton = document.createElement('button');

    addButton.className = 'add-course';
    addButton.type = 'button';

    addButton.innerHTML = `
        <i data-lucide="plus"></i>
        <span>Ajouter un cours</span>
    `;

    addButton.addEventListener('click', () => {
        openForm();
    });

    grid.appendChild(addButton);

    refreshIcons();
}

function renderIconPicker() {
    iconPicker.replaceChildren();

    icons.forEach(icon => {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'icon-option';
        button.title = icon;

        button.setAttribute('aria-label', icon);
        button.setAttribute(
            'aria-pressed',
            icon === selectedIcon
        );

        button.classList.toggle(
            'selected',
            icon === selectedIcon
        );

        button.appendChild(createIcon(icon));

        button.addEventListener('click', () => {
            selectedIcon = icon;
            renderIconPicker();
        });

        iconPicker.appendChild(button);
    });

    refreshIcons();
}

function renderColorPicker() {
    colorPicker.replaceChildren();

    colors.forEach(color => {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'color-option';
        button.style.background = color;

        button.setAttribute(
            'aria-label',
            'Couleur ' + color
        );

        button.setAttribute(
            'aria-pressed',
            color === selectedColor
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

function openForm(index = null) {
    editingIndex = index;

    const course = index === null
        ? null
        : courses[index];

    formTitle.textContent = course
        ? 'Modifier le cours'
        : 'Ajouter un cours';

    nameInput.value = course?.name || '';
    teacherInput.value = course?.teacher || '';
    roomInput.value = course?.room || '';
    urlInput.value = course?.url || '';

    selectedIcon = course?.icon || icons[0];
    selectedColor = course?.color || colors[0];

    deleteButton.hidden = index === null;

    renderIconPicker();
    renderColorPicker();

    form.hidden = false;
    nameInput.focus();
}

function closeForm() {
    form.hidden = true;
    editingIndex = null;
    form.reset();
}

form.addEventListener('submit', event => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();

    if (!name) return;

    if (url && !isValidUrl(url)) {
        urlInput.setCustomValidity(
            'Veuillez saisir une adresse HTTP ou HTTPS.'
        );

        urlInput.reportValidity();
        return;
    }

    const course = {
        name,
        teacher: teacherInput.value.trim(),
        room: roomInput.value.trim(),
        url,
        icon: selectedIcon,
        color: selectedColor
    };

    if (editingIndex === null) {
        courses.push(course);
    } else {
        courses[editingIndex] = course;
    }

    saveCourses();
    renderCourses();
    closeForm();
});

urlInput.addEventListener('input', () => {
    urlInput.setCustomValidity('');
});

deleteButton.addEventListener('click', () => {
    if (editingIndex === null) return;

    if (!confirm('Supprimer définitivement ce cours ?')) {
        return;
    }

    courses.splice(editingIndex, 1);

    saveCourses();
    renderCourses();
    closeForm();
});

cancelButton.addEventListener('click', closeForm);

function refreshSavedCourses() {
    const saved = loadCourses();
    if (JSON.stringify(saved) === JSON.stringify(courses)) return;
    if (!form.hidden) {
        storageMessage.textContent = 'Les cours ont changé ailleurs. Annule la saisie pour actualiser la liste.';
        return;
    }
    courses = saved;
    renderCourses();
}
window.addEventListener('storage', event => {
    if (event.key === storageKey) refreshSavedCourses();
});
window.addEventListener('pageshow', refreshSavedCourses);
window.addEventListener('study-courses', refreshSavedCourses);
cancelButton.addEventListener('click', refreshSavedCourses);
form.addEventListener('submit', event => {
    if (JSON.stringify(loadCourses()) !== JSON.stringify(courses)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        storageMessage.textContent = 'Les cours ont changé ailleurs. Annule puis reprends la modification.';
    }
}, true);
renderCourses();
